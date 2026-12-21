import { useId, useState } from "react";
import { ChevronDown, Radar } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { LearningGoalConfig } from "../utils/learningGoals";
import { dateKey } from "../utils/dates";
import { activeEssays, essayTotal } from "../utils/essays";
import { estimatedAreaCorrect, examAreaTarget } from "../utils/goalTargets";
import { subjectRadarAxes, universalRadarAxes } from "../utils/universalRadar";
import { inStudyRange, type StudyRange } from "../utils/studyRange";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import { AnalyticsDateFields, AnalyticsPeriodPicker, useAnalyticsPeriod } from "./ui/AnalyticsPeriod";
import "./goal-radar.css";

type Axis = { key: string; label: string; unit: string; ceiling: number; current: number | null; goal: number | null };
const areas = [
  { key: "Linguagens", label: "Linguagens", legacy: "correctLinguagens" },
  { key: "Ciências Humanas", label: "Humanas", legacy: "correctHumanas" },
  { key: "Ciências da Natureza", label: "Natureza", legacy: "correctNatureza" },
  { key: "Matemática", label: "Matemática", legacy: "correctMatematica" },
] as const;
const format = (value: number | null) => value === null ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const valid = (value: unknown, ceiling: number): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= ceiling ? value : null;

export function goalRadarAxes(data: StudyData, config?: LearningGoalConfig, range?: StudyRange): Axis[] {
  if (config && config.templateId !== "enem") {
    return universalRadarAxes(data, config, range);
  }
  const today = dateKey();
  const fallbackGoal = estimatedAreaCorrect(examAreaTarget(data.targetScore, data.essaySettings?.target));
  const results = [
    ...(data.assessments ?? []).filter((exam) => exam.date <= today && (!range || inStudyRange(exam.date, range)) && !/^redaç(?:ão|ões)$/i.test(exam.type?.trim() ?? ""))
      .flatMap((exam) => (exam.areas ?? []).map((area) => ({ date: exam.date, key: area.name, value: area.correct }))),
    ...data.mockTests.filter((exam) => exam.date <= today && (!range || inStudyRange(exam.date, range)))
      .flatMap((exam) => areas.map((area) => ({ date: exam.date, key: area.key, value: exam[area.legacy] }))),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const essayResults = [
    ...activeEssays(data).filter((essay) => essay.date <= today && (!range || inStudyRange(essay.date, range)))
      .map((essay) => ({ date: essay.date, value: essayTotal(essay) })),
    ...data.mockTests.filter((exam) => exam.date <= today && (!range || inStudyRange(exam.date, range)))
      .map((exam) => ({ date: exam.date, value: exam.essayScore })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return [
    ...areas.map(({ key, label }) => ({
      key, label, unit: "acertos", ceiling: 45,
      current: valid(results.find((item) => item.key === key)?.value, 45),
      goal: valid(data.examGoals?.areaCorrect?.[key], 45) ?? fallbackGoal,
    })),
    { key: "Redação", label: "Redação", unit: "pontos", ceiling: 1000,
      current: valid(essayResults.find((item) => item.value !== null)?.value, 1000),
      goal: valid(data.essaySettings?.target, 1000),
    },
  ];
}

const center = { x: 180, y: 175 };
const radius = 120;
const position = (index: number, fraction: number, count: number) => {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / count;
  return { x: center.x + Math.cos(angle) * radius * fraction, y: center.y + Math.sin(angle) * radius * fraction };
};
const polygon = (values: number[]) => values.map((value, index) => {
  const point = position(index, value, values.length);
  return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
}).join(" ");

export function GoalRadar({ data, config, scope = "areas" }: { data: StudyData; config?: LearningGoalConfig; scope?: "areas" | "subjects" }) {
  const graphId = useId().replaceAll(":", "");
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const periodState = useAnalyticsPeriod(dateKey());
  const generic = scope === "subjects" || !!config && config.templateId !== "enem";
  const axes = scope === "subjects" ? subjectRadarAxes(data, periodState.range) : goalRadarAxes(data, config, periodState.range);
  const radarAvailable = axes.length >= 3;
  const hasCurrent = axes.some((axis) => axis.current !== null);
  const hasGoal = axes.some((axis) => axis.goal !== null);
  const current = axes.map((axis) => (axis.current ?? 0) / axis.ceiling);
  const goal = axes.map((axis) => (axis.goal ?? 0) / axis.ceiling);
  const visibleAxes = scope === "subjects" && !showAllSubjects ? axes.slice(0, 6) : axes;
  return <section className="goal-radar" data-scope={scope} aria-labelledby={`goal-radar-title-${graphId}`}>
    <header className="goal-radar-header">
      <div><span className="section-eyebrow">{scope === "subjects" ? "DOMÍNIO DA MONTANHA" : "META E RESULTADO"}</span><h2 id={`goal-radar-title-${graphId}`}><Radar size={24} aria-hidden="true" />{scope === "subjects" ? "Radar das matérias" : "Mapa de desempenho"}</h2><p>{scope === "subjects" ? "Validações por matéria no período, comparadas ao total cadastrado." : generic ? "Conteúdos validados por área no período, comparados ao total da trilha." : "Últimos resultados por área no período, comparados às metas da jornada."}</p></div>
      <AnalyticsPeriodPicker state={periodState} label={`Período do ${scope === "subjects" ? "radar das matérias" : "mapa de desempenho"}`} />
      <div className="goal-radar-legend" aria-label="Legenda do gráfico"><span><i data-series="current" /> Onde estou</span><span><i data-series="goal" /> Onde quero chegar</span></div>
    </header>
    <AnalyticsDateFields state={periodState} />
    <div className="goal-radar-body">
      <ChartReveal className="goal-radar-visual" mountOnEnter={false} revealDelay={420}>{() => <>
        <svg viewBox="0 0 360 355" role="img" aria-label={`Gráfico radar de ${axes.length} ${scope === "subjects" ? axes.length === 1 ? "matéria" : "matérias" : axes.length === 1 ? "área" : "áreas"}: ${axes.map((axis) => axis.label).join(", ")}. A linha vermelha sólida mostra ${generic ? "as validações" : "o resultado"} no período; a linha dourada tracejada mostra a meta.`}>
          <defs>
            <linearGradient id={`radar-goal-${graphId}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe4a0" stopOpacity=".20" /><stop offset=".55" stopColor="#e3ac51" stopOpacity=".13" /><stop offset="1" stopColor="#9d6728" stopOpacity=".05" /></linearGradient>
            <linearGradient id={`radar-goal-stroke-${graphId}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9d6728" /><stop offset=".48" stopColor="#ffe4a0" /><stop offset="1" stopColor="#e3ac51" /></linearGradient>
            <linearGradient id={`radar-current-${graphId}`} x1="0" y1="1" x2="0" y2="0"><stop stopColor="#2b0710" stopOpacity=".25" /><stop offset=".52" stopColor="#ae102a" stopOpacity=".35" /><stop offset="1" stopColor="#ed2440" stopOpacity=".5" /></linearGradient>
            <linearGradient id={`radar-backdrop-${graphId}`} x1="0" y1="1" x2="0" y2="0"><stop stopColor="#21151b" stopOpacity=".36" /><stop offset=".55" stopColor="#45101d" stopOpacity=".36" /><stop offset="1" stopColor="#7c1426" stopOpacity=".3" /></linearGradient>
          </defs>
          <g className="goal-radar-frame">
            {radarAvailable && <polygon className="goal-radar-backdrop" points={polygon(Array(axes.length).fill(1))} fill={`url(#radar-backdrop-${graphId})`} />}
            {[.25, .5, .75, 1].map((step) => <g key={step} className="goal-radar-web-ring">
              {radarAvailable ? <polygon points={polygon(Array(axes.length).fill(step))} className="goal-radar-grid" /> : <circle cx={center.x} cy={center.y} r={radius * step} className="goal-radar-grid" />}
            </g>)}
            {axes.map((axis, index) => {
              const end = position(index, 1, axes.length);
              return <line key={axis.key} x1={center.x} y1={center.y} x2={end.x} y2={end.y} className="goal-radar-axis" />;
            })}
          </g>
          <g className="goal-radar-goal-layer">
            {radarAvailable && hasGoal && <polygon points={polygon(goal)} fill={`url(#radar-goal-${graphId})`} stroke={`url(#radar-goal-stroke-${graphId})`} className="goal-radar-goal" />}
            {hasGoal && axes.map((axis, index) => {
              if (axis.goal === null) return null;
              const point = position(index, goal[index], axes.length);
              return <circle key={axis.key} cx={point.x} cy={point.y} r="4.5" className="goal-radar-goal-dot" />;
            })}
          </g>
          <g className="goal-radar-current-layer">
            {radarAvailable && hasCurrent && <polygon points={polygon(current)} fill={`url(#radar-current-${graphId})`} className="goal-radar-current" />}
            {hasCurrent && axes.map((axis, index) => {
              if (axis.current === null) return null;
              const point = position(index, current[index], axes.length);
              return <circle key={axis.key} cx={point.x} cy={point.y} r="5" className="goal-radar-current-dot" />;
            })}
          </g>
          {generic ? axes.map((axis, index) => {
            const point = position(index, 1.29, axes.length);
            return <text key={axis.key} x={point.x} y={point.y + 4} textAnchor="middle"><title>{axis.label}</title>{scope === "subjects" && axes.length > 8 ? String(index + 1).padStart(2, "0") : axis.label.length > 15 ? `${axis.label.slice(0, 14)}…` : axis.label}</text>;
          }) : <>
            <text x="180" y="26" textAnchor="middle">Linguagens</text>
            <text x="319" y="130" textAnchor="middle">Humanas</text>
            <text x="277" y="322" textAnchor="middle">Natureza</text>
            <text x="83" y="322" textAnchor="middle">Matemática</text>
            <text x="40" y="130" textAnchor="middle">Redação</text>
          </>}
        </svg>
        <p className="goal-radar-scale">{scope === "subjects" ? radarAvailable ? "Escala: 0 a 100% dos conteúdos validados em cada matéria." : "Com uma ou duas matérias, os eixos mostram o progresso; a forma aparece a partir da terceira." : generic ? radarAvailable ? "Escala: 0 a 100% dos conteúdos cadastrados por área." : "Adicione pelo menos 3 áreas para formar o radar." : "Escala: 45 acertos por área · 1.000 pontos em Redação."}</p>
      </>}</ChartReveal>
      <div className="goal-radar-breakdown">
        {scope === "subjects" && <div className="goal-radar-breakdown-heading"><h3>Matérias</h3><strong>{axes.length} {axes.length === 1 ? "matéria" : "matérias"}</strong></div>}
        <div className="goal-radar-columns"><span>{scope === "subjects" ? "Matéria" : "Área"}</span><span>Atual</span><span>Meta</span></div>
        <div id={`goal-radar-rows-${graphId}`}>{visibleAxes.map((axis, index) => <div className="goal-radar-row" key={axis.key}>
          <strong>{scope === "subjects" && axes.length > 8 && <small className="goal-radar-index">{String(index + 1).padStart(2, "0")}</small>}{axis.label}</strong><span><AnimatedValue value={format(axis.current)} /> <small>{axis.current === null ? "" : axis.unit}</small></span><span><AnimatedValue value={format(axis.goal)} /> <small>{axis.goal === null ? "" : axis.unit}</small></span>
        </div>)}</div>
        {scope === "subjects" && axes.length > 6 && <button type="button" className="goal-radar-toggle" aria-expanded={showAllSubjects} aria-controls={`goal-radar-rows-${graphId}`} onClick={() => setShowAllSubjects((value) => !value)}>{showAllSubjects ? "Mostrar menos" : `Ver todas as ${axes.length} matérias`}<ChevronDown size={16} aria-hidden="true" /></button>}
        <p>{scope === "subjects" ? !axes.length ? "Adicione matérias nos Pilares para começar este mapa." : !hasGoal ? "Adicione subpilares às matérias para acompanhar o domínio." : "A linha atual mostra o que foi validado no período selecionado." : generic ? !hasGoal ? "Adicione conteúdos às áreas para acompanhar o domínio." : "A linha atual mostra as validações no período selecionado." : !hasGoal ? "Defina suas metas em Usuário para desenhar a linha de objetivo." : !hasCurrent ? "Nenhum simulado ou redação corrigida neste período." : axes.some((axis) => axis.current === null) ? "Áreas sem resultado no período aparecem no centro do radar." : "Último resultado registrado em cada área no período."}</p>
      </div>
    </div>
  </section>;
}
