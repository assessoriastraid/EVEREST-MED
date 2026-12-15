import React, { useId, useRef, useState } from "react";
import { Plus, Trash2, Pencil, History, ChartNoAxesCombined, CalendarDays, SlidersHorizontal, ListChecks } from "lucide-react";
import { Area, Bar, CartesianGrid, ComposedChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { QuestionEntry } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { Modal, Metric, EmptyState, PageHeader } from "./ui/WorkspaceUI";
import { ChartReveal } from "./ui/ChartReveal";
import { chartTooltip } from "./ui/chartStyle";
import "./questions-tracker.css";

function QuestionDateInput({ label, hint, value, onChange, min, max, required = false }: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openCalendar = () => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try {
      if (input.showPicker) input.showPicker();
      else input.click();
    } catch {
      input.click();
    }
  };
  return <div className="question-date-field">
    <div className="question-date-heading"><label htmlFor={id}>{label}</label>{hint && <small>Ex.: {hint}</small>}</div>
    <div className="question-date-control">
      <input ref={inputRef} id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} min={min} max={max} required={required} />
      <button type="button" aria-label={`Abrir calendário de ${label.toLocaleLowerCase("pt-BR")}`} onClick={openCalendar}><CalendarDays size={18} aria-hidden="true" /></button>
    </div>
  </div>;
}
export function QuestionsTrackerModule({
  label = "Questões",
  objective,
  accent,
  description,
  topics = [],
  entries,
  onChange,
}: {
  label?: string;
  objective: string;
  accent: string;
  description: string;
  topics?: import("../types").StudyTopic[];
  entries: QuestionEntry[];
  onChange: (entries: QuestionEntry[]) => void;
}) {
  const plural = label.toLocaleLowerCase("pt-BR");
  const [form, setForm] = useState<QuestionEntry | null>(null);
  const [showHistory, setHistory] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<1 | 7 | 14 | 30 | "custom">(14);
  const [showRange, setShowRange] = useState(false);
  const [rangeFrom, setRangeFrom] = useState(fromOrdinal(ordinal(dateKey()) - 29));
  const [rangeTo, setRangeTo] = useState(dateKey());
  const [rangeError, setRangeError] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");
  const [historySubject, setHistorySubject] = useState("");
  const [historyPillar, setHistoryPillar] = useState("");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const [historyOutcome, setHistoryOutcome] = useState("all");
  const [historyLimit, setHistoryLimit] = useState(20);
  const [error, setError] = useState("");
  const today = entries.find((e) => e.date === dateKey());
  const total = entries.reduce((n, e) => n + e.count, 0);
  const correct = entries.reduce((n, e) => n + (e.correct || 0), 0);
  const recentDays = Array.from({ length: 7 }, (_, index) => fromOrdinal(ordinal(dateKey()) - 6 + index));
  const dayCounts = recentDays.map((day) => entries.filter((entry) => entry.date === day).reduce((sum, entry) => sum + entry.count, 0));
  const dayPeak = Math.max(1, ...dayCounts);
  const accuracy = total ? Math.round(correct / total * 100) : 0;
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const historySubjects = [...new Set(topics.map((topic) => topic.subjectName))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const historyPillars = [...new Set(topics.filter((topic) => !historySubject || topic.subjectName === historySubject).map((topic) => topic.level))].sort((a, b) => a - b);
  const filteredHistory = [...entries].filter((entry) => {
    const topic = entry.topicId ? topicById.get(entry.topicId) : undefined;
    const wrong = Math.max(0, entry.count - (entry.correct || 0));
    return (!historySubject || topic?.subjectName === historySubject) &&
      (!historyPillar || topic?.level === Number(historyPillar)) &&
      (!historyFrom || entry.date >= historyFrom) && (!historyTo || entry.date <= historyTo) &&
      (historyOutcome === "all" || (historyOutcome === "hits" ? (entry.correct || 0) > wrong : wrong >= (entry.correct || 0))) &&
      `${entry.date} ${displayDate(entry.date)} ${topic?.name ?? ""} ${topic?.subjectName ?? ""} ${entry.source ?? ""} ${entry.notes ?? ""}`.toLocaleLowerCase("pt-BR").includes(historyQuery.trim().toLocaleLowerCase("pt-BR"));
  }).sort((a, b) => b.date.localeCompare(a.date));
  const trendEnd = trendPeriod === "custom" ? rangeTo : dateKey();
  const trendStart = trendPeriod === "custom" ? rangeFrom : fromOrdinal(ordinal(trendEnd) - trendPeriod + 1);
  const dayTotals = new Map<string, { count: number; hits: number }>();
  for (const entry of entries) {
    if (entry.date < trendStart || entry.date > trendEnd) continue;
    const previous = dayTotals.get(entry.date) ?? { count: 0, hits: 0 };
    dayTotals.set(entry.date, { count: previous.count + entry.count, hits: previous.hits + (entry.correct || 0) });
  }
  const trend = Array.from({ length: Math.max(0, ordinal(trendEnd) - ordinal(trendStart) + 1) }, (_, index) => {
    const day = fromOrdinal(ordinal(trendStart) + index);
    const { count, hits } = dayTotals.get(day) ?? { count: 0, hits: 0 };
    return { day, count, hits, wrong: Math.max(0, count - hits) };
  });
  const trendTotal = trend.reduce((sum, day) => sum + day.count, 0);
  const trendHits = trend.reduce((sum, day) => sum + day.hits, 0);
  const trendAccuracy = trendTotal ? Math.round(trendHits / trendTotal * 100) : null;
  const peakHits = trend.reduce<(typeof trend)[number] | null>((best, day) => day.hits > 0 && (!best || day.hits >= best.hits) ? day : best, null);
  const peakWrong = trend.reduce<(typeof trend)[number] | null>((best, day) => day.wrong > 0 && (!best || day.wrong >= best.wrong) ? day : best, null);
  const trendMax = Math.max(10, Math.ceil(Math.max(...trend.map((day) => Math.max(day.hits, day.wrong))) / 25) * 25);
  const applyRange = () => {
    if (!rangeFrom || !rangeTo || rangeFrom > rangeTo || rangeTo > dateKey()) {
      setRangeError("Escolha um início e um fim válidos, até hoje.");
      return;
    }
    if (ordinal(rangeTo) - ordinal(rangeFrom) > 1095) {
      setRangeError("Selecione até 3 anos por vez.");
      return;
    }
    setRangeError("");
    setTrendPeriod("custom");
    setShowRange(false);
  };
  const open = (entry?: QuestionEntry) => {
    setError("");
    setForm(
      entry ?? {
        id: crypto.randomUUID(),
        date: dateKey(),
        count: 0,
        correct: 0,
        notes: "",
      },
    );
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (
      !Number.isInteger(form.count) ||
      !Number.isInteger(form.correct) ||
      form.count < 1 ||
      form.correct < 0 ||
      form.correct > form.count
    ) {
      setError(
        `Informe o total de ${plural} e um número de acertos entre zero e esse total.`,
      );
      return;
    }
    if (form.date > dateKey()) {
      setError("Escolha hoje ou uma data anterior.");
      return;
    }
    onChange(
      [form, ...entries.filter((e) => e.id !== form.id)].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    );
    setForm(null);
  };
  return (
    <div className="screen-stack questions-page">
      <PageHeader eyebrow={`EVERESTY · ${objective}`} title={label} accent={accent} description={description} action={<div className="questions-header-actions">
        <button className="button-primary" onClick={() => open()}><Plus size={16} aria-hidden="true" /> Registrar {plural}</button>
      </div>} />
    <section className="questions-panel surface-panel">
      <div className="panel-heading">
        <div>
          <h2 className="questions-resolved-title"><ListChecks size={25} aria-hidden="true" />{label} resolvidas</h2>
          <p>
            Registre as {plural} do dia para acompanhar seu ritmo e seus
            acertos.
          </p>
        </div>
      </div>
      <div className="metrics-grid three">
        <Metric
          label="Hoje"
          value={entries
            .filter((e) => e.date === dateKey())
            .reduce((n, e) => n + e.count, 0)}
          detail={`${plural} registradas`}
          visual={<div className="question-week-bars" role="img" aria-label={`${label} nos últimos sete dias: ${dayCounts.join(", ")}`}>
            {dayCounts.map((count, index) => <span key={recentDays[index]} title={`${displayDate(recentDays[index])}: ${count}`}><i style={{ height: `${Math.max(3, count / dayPeak * 100)}%` }} /><small>{recentDays[index].slice(-2)}</small></span>)}
          </div>}
        />
        <Metric
          label="Total registrado"
          value={total}
          detail="em todo o histórico"
          visual={<div className="question-composition"><div role="img" aria-label={`${correct} acertos e ${Math.max(0, total - correct)} outras ${plural}`}><i style={{ width: `${accuracy}%` }} /></div><small>{correct} acertos · {Math.max(0, total - correct)} outras</small></div>}
        />
        <Metric
          label="Aproveitamento"
          value={total ? `${Math.round((correct / total) * 100)}%` : "—"}
          detail={
            total
              ? `${correct} acertos em ${total} ${plural}`
              : `Adicione ${plural} para acompanhar`
          }
          visual={<div className="question-accuracy-track"><div role="img" aria-label={`${accuracy}% de aproveitamento`}><i style={{ width: `${accuracy}%` }} /></div><small>{total ? `Acertos / ${plural} registradas` : "Aguardando registros"}</small></div>}
        />
      </div>
      <section className="questions-trend" aria-label="Evolução das questões">
        <header className="questions-trend-heading">
          <div><span className="section-eyebrow">RITMO E RESULTADO</span><h3><ChartNoAxesCombined size={21} aria-hidden="true" /> Evolução das questões</h3><p><strong>{trendTotal.toLocaleString("pt-BR")}</strong> questões · <strong>{trendAccuracy === null ? "—" : `${trendAccuracy}%`}</strong> de acerto no período</p></div>
          <div className="questions-trend-periods" role="group" aria-label="Período do gráfico">
            {([1, 7, 14, 30] as const).map((days) => <button key={days} type="button" aria-pressed={trendPeriod === days} onClick={() => { setTrendPeriod(days); setShowRange(false); }}>{days === 1 ? "Hoje" : `${days} dias`}</button>)}
            <button type="button" aria-label="Selecionar período personalizado" aria-pressed={trendPeriod === "custom"} aria-expanded={showRange} onClick={() => setShowRange(!showRange)}><CalendarDays size={16} aria-hidden="true" /><span>Datas</span></button>
          </div>
        </header>
        {showRange && <div className="questions-range-panel" aria-label="Período personalizado">
          <QuestionDateInput label="Data inicial" max={rangeTo || dateKey()} value={rangeFrom} onChange={(value) => { setRangeFrom(value); setRangeError(""); }} />
          <QuestionDateInput label="Data final" min={rangeFrom} max={dateKey()} value={rangeTo} onChange={(value) => { setRangeTo(value); setRangeError(""); }} />
          <button type="button" className="button-primary" onClick={applyRange}>Aplicar período</button>
          {rangeError && <p role="alert">{rangeError}</p>}
        </div>}
        {trendPeriod === "custom" && <p className="questions-selected-range">De {displayDate(trendStart)} até {displayDate(trendEnd)}</p>}
        <div className="questions-trend-legend"><span><i data-series="hits" /> Acertos por dia</span><span><i data-series="wrong" /> Erros por dia</span></div>
        <div className="questions-peak-grid">
          <div data-tone="hits"><span>Maior pico de acertos</span><strong>{peakHits ? peakHits.hits.toLocaleString("pt-BR") : "—"}</strong><small>{peakHits ? displayDate(peakHits.day) : "Sem registros no período"}</small></div>
          <div data-tone="wrong"><span>Maior pico de erros</span><strong>{peakWrong ? peakWrong.wrong.toLocaleString("pt-BR") : "—"}</strong><small>{peakWrong ? displayDate(peakWrong.day) : "Sem registros no período"}</small></div>
        </div>
        <ChartReveal className="questions-trend-chart" mountOnEnter={false}>{(animate) => <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={trend} margin={{ top: 16, right: 12, bottom: 0, left: -22 }}>
            <defs>
              <linearGradient id="questions-hits-fill" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#0b1711" stopOpacity={.92}/><stop offset=".38" stopColor="#103a27" stopOpacity={.8}/><stop offset=".72" stopColor="#16784b" stopOpacity={.78}/><stop offset="1" stopColor="#26c879" stopOpacity={.9}/></linearGradient>
              <linearGradient id="questions-wrong-fill" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#1c0d13" stopOpacity={.94}/><stop offset=".38" stopColor="#4f0c1a" stopOpacity={.82}/><stop offset=".72" stopColor="#a80e28" stopOpacity={.8}/><stop offset="1" stopColor="#ed1c2e" stopOpacity={.92}/></linearGradient>
            </defs>
            <CartesianGrid stroke="#ffffff16" vertical={false}/>
            <XAxis dataKey="day" tickFormatter={(day) => trendPeriod === 1 ? "Hoje" : displayDate(day, { day: "2-digit", month: "2-digit" })} tick={{ fill: "#bcb5bc", fontSize: 11 }} minTickGap={34} tickLine={false} axisLine={false}/>
            <YAxis allowDecimals={false} domain={[0, trendMax]} tick={{ fill: "#bcb5bc", fontSize: 11 }} tickLine={false} axisLine={false}/>
            <Tooltip {...chartTooltip} labelFormatter={(day) => displayDate(String(day))} formatter={(value, name) => [Number(value).toLocaleString("pt-BR"), name]}/>
            {trendPeriod === 1 ? <>
              <Bar dataKey="hits" name="Acertos" fill="url(#questions-hits-fill)" radius={[7, 7, 1, 1]} maxBarSize={64} isAnimationActive={animate} animationDuration={1050}/>
              <Bar dataKey="wrong" name="Erros" fill="url(#questions-wrong-fill)" radius={[7, 7, 1, 1]} maxBarSize={64} isAnimationActive={animate} animationDuration={1050}/>
            </> : <>
              <Area type="monotone" dataKey="wrong" name="Erros" stroke="#ed1c2e" strokeWidth={3} fill="url(#questions-wrong-fill)" dot={false} activeDot={{ r: 5, fill: "#ed1c2e", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={animate} animationDuration={1250}/>
              <Area type="monotone" dataKey="hits" name="Acertos" stroke="#32c879" strokeWidth={3.5} fill="url(#questions-hits-fill)" dot={false} activeDot={{ r: 5, fill: "#32c879", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={animate} animationDuration={1250}/>
              {peakHits && <ReferenceDot x={peakHits.day} y={peakHits.hits} r={6} fill="#32c879" stroke="#fff" strokeWidth={2} ifOverflow="visible" />}
              {peakWrong && <ReferenceDot x={peakWrong.day} y={peakWrong.wrong} r={6} fill="#ed1c2e" stroke="#fff" strokeWidth={2} ifOverflow="visible" />}
            </>}
          </ComposedChart>
        </ResponsiveContainer>}</ChartReveal>
        {!trendTotal && <p className="questions-trend-empty">Registre questões para acompanhar seus acertos e erros aqui.</p>}
      </section>
    </section>
    <section className="question-history-panel surface-panel" id="question-history" aria-labelledby="question-history-title">
      <header className="question-history-heading"><div><span className="section-eyebrow">REGISTROS DA JORNADA</span><h2 id="question-history-title"><History size={23} aria-hidden="true" /> Histórico de questões</h2><p>Encontre registros por data, matéria, pilar ou resultado.</p></div><button type="button" className="button-secondary" onClick={() => setHistory(!showHistory)} aria-expanded={showHistory}>{showHistory ? "Recolher" : "Abrir histórico"}</button></header>
      {showHistory && <div className="question-history-content">
        <div className="question-history-filters" aria-label="Filtrar histórico de questões">
          <div className="question-history-filter-title"><SlidersHorizontal size={17} aria-hidden="true" /><strong>Filtros</strong></div>
          <label>Matéria<select value={historySubject} onChange={(event) => { setHistorySubject(event.target.value); setHistoryPillar(""); setHistoryLimit(20); }}><option value="">Todas as matérias</option>{historySubjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
          <label>Pilar<select value={historyPillar} onChange={(event) => { setHistoryPillar(event.target.value); setHistoryLimit(20); }}><option value="">Todos os pilares</option>{historyPillars.map((level) => <option key={level} value={level}>Pilar {String(level).padStart(2, "0")}</option>)}</select></label>
          <QuestionDateInput label="Data inicial" hint={displayDate(fromOrdinal(ordinal(dateKey()) - 29), { day: "2-digit", month: "2-digit", year: "numeric" })} max={historyTo || dateKey()} value={historyFrom} onChange={(value) => { setHistoryFrom(value); setHistoryLimit(20); }} />
          <QuestionDateInput label="Data final" hint={displayDate(dateKey(), { day: "2-digit", month: "2-digit", year: "numeric" })} min={historyFrom} max={dateKey()} value={historyTo} onChange={(value) => { setHistoryTo(value); setHistoryLimit(20); }} />
          <label>Resultado<select value={historyOutcome} onChange={(event) => { setHistoryOutcome(event.target.value); setHistoryLimit(20); }}><option value="all">Todos os resultados</option><option value="hits">Mais acertos</option><option value="wrong">Mais erros ou empate</option></select></label>
          <label>Buscar<input type="search" placeholder="Conteúdo, fonte ou anotação" value={historyQuery} onChange={(event) => { setHistoryQuery(event.target.value); setHistoryLimit(20); }} /></label>
        </div>
        <p className="question-history-count">{filteredHistory.length} de {entries.length} registros</p>
        <div className="question-history">
          {filteredHistory.length ? filteredHistory.slice(0, historyLimit).map((entry) => {
            const topic = entry.topicId ? topicById.get(entry.topicId) : undefined;
            const hits = entry.correct ?? 0;
            return <article className="history-row question-history-row" key={entry.id}>
              <div className="question-history-main">
                <strong className="question-history-topic">{topic?.name || "Questões sem conteúdo vinculado"}</strong>
                <div className="question-history-meta">
                  {topic?.subjectName && <span className="question-history-subject">{topic.subjectName}</span>}
                  {topic?.level && <span>Pilar {String(topic.level).padStart(2, "0")}</span>}
                  <time dateTime={entry.date}>{displayDate(entry.date)}</time>
                </div>
                {(entry.source || entry.notes) && <p className="question-history-context">{entry.source && <span>{entry.source}</span>}{entry.notes && <span>{entry.notes}</span>}</p>}
              </div>
              <div className="question-history-score"><span><strong>{hits}</strong> de {entry.count} acertos</span><div className="question-history-score-track" aria-hidden="true"><i style={{ width: `${entry.count ? Math.min(100, hits / entry.count * 100) : 0}%` }} /></div></div>
              <div className="button-row"><button className="icon-button" aria-label={`Editar ${plural} de ${displayDate(entry.date)}`} disabled={entry.method} onClick={() => open(entry)}><Pencil size={16} /></button><button className="icon-button danger" disabled={entry.method} aria-label={`Excluir ${plural} de ${displayDate(entry.date)}`} onClick={() => { if (confirm(`Excluir este registro de ${plural}?`)) onChange(entries.filter((e) => e.id !== entry.id)); }}><Trash2 size={16} /></button></div>
            </article>;
          }) : <EmptyState title={entries.length ? "Nenhum registro encontrado" : `Você ainda não registrou ${plural}`}>{entries.length ? "Ajuste os filtros para ver outros resultados." : "Adicione seu primeiro registro para acompanhar os resultados."}</EmptyState>}
        </div>
        {filteredHistory.length > historyLimit && <button type="button" className="button-secondary" onClick={() => setHistoryLimit(historyLimit + 20)}>Mostrar mais registros</button>}
      </div>}
    </section>
      {form && (
        <Modal
          title={
            entries.some((e) => e.id === form.id)
              ? `Editar registro de ${plural}`
              : `Registrar ${plural}`
          }
          onClose={() => setForm(null)}
        >
          <form className="app-form" onSubmit={submit}>
            <QuestionDateInput label="Data" required max={dateKey()} value={form.date} onChange={(value) => setForm({ ...form, date: value })} />
            <div className="form-grid">
              <label>
                {label} resolvidas
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.count}
                  onChange={(e) =>
                    setForm({ ...form, count: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                Acertos
                <input
                  type="number"
                  min="0"
                  max={form.count}
                  step="1"
                  required
                  value={form.correct}
                  onChange={(e) =>
                    setForm({ ...form, correct: Number(e.target.value) })
                  }
                />
              </label>
            </div>
            <label>
              Conteúdo
              <select
                value={form.topicId ?? ""}
                onChange={(e) => setForm({ ...form, topicId: e.target.value })}
              >
                <option value="">Sem vínculo</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.subjectName} · {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Fonte
              <input
                value={form.source ?? ""}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              />
            </label>
            <label>
              Omissões
              <input
                type="number"
                min="0"
                value={form.omitted ?? 0}
                onChange={(e) => setForm({ ...form, omitted: +e.target.value })}
              />
            </label>
            <label>
              Minutos investidos
              <input
                min="0"
                type="number"
                value={form.minutes ?? 0}
                onChange={(e) => setForm({ ...form, minutes: +e.target.value })}
              />
            </label>
            <label>
              Anotações (opcional)
              <textarea
                rows={3}
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="O que você estudou?"
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>
              <button className="button-primary" type="submit">
                Salvar registro
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
