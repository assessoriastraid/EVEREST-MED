import { useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { Layers3, ListFilter, Radar as RadarIcon, TrendingUp, TriangleAlert } from "lucide-react";
import {
  Area, Bar, CartesianGrid, ComposedChart, Line, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar,
  RadarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  competencies, essayLabel, essayParts, essayProduction, essayStats, formatEssayNumber as fmt, mean,
  partKeys, type EssayAggregation, type EssayRange, type EssaySettings, type NumberedEssay,
} from "../utils/essays";
import { displayDate } from "../utils/dates";
import { chartTooltip } from "./ui/chartStyle";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";

const tick = { fill: "#c5bfc4", fontSize: 11 };
const red = "#ed1c2e";
const shortDate = (date: string) => displayDate(date, { day: "2-digit", month: "2-digit" });
const labelNumber = (number: number) => "#" + String(number).padStart(3, "0");
type Stats = ReturnType<typeof essayStats>;

export function EssayChartPanel({ title, action, children, className = "" }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`essay-panel ${className}`}>
    <header className="essay-panel-head"><h3>{title}</h3>{action}</header>
    <ChartReveal className="essay-panel-content" mountOnEnter={false}>{(animate) => <div key={animate ? "visible" : "idle"} className="essay-panel-content-inner">{children}</div>}</ChartReveal>
  </section>;
}
export const EssayEmpty = ({ children }: { children: ReactNode }) => <p className="essay-empty">{children}</p>;

