import type { StudyData } from "../hooks/useStudyData";
import { dateKey } from "../utils/dates";
import { activeEssays, essayTotal } from "../utils/essays";
import { estimatedAreaCorrect, examAreaTarget } from "../utils/goalTargets";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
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

export function goalRadarAxes(data: StudyData): Axis[] {
  const today = dateKey();
  const fallbackGoal = estimatedAreaCorrect(examAreaTarget(data.targetScore, data.essaySettings?.target));
  const results = [
    ...(data.assessments ?? []).filter((exam) => exam.date <= today && !/^redaç(?:ão|ões)$/i.test(exam.type?.trim() ?? ""))
      .flatMap((exam) => (exam.areas ?? []).map((area) => ({ date: exam.date, key: area.name, value: area.correct }))),
    ...data.mockTests.filter((exam) => exam.date <= today)
      .flatMap((exam) => areas.map((area) => ({ date: exam.date, key: area.key, value: exam[area.legacy] }))),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const essayResults = [
    ...activeEssays(data).filter((essay) => essay.date <= today)
      .map((essay) => ({ date: essay.date, value: essayTotal(essay) })),
    ...data.mockTests.filter((exam) => exam.date <= today)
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
const position = (index: number, fraction: number) => {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / 5;
  return { x: center.x + Math.cos(angle) * radius * fraction, y: center.y + Math.sin(angle) * radius * fraction };
};
const polygon = (values: number[]) => values.map((value, index) => {
  const point = position(index, value);
  return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
}).join(" ");

export function GoalRadar({ data }: { data: StudyData }) {
  const axes = goalRadarAxes(data);
  const hasCurrent = axes.some((axis) => axis.current !== null);
  const hasGoal = axes.some((axis) => axis.goal !== null);
  const current = axes.map((axis) => (axis.current ?? 0) / axis.ceiling);
  const goal = axes.map((axis) => (axis.goal ?? 0) / axis.ceiling);
  return <section className="goal-radar" aria-labelledby="goal-radar-title">
    <header className="goal-radar-header">
      <div><span className="section-eyebrow">META E RESULTADO</span><h2 id="goal-radar-title">Mapa de desempenho</h2><p>Seus últimos resultados por área, comparados às metas da jornada.</p></div>
      <div className="goal-radar-legend" aria-label="Legenda do gráfico"><span><i data-series="current" /> Onde estou</span><span><i data-series="goal" /> Onde quero chegar</span></div>
    </header>
    <div className="goal-radar-body">
      <ChartReveal className="goal-radar-visual" mountOnEnter={false}>{() => <>
        <svg viewBox="0 0 360 355" role="img" aria-label="Gráfico radar de cinco eixos: Linguagens, Ciências Humanas, Ciências da Natureza, Matemática e Redação. A linha vermelha mostra o resultado atual; a dourada tracejada mostra a meta.">
          <defs><radialGradient id="goal-radar-glow"><stop stopColor="#ed1c2e" stopOpacity=".2" /><stop offset="1" stopColor="#ed1c2e" stopOpacity="0" /></radialGradient></defs>
          <circle cx={center.x} cy={center.y} r="150" fill="url(#goal-radar-glow)" />
          {[.25, .5, .75, 1].map((step) => <polygon key={step} points={polygon(Array(5).fill(step))} className="goal-radar-grid" />)}
          {axes.map((axis, index) => {
            const end = position(index, 1);
            return <line key={axis.key} x1={center.x} y1={center.y} x2={end.x} y2={end.y} className="goal-radar-axis" />;
          })}
          {hasGoal && <polygon points={polygon(goal)} className="goal-radar-goal" />}
          {hasCurrent && <polygon points={polygon(current)} className="goal-radar-current" />}
          {hasGoal && axes.map((axis, index) => axis.goal === null ? null : <circle key={axis.key} {...position(index, goal[index])} r="3.5" className="goal-radar-goal-dot" />)}
          {hasCurrent && axes.map((axis, index) => axis.current === null ? null : <circle key={axis.key} {...position(index, current[index])} r="4" className="goal-radar-current-dot" />)}
          <text x="180" y="26" textAnchor="middle">Linguagens</text>
          <text x="319" y="130" textAnchor="middle">Humanas</text>
          <text x="277" y="322" textAnchor="middle">Natureza</text>
          <text x="83" y="322" textAnchor="middle">Matemática</text>
          <text x="40" y="130" textAnchor="middle">Redação</text>
        </svg>
        <p>Escala: 45 acertos por área · 1.000 pontos em Redação.</p>
      </>}</ChartReveal>
      <div className="goal-radar-breakdown">
        <div className="goal-radar-columns"><span>Área</span><span>Atual</span><span>Meta</span></div>
        {axes.map((axis) => <div className="goal-radar-row" key={axis.key}>
          <strong>{axis.label}</strong><span><AnimatedValue value={format(axis.current)} /> <small>{axis.current === null ? "" : axis.unit}</small></span><span><AnimatedValue value={format(axis.goal)} /> <small>{axis.goal === null ? "" : axis.unit}</small></span>
        </div>)}
        <p>{!hasGoal ? "Defina suas metas em Usuário para desenhar a linha de objetivo." : !hasCurrent ? "Registre simulados ou redações corrigidas para desenhar a linha atual." : axes.some((axis) => axis.current === null) ? "Áreas sem resultado registrado aparecem no centro do radar." : "Último resultado registrado em cada área."}</p>
      </div>
    </div>
  </section>;
}
