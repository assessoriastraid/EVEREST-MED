import { useState } from "react";
import { Clock3, SlidersHorizontal, Timer } from "lucide-react";
import { Bar, BarChart, ReferenceLine, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { fromOrdinal, ordinal, weekday } from "../utils/journey";
import { chartTooltip } from "./ui/chartStyle";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import { ChartPeriodPicker, type ChartPeriod } from "./ui/ChartPeriodPicker";
import { DateFilterField } from "./ui/DateFilterField";

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const axisTick = { fill: "#c5bfc4", fontSize: 12 };
const shortDate = (day: number) => displayDate(fromOrdinal(Math.round(day)), { day: "2-digit", month: "2-digit" });
const fullDate = (day: unknown) =>
  Number.isFinite(Number(day)) ? displayDate(fromOrdinal(Math.round(Number(day)))) : "";
const complexityOf = (topic: StudyData["topics"][number]) => topic.complexity ?? Math.min(10, topic.level);

type Segment = { label: string; value: number; tone: "green" | "red" | "muted" };

function Breakdown({ rows, total, empty }: { rows: Segment[]; total: number; empty: string }) {
  return total ? (
    <>
      <ChartReveal className="dashboard-breakdown-reveal" mountOnEnter={false}>{() =>
        <div className="dashboard-stacked-bar dashboard-breakdown" aria-hidden="true">
          {rows.map(({ label, value, tone }) => (
            <span key={label} data-tone={tone} style={{ width: `${100 * value / total}%` }} />
          ))}
        </div>
      }</ChartReveal>
      <ul className="dashboard-breakdown-labels">
        {rows.map(({ label, value, tone }) => (
          <li key={label} data-tone={tone}><div><i data-tone={tone} aria-hidden="true" /><span>{label}</span></div>
            <strong><AnimatedValue value={value} /></strong><small>de {total} ciclos · {Math.round(value / total * 100)}%</small>
            <div className="dashboard-breakdown-track" aria-hidden="true"><span style={{ width: `${value / total * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </>
  ) : <p className="dashboard-note">{empty}</p>;
}

export function MethodDashboard({ data }: { data: StudyData }) {
  const [expanded, setExpanded] = useState(true);
  const [period, setPeriod] = useState<ChartPeriod>(30);
  const [from, setFrom] = useState(fromOrdinal(ordinal(dateKey()) - 29));
  const [to, setTo] = useState(dateKey());
  const [subject, setSubject] = useState("");
  const [pillar, setPillar] = useState("");
  const [complexity, setComplexity] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const choosePeriod = (next: ChartPeriod) => {
    setPeriod(next);
    if (next !== "dates") {
      const today = dateKey();
      setFrom(fromOrdinal(ordinal(today) - next + 1));
      setTo(today);
    }
  };
  const inPeriod = (date: string) => {
    const day = ordinal(date);
    return Number.isFinite(day) && (!from || date >= from) && (!to || date <= to);
  };
  const subjectTopics = data.topics.filter((item) => !subject || item.subjectName === subject);
  const scoped = subjectTopics.filter((item) =>
    (!pillar || item.level === Number(pillar)) &&
    (!complexity || complexityOf(item) === Number(complexity)),
  );
  const ids = new Set(scoped.filter((item) => !topic || item.id === topic).map((item) => item.id));
  const matches = (id: string) => (!subject && !pillar && !complexity && !topic) || ids.has(id);
  const sessions = data.fiveStepSessions.filter((item) => inPeriod(item.date) && matches(item.topicId));
  const approved = sessions.filter((item) => item.passedValidation && !item.interrupted).length;
  const interrupted = sessions.filter((item) => item.interrupted).length;
  const failed = sessions.length - approved - interrupted;
  const byDay = new Map<number, number>();
  for (const { date, elapsedSeconds } of sessions) {
    if (elapsedSeconds != null && Number.isFinite(elapsedSeconds)) {
      const day = ordinal(date);
      byDay.set(day, (byDay.get(day) ?? 0) + elapsedSeconds);
    }
  }
  const totalHours = Array.from(byDay.values()).reduce((sum, value) => sum + value, 0) / 3600;
  const byWeek = new Map<number, number>();
  for (const [day, seconds] of byDay) {
    const weekStart = day - ((weekday(day) + 6) % 7);
    byWeek.set(weekStart, (byWeek.get(weekStart) ?? 0) + seconds / 3600);
  }
  const timeSeries = [...byWeek].sort(([a], [b]) => a - b).map(([day, hours]) => ({ day, hours }));
  const weeklyGoal = data.plan ? data.plan.minutes.reduce((sum, minutes) => sum + minutes, 0) / 60 : 0;
  async function copyReport() {
    const report = [
      "EVERWESTY · Protocolo de Ascensão Cognitiva",
      [from ? displayDate(from) : "Desde o início", to ? displayDate(to) : "Sem data final"].join(" · "),
      subject || "Todas as matérias",
      ...(pillar ? [`Pilar ${pillar}`] : []),
      ...(complexity ? [`Complexidade ${complexity}`] : []),
      ...(topic ? [scoped.find((item) => item.id === topic)?.name ?? "Subpilar selecionado"] : []),
      `Ciclos registrados: ${sessions.length}`,
      `Aprovados: ${approved}`,
      `Reprovados: ${failed}`,
      `Interrompidos: ${interrupted}`,
      `Horas cronometradas: ${timeSeries.length ? decimal.format(totalHours) : "Sem medição"}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(report);
      setMessage("Relatório copiado.");
    } catch {
      setMessage(report);
    }
  }

  return (
    <section className="dashboard-report chart-panel" aria-labelledby="dashboard-method-title">
      <header className="dashboard-panel-header">
        <div>
          <span className="section-eyebrow">RESULTADOS DA JORNADA</span>
          <h2 id="dashboard-method-title"><Timer size={22} aria-hidden="true" /> Ascensão Cognitiva</h2>
          <p>Resultados dos ciclos e tempo cronometrado.</p>
        </div>
        <button type="button" className="dashboard-action" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? "Recolher" : "Abrir análise"}</button>
      </header>
      {expanded && <div className="dashboard-method-content">
      {message && <pre className="dashboard-copy-result" role="status">{message}</pre>}
      <div className="dashboard-filters">
        <div className="dashboard-filter-heading"><h3><SlidersHorizontal size={18} aria-hidden="true" /> Filtros</h3><ChartPeriodPicker value={period} onChange={choosePeriod} label="Período dos ciclos" /></div>
        <div className="dashboard-filter-grid">
          <label>
            Matéria
            <select value={subject} onChange={(event) => { setSubject(event.target.value); setPillar(""); setTopic(""); }}>
              <option value="">Todas</option>
              {[...new Set(data.topics.map((item) => item.subjectName))].sort((a, b) => a.localeCompare(b, "pt-BR"))
                .map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Pilar
            <select value={pillar} onChange={(event) => { setPillar(event.target.value); setTopic(""); }}>
              <option value="">Todos</option>
              {[...new Set(subjectTopics.map((item) => item.level))].sort((a, b) => a - b)
                .map((level) => <option key={level}>{level}</option>)}
            </select>
          </label>
          <DateFilterField label="Data inicial" value={from} max={to || undefined} onChange={(value) => { setFrom(value); setPeriod("dates"); }} />
          <DateFilterField label="Data final" value={to} min={from || undefined} onChange={(value) => { setTo(value); setPeriod("dates"); }} />
          <label>
            Complexidade
            <select value={complexity} onChange={(event) => { setComplexity(event.target.value); setTopic(""); }}>
              <option value="">Todas</option>
              {Array.from({ length: 10 }, (_, index) => <option key={index}>{index + 1}</option>)}
            </select>
          </label>
          <label>
            Subpilar
            <select value={topic} onChange={(event) => setTopic(event.target.value)}>
              <option value="">Todos</option>
              {scoped.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-method-chart">
          <h3>Resultado dos ciclos</h3>
          <Breakdown total={sessions.length} empty="Conclua um ciclo do PAC para acompanhar os resultados." rows={[
            { label: "Aprovados", value: approved, tone: "green" },
            { label: "Reprovados", value: failed, tone: "red" },
            { label: "Interrompidos", value: interrupted, tone: "muted" },
          ]} />
        </div>
        <div className="dashboard-method-chart">
          <h3><Clock3 size={20} aria-hidden="true" /> Horas de estudo por semana</h3>
          {timeSeries.length > 0 && <p className="dashboard-note">{decimal.format(totalHours)} h cronometradas · {weeklyGoal ? `linha clara: ${decimal.format(weeklyGoal)} h disponíveis por semana` : "sem meta semanal definida"}.</p>}
          {timeSeries.length ? (
            <ChartReveal className="dashboard-chart-frame dashboard-chart-small">{(animate) =>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={timeSeries} margin={{ top: 12, right: 18 }}>
                  <defs><linearGradient id="method-hours-bars" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#211016" /><stop offset=".3" stopColor="#6b0d1d" /><stop offset=".66" stopColor="#bb132a" /><stop offset="1" stopColor="#ed1c2e" /></linearGradient></defs>
                  <CartesianGrid stroke="#ffffff46" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="day" tickFormatter={shortDate} minTickGap={12} tickLine={false} axisLine={false} tick={axisTick} />
                  <YAxis width={45} unit=" h" tick={axisTick} domain={[0, (max: number) => Math.max(weeklyGoal, max, 1)]} />
                  <Tooltip {...chartTooltip} labelFormatter={fullDate} formatter={(value) => [`${decimal.format(Number(value))} h`, "Tempo de estudo"]} />
                  {weeklyGoal > 0 && <ReferenceLine y={weeklyGoal} stroke="#f3e7e8" strokeDasharray="5 5" />}
                  <Bar dataKey="hours" name="Horas" fill="url(#method-hours-bars)" radius={[5, 5, 0, 0]} maxBarSize={50} isAnimationActive={animate} animationDuration={850} animationEasing="ease-out" />
                </BarChart>
              </ResponsiveContainer>
            }</ChartReveal>
          ) : <p className="dashboard-note">O gráfico usa os tempos cronometrados no PAC.</p>}
        </div>
      </div>
      <button type="button" className="dashboard-action dashboard-copy-action" onClick={copyReport}>Copiar resumo</button>
      </div>}
    </section>
  );
}