export function EssayEvolution({ stats, rows, settings, range }: {
  stats: Stats; rows: NumberedEssay[]; settings: EssaySettings; range: EssayRange;
}) {
  const [aggregation, setAggregation] = useState<EssayAggregation>("week");
  const [point, setPoint] = useState<string>();
  const [axis, setAxis] = useState<"number" | "date">("number");
  const animate = !useReducedMotion();
  const points = stats.corrected.map((row, index) => ({
    ...row, label: labelNumber(row.number),
    trend: mean(stats.corrected.slice(Math.max(0, index - 2), index + 1).map((entry) => entry.score)),
  }));
  const selected = points.find((row) => row.id === point) ?? points.at(-1);
  const production = essayProduction(rows, aggregation, range, settings);
  const periodDate = (date: string) => aggregation === "week" ? shortDate(date)
    : displayDate(date, aggregation === "month" ? { month: "short", year: "2-digit" } : { year: "numeric" });
  return (
    <section className="essay-section" aria-labelledby="essay-evolution">
      <div className="essay-analysis-heading"><span className="section-eyebrow">RITMO E RESULTADO</span><h2 id="essay-evolution"><TrendingUp size={21} aria-hidden="true" /> Evolução das redações</h2><p>Notas e produção ao longo da jornada.</p></div>
      <div className="essay-charts-grid essay-evolution-grid">
        <EssayChartPanel title="Evolução das notas" action={<label className="essay-compact">Eixo horizontal
          <select value={axis} onChange={(event) => setAxis(event.target.value as typeof axis)}>
            <option value="number">Sequência</option><option value="date">Data</option>
          </select></label>}>
          {points.length ? <>
            <div className="essay-legend"><span><i /> Nota</span><span><i data-tone="white" /> Média móvel · 3 notas</span>{settings.target != null && <span><i data-tone="muted" /> Meta</span>}</div>
            <div className="essay-chart">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart data={points} margin={{ top: 12, right: 12, bottom: 2 }} onClick={(state) => {
                  const row = points.find((item) => item.label === state.activeLabel);
                  if (row) setPoint(row.id);
                }}>
                  <defs><linearGradient id="essay-score-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fa3550" stopOpacity={.34} /><stop offset=".58" stopColor="#bd1831" stopOpacity={.16} /><stop offset="1" stopColor="#211016" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#ffffff46" strokeDasharray="3 5" />
                  <XAxis dataKey="label" tick={tick} minTickGap={20} axisLine={false} tickLine={false}
                    tickFormatter={(value: string) => axis === "date" ? shortDate(points.find((row) => row.label === value)?.date ?? "") : value} />
                  <YAxis domain={[0, 1000]} ticks={[0, 250, 500, 750, 1000]} width={43} tick={tick} axisLine={false} tickLine={false} />
                  <Tooltip {...chartTooltip} labelFormatter={(_, payload) => {
                    const row = payload[0]?.payload as typeof selected;
                    return row ? `${essayLabel(row)} · ${displayDate(row.date)} · ${row.theme}${row.scores ? " · " + row.scores.map((score, i) => `C${i + 1}: ${score}`).join(" / ") : ""}` : "";
                  }} />
                  {settings.target != null && <ReferenceLine y={settings.target} stroke="#e3ac51" strokeDasharray="5 5" />}
                  <Line dataKey="trend" name="Média móvel" stroke="#f2edf3" strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={animate} />
                  <Area type="monotone" dataKey="score" name="Nota total" stroke="#fa3550" strokeWidth={3} fill="url(#essay-score-fill)" dot={{ r: 4, fill: red }} activeDot={{ r: 6 }} isAnimationActive={animate} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            {selected && <div className="essay-chart-point">
              <label>Redação<select value={selected.id} onChange={(event) => setPoint(event.target.value)}>
                {points.map((item) => <option key={item.id} value={item.id}>{essayLabel(item)} · {item.theme}</option>)}
              </select></label>
              <div><strong><AnimatedValue value={`${fmt(selected.score)} pts`} /></strong><span>{displayDate(selected.date)}</span></div>
              {selected.scores && <p>{selected.scores.map((value, i) => `C${i + 1} ${fmt(value)}`).join(" · ")}</p>}
            </div>}
          </> : <EssayEmpty>Registre uma correção para visualizar as notas.</EssayEmpty>}
        </EssayChartPanel>
        <EssayChartPanel title="Produção de redações" action={<label className="essay-compact">Agrupar por
          <select value={aggregation} onChange={(event) => setAggregation(event.target.value as EssayAggregation)}>
            <option value="week">Semana</option><option value="month">Mês</option><option value="year">Ano</option>
          </select></label>}>
          {rows.length && production.length ? <>
            <div className="essay-legend"><span><i /> Corrigidas</span><span><i data-tone="white" /> Pendentes</span><span><i data-tone="muted" /> Meta proporcional ao período</span></div>
            <div className="essay-chart">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart data={production} margin={{ top: 12, right: 12, bottom: 2 }}>
                  <defs><linearGradient id="essay-production-bars" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#211016" /><stop offset=".3" stopColor="#6b0d1d" /><stop offset=".66" stopColor="#bb132a" /><stop offset="1" stopColor="#ed1c2e" /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#ffffff46" strokeDasharray="3 5" />
                  <XAxis dataKey="date" tick={tick} minTickGap={24} tickFormatter={periodDate} axisLine={false} tickLine={false} />
                  <YAxis width={34} allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
                  <Tooltip {...chartTooltip} labelFormatter={(value) => periodDate(String(value))} />
                  <Bar dataKey="corrected" stackId="production" name="Corrigidas" fill="url(#essay-production-bars)" maxBarSize={42} isAnimationActive={animate} />
                  <Bar dataKey="pending" stackId="production" name="Pendentes" fill="#b3aab6" maxBarSize={42} radius={[3, 3, 0, 0]} isAnimationActive={animate} />
                  <Line dataKey="target" name="Meta" stroke="#e3ac51" strokeDasharray="4 4" isAnimationActive={animate} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </> : <EssayEmpty>Registre a primeira redação para acompanhar a produção.</EssayEmpty>}
        </EssayChartPanel>
      </div>
    </section>
  );
}

