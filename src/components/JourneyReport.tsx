import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { ChartPanel } from "./ui/WorkspaceUI";
import { chartTooltip } from "./ui/chartStyle";

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const axisTick = { fill: "#c5bfc4", fontSize: 12 };
const shortDate = (day: number) => displayDate(fromOrdinal(Math.round(day)), { day: "2-digit", month: "2-digit" });
const fullDate = (day: unknown) =>
  Number.isFinite(Number(day)) ? displayDate(fromOrdinal(Math.round(Number(day)))) : "";
const dateDomain = [(min: number) => min - 1, (max: number) => max + 1] as const;
const complexityOf = (topic: StudyData["topics"][number]) => topic.complexity ?? Math.min(10, topic.level);

type Segment = { label: string; value: number; tone: "light" | "red" | "muted" };

function Breakdown({ rows, total, empty }: { rows: Segment[]; total: number; empty: string }) {
  return total ? (
    <>
      <div className="dashboard-stacked-bar dashboard-breakdown" aria-hidden="true">
        {rows.map(({ label, value, tone }) => (
          <span key={label} data-tone={tone} style={{ width: `${100 * value / total}%` }} />
        ))}
      </div>
      <ul className="dashboard-breakdown-labels">
        {rows.map(({ label, value, tone }) => (
          <li key={label}><i data-tone={tone} aria-hidden="true" />{label}<strong>{value}</strong></li>
        ))}
      </ul>
    </>
  ) : <p className="dashboard-note">{empty}</p>;
}

export function JourneyReport({ data }: { data: StudyData }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(dateKey());
  const [subject, setSubject] = useState("");
  const [pillar, setPillar] = useState("");
  const [complexity, setComplexity] = useState("");
  const [topic, setTopic] = useState("");
  const [chosenUnit, setUnit] = useState<string>();
  const [message, setMessage] = useState("");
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
  const reviews = (data.reviewLog ?? []).filter((item) => inPeriod(item.date) && matches(item.topicId));
  const checked = reviews.filter((item) => item.outcome === "retained" || item.outcome === "revalidate");
  const retained = checked.filter((item) => item.outcome === "retained").length;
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
  const timeSeries = Array.from(byDay.entries()).sort(([a], [b]) => a - b)
    .map(([day, seconds]) => ({ day, hours: seconds / 3600 }));
  const periodAssessments = (data.assessments ?? []).filter((item) => inPeriod(item.date));
  const units = [...new Set(periodAssessments.map((item) => item.unit))];
  const unit = units.find((item) => item === chosenUnit) ?? units.find((item) => item === data.targetUnit) ?? units[0] ?? "";
  const assessments = periodAssessments.filter((item) => item.unit === unit)
    .map((item) => ({ ...item, day: ordinal(item.date) }))
    .sort((a, b) => a.day - b.day);

  async function copyReport() {
    const report = [
      "EVERWESTY",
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
      `Revisões registradas: ${reviews.length}`,
      `Verificações de retenção: ${checked.length}`,
      `Retenção confirmada: ${retained}`,
      `Revalidação indicada: ${checked.length - retained}`,
      `Retenção nas verificações: ${checked.length ? decimal.format(100 * retained / checked.length) + "%" : "Sem verificação"}`,
      ...assessments.map((item) => `${displayDate(item.date)} · ${item.name} · ${item.score} ${item.unit}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(report);
      setMessage("Relatório copiado.");
    } catch {
      setMessage(report);
    }
  }

  return (
    <section className="dashboard-report" aria-labelledby="dashboard-report-title">
      <header className="dashboard-panel-header dashboard-report-header">
        <h2 id="dashboard-report-title">Relatório da jornada</h2>
        <button type="button" className="dashboard-action" onClick={copyReport}>Copiar relatório</button>
      </header>
      {message && <pre className="dashboard-copy-result" role="status">{message}</pre>}
      <details className="dashboard-filters chart-panel">
        <summary>Filtrar relatório</summary>
        <div className="dashboard-filter-grid">
          <label>De<input type="date" max={to || undefined} value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label>Até<input type="date" min={from || undefined} value={to} onChange={(event) => setTo(event.target.value)} /></label>
          <label>
            Matéria dos ciclos e revisões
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
      </details>
      <div className="dashboard-grid">
        <ChartPanel title="Resultado dos ciclos" description={`${sessions.length} ciclos registrados no período.`}>
          <Breakdown total={sessions.length} empty="Conclua um ciclo no Método para acompanhar os resultados." rows={[
            { label: "Aprovados", value: approved, tone: "light" },
            { label: "Reprovados", value: failed, tone: "red" },
            { label: "Interrompidos", value: interrupted, tone: "muted" },
          ]} />
        </ChartPanel>
        <ChartPanel title="Retenção nas revisões" description={`${reviews.length} revisões no período, com ${checked.length} verificações de retenção.`}>
          <Breakdown total={reviews.length} empty="Registre revisões para acompanhar a retenção dos conteúdos." rows={[
            { label: "Retenção confirmada", value: retained, tone: "light" },
            { label: "Revalidação indicada", value: checked.length - retained, tone: "red" },
            { label: "Prática sem verificação", value: reviews.length - checked.length, tone: "muted" },
          ]} />
        </ChartPanel>
        <ChartPanel title="Tempo de estudo" description={timeSeries.length ? `${decimal.format(totalHours)} h cronometradas nos ciclos do período.` : undefined}>
          {timeSeries.length ? (
            <div className="dashboard-chart-frame dashboard-chart-small">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={timeSeries} margin={{ top: 12, right: 18 }}>
                  <CartesianGrid stroke="#fff2" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="day" type="number" domain={dateDomain} tickFormatter={shortDate} allowDecimals={false} tick={axisTick} />
                  <YAxis width={45} unit=" h" tick={axisTick} />
                  <Tooltip {...chartTooltip} labelFormatter={fullDate} formatter={(value) => [`${decimal.format(Number(value))} h`, "Tempo de estudo"]} />
                  <Line dataKey="hours" stroke="#ed1c2e" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="dashboard-note">O gráfico usa os tempos cronometrados no Método.</p>}
        </ChartPanel>
        <ChartPanel title="Evolução nos simulados" description={unit ? `Notas em ${unit}.` : undefined}>
          {units.length > 1 && (
            <label className="dashboard-unit">
              Unidade da nota
              <select value={unit} onChange={(event) => setUnit(event.target.value)}>
                {units.map((item) => <option key={item} value={item}>{item || "Sem unidade"}</option>)}
              </select>
            </label>
          )}
          {assessments.length ? (
            <div className="dashboard-chart-frame dashboard-chart-small">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={assessments} margin={{ top: 18, right: 18 }}>
                  <CartesianGrid stroke="#fff2" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="day" type="number" domain={dateDomain} tickFormatter={shortDate} allowDecimals={false} tick={axisTick} />
                  <YAxis width={46} tick={axisTick} />
                  <Tooltip {...chartTooltip} labelFormatter={(label, payload) => `${payload[0]?.payload?.name ?? "Avaliação"} · ${fullDate(label)}`} />
                  <Line dataKey="score" name={unit || "Nota"} stroke="#ed1c2e" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
                  {unit === data.targetUnit && data.targetScore != null && (
                    <ReferenceLine y={data.targetScore} ifOverflow="extendDomain" label={{ value: "Meta", fill: "#f0edf0", position: "insideTopRight" }} stroke="#f0edf0" strokeDasharray="4 4" />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="dashboard-note">As notas registradas em Simulados aparecem aqui.</p>}
        </ChartPanel>
      </div>
    </section>
  );
}
