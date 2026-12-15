import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { plannedEssayCount } from "../utils/essays";
import { chartTooltip } from "./ui/chartStyle";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";

const areas = ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"];

export function MockAnalytics({ data }: { data: StudyData }) {
  const assessments = data.assessments ?? [];
  const recordedIds = new Set(assessments.map((entry) => entry.id));
  const records = [
    ...assessments.map((entry) => ({ id: entry.id, date: entry.date, areas: entry.areas?.map((area) => ({ name: area.name, correct: area.correct })) ?? [] })),
    ...data.mockTests.filter((entry) => !recordedIds.has(entry.id)).map((entry) => ({ id: entry.id, date: entry.date, areas: [
      { name: "Linguagens", correct: entry.correctLinguagens }, { name: "Ciências Humanas", correct: entry.correctHumanas },
      { name: "Ciências da Natureza", correct: entry.correctNatureza }, { name: "Matemática", correct: entry.correctMatematica },
    ] })),
  ].filter((entry) => entry.date).sort((a, b) => a.date.localeCompare(b.date));
  const goal = plannedEssayCount(data.plan, { weekly: data.examGoals?.mockWeekly, monthly: data.examGoals?.mockMonthly }) ?? data.examGoals?.mockCount;
  const today = dateKey();
  const start = [data.plan?.start, records[0]?.date, today].filter((day): day is string => Boolean(day)).sort()[0];
  // The history ends at the latest recorded result (or today), never at the future exam date.
  const dates = [...new Set([start, ...records.map((record) => record.date), today])].sort();
  if (dates.length === 1) dates.push(dates[0]);
  const progress = dates.map((day) => ({ day, total: records.filter((record) => record.date <= day).length }));
  // Keep the history readable while the final goal is still far away. The bar above shows goal progress.
  const chartMaximum = Math.max(2, Math.ceil(records.length * 1.2), goal != null && goal <= records.length + 2 ? goal : 0);
  const byArea = areas.map((area) => ({
    area: area === "Ciências da Natureza" ? "Natureza" : area === "Ciências Humanas" ? "Humanas" : area,
    acertos: Math.max(0, ...records.flatMap((record) => record.areas?.filter((item) => item.name === area).map((item) => item.correct) ?? [])),
    meta: data.examGoals?.areaCorrect?.[area] ?? 0,
  }));
  const percentage = goal ? Math.min(100, Math.round(records.length * 100 / goal)) : 0;
  return <div className="assessment-charts">
    <section className="assessment-chart-card"><header><div><span className="section-eyebrow">HISTÓRICO DA JORNADA</span><h3>Evolução dos simulados</h3></div><strong><AnimatedValue value={`${records.length}${goal != null ? ` / ${goal}` : ""}`} /></strong></header>
      <ChartReveal className="assessment-progress" mountOnEnter={false}>{() => <i role="progressbar" aria-label="Simulados realizados em relação à meta" aria-valuenow={records.length} aria-valuemin={0} aria-valuemax={goal || Math.max(1, records.length)} style={{ width: `${percentage}%` }} />}</ChartReveal>
      <ChartReveal className="assessment-chart-frame">{(animate) => <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={progress} margin={{ top: 18, right: 16, bottom: 2, left: 0 }}><defs><linearGradient id="mock-progress-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d71631" stopOpacity={.76}/><stop offset=".58" stopColor="#850a20" stopOpacity={.32}/><stop offset="1" stopColor="#211016" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#ffffff18" vertical={false}/><XAxis dataKey="day" tickFormatter={(day) => displayDate(day, { day: "2-digit", month: "2-digit" })} tick={{ fill: "#c7c1c8", fontSize: 11 }} minTickGap={34} tickLine={false} axisLine={false}/><YAxis allowDecimals={false} domain={[0, chartMaximum]} width={30} tick={{ fill: "#c7c1c8", fontSize: 11 }} tickLine={false} axisLine={false}/><Tooltip {...chartTooltip} labelFormatter={(day) => displayDate(String(day))} formatter={(value) => [value, "Simulados realizados"]}/>{goal != null && goal <= chartMaximum && <ReferenceLine y={goal} stroke="#e3ac51" strokeDasharray="5 5"/>}<Area dataKey="total" type="stepAfter" stroke="#e51b32" strokeWidth={3} fill="url(#mock-progress-fill)" isAnimationActive={animate} animationDuration={1100} animationEasing="ease-out" dot={false} activeDot={{ r: 5 }}/></AreaChart>
      </ResponsiveContainer>}</ChartReveal>
    </section>
    <section className="assessment-chart-card"><header><div><span className="section-eyebrow">DESEMPENHO POR ÁREA</span><h3>Acertos e metas</h3></div><strong>45 <small>questões por área</small></strong></header>
      <div className="assessment-area-key" aria-label="Legenda"><span><i data-series="result" /> Melhor resultado</span><span><i data-series="goal" /> Meta</span></div>
      <ChartReveal className="assessment-chart-frame">{(animate) => <ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={byArea} layout="vertical" margin={{ top: 12, right: 18, bottom: 0, left: 0 }}><defs><linearGradient id="mock-area-bars" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#211016"/><stop offset=".55" stopColor="#900b21"/><stop offset="1" stopColor="#d71631"/></linearGradient><linearGradient id="mock-goal-bars" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#9d6728"/><stop offset=".55" stopColor="#e3ac51"/><stop offset="1" stopColor="#ffe4a0"/></linearGradient></defs><CartesianGrid stroke="#ffffff18" horizontal={false}/><XAxis type="number" domain={[0, 45]} tick={{ fill: "#c7c1c8", fontSize: 11 }}/><YAxis type="category" dataKey="area" width={83} tick={{ fill: "#c7c1c8", fontSize: 11 }}/><Tooltip {...chartTooltip}/><Bar dataKey="meta" name="Meta" fill="url(#mock-goal-bars)" radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={850}/><Bar dataKey="acertos" name="Melhor resultado" fill="url(#mock-area-bars)" radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={1100}/></BarChart></ResponsiveContainer>}</ChartReveal>
    </section>
  </div>;
}