export function EssayCompetencies({ stats, settings, filter }: { stats: Stats; settings: EssaySettings; filter: string }) {
  const [chosen, setChosen] = useState("");
  const animate = !useReducedMotion();
  const selected = filter || chosen;
  const goals = competencies.map((_, index) => settings.competenceTargets?.[index] ?? (settings.target == null ? undefined : settings.target / 5));
  const hasGoal = goals.some((value) => value != null);
  const radar = stats.byCompetence.filter((row) => row.average != null).map((row) => ({
    name: `C${row.index + 1}`, average: row.average, goal: goals[row.index],
  }));
  const points = stats.corrected.filter((row) => row.scores).map((row) => ({
    ...row, label: labelNumber(row.number), ...Object.fromEntries(row.scores!.map((value, index) => [`c${index}`, value])),
  }));
  return <section className="essay-section" aria-labelledby="essay-competencies">
    <div className="essay-panel-head"><div className="essay-analysis-heading"><span className="section-eyebrow">LEITURA POR COMPETÊNCIA</span><h2 id="essay-competencies"><RadarIcon size={21} aria-hidden="true" /> Desempenho por competência</h2><p>Compare a média de cada critério com a meta definida.</p></div>
      <label className="essay-compact">Visualizar
        <select value={selected} disabled={filter !== ""} onChange={(event) => setChosen(event.target.value)}>
          <option value="">Todas</option>{competencies.map((item, index) => <option key={item.title} value={index}>C{index + 1}</option>)}
        </select>
      </label>
    </div>
    <div className="essay-charts-grid essay-competency-grid">
      {stats.byCompetence.filter((row) => selected === "" || Number(selected) === row.index).map((row) => (
        <EssayChartPanel key={row.index} title={<><RadarIcon size={18} aria-hidden="true" /><span className="essay-competence-badge">C{row.index + 1}</span><span>{competencies[row.index].title}</span></>}>
          {points.length ? <>
            <dl className="essay-competence-summary">
              <div><dt>Média</dt><dd><AnimatedValue value={fmt(row.average)} /></dd></div><div><dt>Melhor</dt><dd><AnimatedValue value={fmt(row.best)} /></dd></div>
              <div><dt>Última</dt><dd><AnimatedValue value={fmt(row.latest)} /></dd></div><div><dt>Até a meta</dt><dd><AnimatedValue value={fmt(goals[row.index] != null && row.latest != null ? Math.max(0, goals[row.index]! - row.latest) : null)} /></dd></div>
            </dl>
            <div className="essay-chart essay-chart-small">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart data={points} margin={{ top: 9, right: 9, bottom: 0 }}>
                  <defs><linearGradient id={`essay-competence-fill-${row.index}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fa3550" stopOpacity={.32} /><stop offset="1" stopColor="#211016" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#ffffff46" />
                  <XAxis dataKey="label" tick={tick} minTickGap={24} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 200]} ticks={[0, 40, 80, 120, 160, 200]} width={39} tick={tick} tickLine={false} axisLine={false} />
                  <Tooltip {...chartTooltip} labelFormatter={(_, payload) => {
                    const point = payload[0]?.payload as NumberedEssay | undefined;
                    return point ? `${essayLabel(point)} · ${displayDate(point.date)}` : "";
                  }} />
                  {goals[row.index] != null && <ReferenceLine y={goals[row.index]} stroke="#e3ac51" strokeDasharray="4 4" />}
                  <Area type="monotone" dataKey={`c${row.index}`} name={`C${row.index + 1}`} stroke="#fa3550" fill={`url(#essay-competence-fill-${row.index})`} dot={{ r: 3 }} strokeWidth={2.5} isAnimationActive={animate} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </> : <EssayEmpty>Aguardando pontuações por competência.</EssayEmpty>}
        </EssayChartPanel>
      ))}
      <EssayChartPanel title="Radar das cinco competências" className="essay-radar-panel">
        {radar.length ? <>
          <div className="essay-legend"><span><i /> Média atual</span>{hasGoal && <span><i data-tone="gold" /> Meta por competência</span>}</div>
          <div className="essay-radar-layout"><div className="essay-chart essay-radar-chart">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <RadarChart data={radar} outerRadius="72%">
                <defs><linearGradient id="essay-radar-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f42341" stopOpacity={.43} /><stop offset="1" stopColor="#9e1027" stopOpacity={.18} /></linearGradient></defs>
                <PolarGrid stroke="#ffffff62" /><PolarAngleAxis dataKey="name" tick={{ ...tick, fill: "#e8e0e5", fontSize: 13 }} />
                <PolarRadiusAxis domain={[0, 200]} tick={false} axisLine={false} />
                <Tooltip {...chartTooltip} formatter={(value) => fmt(Number(value))} />
                {hasGoal && <Radar dataKey="goal" name="Meta" stroke="#e3ac51" strokeWidth={2.5} strokeDasharray="6 4" fillOpacity={0} dot={{ r: 4, fill: "#e3ac51", stroke: "#221b16", strokeWidth: 1.5 }} isAnimationActive={animate} />}
                <Radar dataKey="average" name="Média" stroke="#f42341" strokeWidth={3.5} fill="url(#essay-radar-fill)" fillOpacity={1} dot={{ r: 5, fill: "#f42341", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 7, fill: "#f42341", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={animate} />
              </RadarChart>
            </ResponsiveContainer>
          </div><div className="essay-radar-values"><div className="essay-radar-values-head"><span>COMPETÊNCIA</span><span>MÉDIA</span><span>META</span></div>{radar.map((row) => <div key={row.name}><strong>{row.name}</strong><strong>{fmt(row.average)}</strong><span>{fmt(row.goal)}</span></div>)}<p>Escala de 0 a 200 pontos por competência.</p></div></div>
        </> : <EssayEmpty>Aguardando pontuações por competência.</EssayEmpty>}
      </EssayChartPanel>
    </div>
  </section>;
}

function ErrorBars({ rows, denominator }: { rows: { label: string; value: number; detail?: string }[]; denominator?: number }) {
  if (!rows.length) return <EssayEmpty>Sem erros classificados nesta seleção. Abra uma redação corrigida para registrar a categoria e a parte do erro.</EssayEmpty>;
  const max = Math.max(1, denominator ?? 0, ...rows.map((row) => row.value));
  return <ul className="essay-error-bars">
    {rows.map((row) => <li key={row.label}>
      <div><span>{row.label}</span><strong><AnimatedValue value={row.detail ?? row.value} /></strong></div>
      <div className="essay-bar-track" aria-hidden="true"><i style={{ width: `${100 * row.value / max}%` }} /></div>
    </li>)}
  </ul>;
}

export function EssayDiagnosis({ stats, category, demo = false }: { stats: Stats; category: string; demo?: boolean }) {
  const [part, setPart] = useState<(typeof partKeys)[number]>("d2");
  const animate = !useReducedMotion();
  const competences = stats.byCompetence.filter((row) => row.average != null).sort((a, b) => a.average! - b.average!);
  const improved = [...competences].filter((row) => row.change != null && row.change > 0).sort((a, b) => b.change! - a.change!)[0];
  const most = [...stats.byPart].sort((a, b) => b.count - a.count)[0];
  const last = stats.corrected.slice(-3);
  const repeated = stats.recurring.filter((item) => last.length >= 2 && last.filter((row) => row.errors?.some((error) => error.categoryId === item.id)).length >= 2);
  const recurrent = category ? stats.recurring.filter((item) => item.id === category) : stats.recurring;
  const max = Math.max(1, ...recurrent.flatMap((item) => Object.values(item.parts)));
  const trend = stats.corrected.map((row) => ({
    label: labelNumber(row.number), name: row.theme, date: row.date,
    errors: row.errors?.filter((error) => !category || error.categoryId === category).length ?? 0,
  }));
  const competenceLabel = (row: Stats["byCompetence"][number] | undefined) => row
    ? `${competences.filter((item) => item.average === row.average).map((item) => `C${item.index + 1}`).join(", ")} · ${fmt(row.average)} pts`
    : "—";
  return <section className="essay-section" aria-labelledby="essay-diagnosis">
    <div className="essay-panel-head"><div className="essay-analysis-heading"><span className="section-eyebrow">ANÁLISE DAS CORREÇÕES</span><h2 id="essay-diagnosis"><TriangleAlert size={21} aria-hidden="true" /> Diagnóstico dos erros</h2><p>Recorrência e partes que mais precisam de revisão.</p></div><span className="essay-muted">{stats.corrected.length} redações corrigidas · {stats.recurring.reduce((sum, item) => sum + item.count, 0)} ocorrências classificadas</span></div>
    {demo && <p className="essay-muted">Na jornada de teste, as classificações demonstrativas foram geradas a partir das notas das competências.</p>}
    <dl className="essay-diagnosis-grid essay-panel">
      <div className="essay-diagnosis-priority"><dt>Prioridade de revisão</dt><dd>{recurrent[0] ? recurrent[0].label : competences[0] ? `C${competences[0].index + 1} · ${competencies[competences[0].index].title}` : "Aguardando correções"}</dd><small>{recurrent[0] ? `${fmt(recurrent[0].percent)}% das redações corrigidas` : "Classifique os erros para detalhar a recorrência"}</small></div>
      <div><dt>Menor média</dt><dd>{competenceLabel(competences[0])}</dd></div>
      <div><dt>Maior média</dt><dd>{competenceLabel(competences.at(-1))}</dd></div>
      <div><dt>Maior evolução</dt><dd>{improved ? `C${improved.index + 1} · +${fmt(improved.change)} pts` : "—"}</dd></div>
      <div><dt>Parte mais afetada</dt><dd>{most?.count ? `${essayParts[most.part]} · ${most.count}` : "Sem parte classificada"}</dd></div>
      <div className="essay-span-all"><dt>Dificuldades persistentes · duas das três últimas correções</dt><dd>{repeated.map((item) => item.label).join(" · ") || "Nenhuma dificuldade persistente classificada"}</dd></div>
    </dl>
    <div className="essay-charts-grid essay-diagnostic-grid">
      <EssayChartPanel title={<><ListFilter size={19} aria-hidden="true" /> Erros mais frequentes</>}>
        <ErrorBars rows={recurrent.map((item) => ({ label: item.label, value: item.essays,
          detail: `${fmt(item.percent)}% · ${item.essays}/${stats.corrected.length}` }))} denominator={stats.corrected.length} />
        {recurrent.length > 0 && <p className="essay-muted">Percentual das redações corrigidas com cada erro.</p>}
      </EssayChartPanel>
      <EssayChartPanel title={<><RadarIcon size={19} aria-hidden="true" /> Erros por competência</>}>
        <ErrorBars rows={stats.errorCounts.some(Boolean) ? stats.errorCounts.map((value, i) => ({ label: `C${i + 1} · ${competencies[i].title}`, value })) : []} />
      </EssayChartPanel>
      <EssayChartPanel title={<><Layers3 size={19} aria-hidden="true" /> Erros por parte</>} action={<label className="essay-compact">Parte
        <select value={part} onChange={(event) => setPart(event.target.value as typeof part)}>
          {partKeys.map((key) => <option key={key} value={key}>{essayParts[key]}</option>)}
        </select></label>}>
        <ErrorBars rows={recurrent.filter((item) => item.parts[part]).sort((a, b) => b.parts[part] - a.parts[part])
          .map((item) => ({ label: item.label, value: item.parts[part] }))} />
      </EssayChartPanel>
      <EssayChartPanel title={<><TrendingUp size={19} aria-hidden="true" /> Evolução dos erros</>}>
        {trend.length ? <div className="essay-chart essay-chart-small">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={trend} margin={{ top: 12, right: 10 }}>
              <defs><linearGradient id="essay-errors-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f42341" stopOpacity={.35} /><stop offset="1" stopColor="#211016" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#ffffff46" />
              <XAxis dataKey="label" tick={tick} minTickGap={20} /><YAxis allowDecimals={false} width={34} tick={tick} />
              <Tooltip {...chartTooltip} labelFormatter={(_, payload) => {
                const row = payload[0]?.payload;
                return row ? `${row.label} · ${row.name} · ${displayDate(row.date)}` : "";
              }} />
              <Area type="monotone" dataKey="errors" name="Ocorrências" stroke="#e51b32" strokeWidth={2.5} fill="url(#essay-errors-fill)" isAnimationActive={animate} />
            </ComposedChart>
          </ResponsiveContainer>
        </div> : <EssayEmpty>Aguardando redações corrigidas.</EssayEmpty>}
      </EssayChartPanel>
    </div>
    <EssayChartPanel title={<><Layers3 size={19} aria-hidden="true" /> Mapa de calor por parte</>}>
      {recurrent.some((row) => Object.values(row.parts).some(Boolean)) ? <div className="essay-table-scroll" role="region" aria-label="Mapa de calor" tabIndex={0}>
        <table className="essay-heat">
          <thead><tr><th scope="col">Categoria</th>{partKeys.map((key) => <th key={key} scope="col">{key === "d1" || key === "d2" ? key.toUpperCase() : essayParts[key]}</th>)}</tr></thead>
          <tbody>{recurrent.filter((row) => Object.values(row.parts).some(Boolean)).map((row) => <tr key={row.id}>
            <th scope="row">{row.label}</th>{partKeys.map((key) => <td key={key}
              style={{ background: row.parts[key] ? `rgb(224 18 40 / ${0.12 + 0.55 * row.parts[key] / max})` : undefined }}>
              {row.parts[key]}
            </td>)}
          </tr>)}</tbody>
        </table>
      </div> : <EssayEmpty>Vincule os erros às partes da redação para preencher o mapa.</EssayEmpty>}
    </EssayChartPanel>
  </section>;
}
