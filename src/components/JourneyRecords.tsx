import { reviewQueue } from "../utils/retention";
import { AssessmentForm } from "./AssessmentForm";
import { MockAnalytics } from "./MockAnalytics";
import { AnimatedValue } from "./ui/AnimatedValue";
import { useId, useRef, useState, type CSSProperties } from "react";
import { CalendarDays, History, ListFilter, Plus, SlidersHorizontal, X } from "lucide-react";
import { EmptyState, Modal, PageHeader } from "./ui/WorkspaceUI";
import { ReviewDashboard } from "./ReviewDashboard";
import "./reviews.css";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { plannedEssayCount } from "../utils/essays";
export function Assessments({
  data,
  update,
}: {
  data: StudyData;
  update: Update;
}) {
  const [showRegistration, setShowRegistration] = useState(false);
  const mockTarget = plannedEssayCount(data.plan, { weekly: data.examGoals?.mockWeekly, monthly: data.examGoals?.mockMonthly }) ?? data.examGoals?.mockCount;
  const registeredIds = new Set((data.assessments ?? []).map((entry) => entry.id));
  const mockCount = (data.assessments?.length ?? 0) + data.mockTests.filter((entry) => !registeredIds.has(entry.id)).length;
  const bestScore = data.assessments?.length ? Math.max(...data.assessments.map((entry) => entry.score || 0)) : 0;
  const progressStyle = (value: number, target?: number) => ({ "--metric-progress": `${target ? Math.min(100, value / target * 100) : 0}%` }) as CSSProperties;
  const metric = (label: string, current: number | null, target: number | null | undefined, unit: string, detail?: string) => <div key={label} style={progressStyle(current ?? 0, target ?? undefined)}>
    <span>{label}</span>
    <div className="assessment-metric-numbers"><div><small>META</small><strong>{target == null ? "—" : <AnimatedValue value={target} />}</strong><small>{unit}</small></div><div><small>ALCANÇADO</small><b>{current == null ? "—" : <AnimatedValue value={current} />}</b><small>{unit}</small></div></div>
    {detail && <small className="assessment-metric-detail">{detail}</small>}
  </div>;
  return (
    <div className="assessment-page">
      <header className="assessment-overview"><div><span className="section-eyebrow">SEU PERCURSO</span><h2>Desempenho e evolução</h2><p>Registre as provas e acompanhe seus resultados em relação às metas.</p></div><button type="button" className="button-primary" aria-expanded={showRegistration} onClick={() => setShowRegistration(!showRegistration)}>{showRegistration ? <X size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}{showRegistration ? "Fechar registro" : "Registrar simulado"}</button></header>
      {showRegistration && <div id="assessment-registration"><AssessmentForm data={data} update={update} onSaved={() => setShowRegistration(false)} /></div>}
      <div className="assessment-summary" aria-label="Desempenho em relação às metas">
        {metric("Simulados", mockCount, mockTarget, "provas")}
        {metric("Melhor nota geral", bestScore || null, data.targetScore, "pontos")}
        {["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"].map((area) => {
          const results = (data.assessments ?? []).flatMap((entry) => entry.areas?.filter((item) => item.name === area) ?? []);
          const best = results.length ? Math.max(...results.map((item) => item.correct)) : null;
          const target = data.examGoals?.areaCorrect?.[area];
          const scores = results.map((item) => item.score).filter((value): value is number => value != null);
          const scoreTarget = data.examGoals?.areaScores?.[area];
          return metric(area, best, target, "acertos", `Nota ${scores.length ? Math.max(...scores).toLocaleString("pt-BR") : "—"}${scoreTarget != null ? ` · meta ${scoreTarget}` : ""}`);
        })}
      </div>
      <MockAnalytics data={data} />
      {data.mockTests.some((entry) => !registeredIds.has(entry.id)) && <section className="assessment-history assessment-legacy"><h2>Registros anteriores</h2>
        {data.mockTests.filter((entry) => !registeredIds.has(entry.id)).map((x) => <div className="assessment-record" key={x.id}><strong>{x.title}</strong><span>{displayDate(x.date)}</span></div>)}
      </section>}
    </div>
  );
}
type ReviewFilter = { query: string; subject: string; pillar: string; from: string; to: string; result: string };
const emptyReviewFilter = (): ReviewFilter => ({ query: "", subject: "", pillar: "", from: "", to: "", result: "" });
const reviewOutcomeLabels = { practice: "Prática sem verificação", retained: "Retenção confirmada", revalidate: "Revalidar domínio" } as const;

function ReviewDateInput({ label, hint, value, onChange, min, max }: { label: string; hint: string; value: string; onChange: (value: string) => void; min?: string; max?: string }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openCalendar = () => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try { if (input.showPicker) input.showPicker(); else input.click(); }
    catch { input.click(); }
  };
  return <div className="review-date-field">
    <div className="review-date-heading"><label htmlFor={id}>{label}</label><small>Ex.: {hint}</small></div>
    <div className="review-date-control"><input ref={inputRef} id={id} type="date" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} /><button type="button" aria-label={`Abrir calendário de ${label.toLocaleLowerCase("pt-BR")}`} onClick={openCalendar}><CalendarDays size={18} aria-hidden="true" /></button></div>
  </div>;
}

function ReviewFilterBar({ kind, value, onChange, topics, pillarsData }: { kind: "queue" | "history"; value: ReviewFilter; onChange: (value: ReviewFilter) => void; topics: StudyData["topics"]; pillarsData: StudyData["pillarsData"] }) {
  const subjects = [...new Set(topics.map((item) => item.subjectName).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const pillars = [...new Set(topics.filter((item) => !value.subject || item.subjectName === value.subject).map((item) => item.level))].sort((a, b) => a - b);
  const today = dateKey();
  return <div className="review-filter-bar" aria-label={kind === "queue" ? "Filtrar fila de revisões" : "Filtrar histórico de revisões"}>
    <div className="review-filter-title"><SlidersHorizontal size={17} aria-hidden="true" /><strong>Filtros</strong></div>
    <label>Matéria<select value={value.subject} onChange={(event) => onChange({ ...value, subject: event.target.value, pillar: "" })}><option value="">Todas as matérias</option>{subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
    <label>Pilar<select value={value.pillar} onChange={(event) => onChange({ ...value, pillar: event.target.value })}><option value="">Todos os pilares</option>{pillars.map((level) => <option key={level} value={level}>{String(level).padStart(2, "0")} · {value.subject ? (pillarsData.find((item) => item.name === value.subject)?.levels.find((item) => item.level === level)?.title ?? `Pilar ${level}`) : `Pilar ${level}`}</option>)}</select></label>
    <ReviewDateInput label="Data inicial" hint={displayDate(fromOrdinal(ordinal(today) - 29), { day: "2-digit", month: "2-digit", year: "numeric" })} value={value.from} max={value.to || (kind === "history" ? today : undefined)} onChange={(from) => onChange({ ...value, from })} />
    <ReviewDateInput label="Data final" hint={displayDate(today, { day: "2-digit", month: "2-digit", year: "numeric" })} value={value.to} min={value.from || undefined} max={kind === "history" ? today : undefined} onChange={(to) => onChange({ ...value, to })} />
    <label>{kind === "queue" ? "Situação" : "Resultado"}<select value={value.result} onChange={(event) => onChange({ ...value, result: event.target.value })}><option value="">{kind === "queue" ? "Todas as situações" : "Todos os resultados"}</option>{kind === "queue" ? <><option value="overdue">Atrasadas</option><option value="today">Para hoje</option><option value="upcoming">Agendadas</option></> : Object.entries(reviewOutcomeLabels).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>
    <label>Buscar<input type="search" value={value.query} onChange={(event) => onChange({ ...value, query: event.target.value })} placeholder="Conteúdo, matéria ou anotação" /></label>
  </div>;
}

export function Reviews({ data, update, objective }: { data: StudyData; update: Update; objective: string }) {
  const [topic, selectTopic] = useState(data.topics[0]?.id ?? ""),
    [checkpoint, selectCheckpoint] = useState(""),
    [error, setError] = useState(""),
    [editing, setEditing] = useState(false),
    [notice, setNotice] = useState("");
  const [queueFilter, setQueueFilter] = useState(emptyReviewFilter);
  const [historyFilter, setHistoryFilter] = useState(emptyReviewFilter);
  const [queueLimit, setQueueLimit] = useState(12);
  const [historyLimit, setHistoryLimit] = useState(12);
  const [showQueue, setShowQueue] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const today = dateKey(),
    queue = reviewQueue(data),
    history = [...(data.reviewLog ?? [])].sort((a, b) =>
      b.date.localeCompare(a.date) || (b.recordedAt ?? 0) - (a.recordedAt ?? 0)),
    nameOf = (id: string) =>
      data.topics.find((t) => t.id === id)?.name ?? "Conteúdo arquivado";
  const pillarTitleOf = (subject?: string, level?: number) => data.pillarsData.find((item) => item.name === subject)?.levels.find((item) => item.level === level)?.title;
  const matchesFilter = (topicId: string, name: string, day: string, result: string, filter: ReviewFilter, extra = "") => {
    const item = data.topics.find((entry) => entry.id === topicId);
    return (!filter.subject || item?.subjectName === filter.subject)
      && (!filter.pillar || item?.level === Number(filter.pillar))
      && (!filter.from || day >= filter.from) && (!filter.to || day <= filter.to)
      && (!filter.result || result === filter.result)
      && `${name} ${item?.subjectName ?? ""} ${pillarTitleOf(item?.subjectName, item?.level) ?? ""} ${extra} ${displayDate(day)}`.toLocaleLowerCase("pt-BR").includes(filter.query.trim().toLocaleLowerCase("pt-BR"));
  };
  const filteredQueue = queue.filter((item) => matchesFilter(item.topicId, item.name || nameOf(item.topicId), item.due, item.due < today ? "overdue" : item.due === today ? "today" : "upcoming", queueFilter));
  const filteredHistory = history.filter((entry) => matchesFilter(entry.topicId, entry.topicName || nameOf(entry.topicId), entry.date, entry.outcome ?? "", historyFilter, entry.notes));
  function startReview(topicId = data.topics[0]?.id ?? "", checkpointId = "") {
    selectTopic(topicId);
    selectCheckpoint(checkpointId);
    setError("");
    setNotice("");
    setEditing(true);
  }
  return (
    <div className="screen-stack reviews-tab">
      <PageHeader eyebrow={`EVERESTY · ${objective}`} title="Revisões" accent="do conteúdo" description="Confira o que precisa ser retomado e registre cada revisão concluída." action={<button className="button-primary" disabled={!data.topics.length} onClick={() => startReview()}><Plus size={17} aria-hidden="true" /> Registrar revisão</button>} />
      <ReviewDashboard today={today} queue={queue} history={history} />
      <section className="surface-panel reviews-section review-records-panel" aria-labelledby="review-queue-title">
        <header className="reviews-heading review-records-heading"><div><span className="section-eyebrow">REVISÕES PENDENTES</span><h2 id="review-queue-title"><ListFilter size={23} aria-hidden="true" /> Fila de revisões</h2><p>{queue.length} {queue.length === 1 ? "revisão agendada" : "revisões agendadas"}. Encontre o próximo conteúdo para retomar.</p></div><button type="button" className="button-secondary" aria-expanded={showQueue} aria-controls="review-queue-content" onClick={() => setShowQueue(!showQueue)}>{showQueue ? "Recolher fila" : "Abrir fila"}</button></header>
        {showQueue && <div className="review-records-content" id="review-queue-content">
          <ReviewFilterBar kind="queue" value={queueFilter} onChange={(value) => { setQueueFilter(value); setQueueLimit(12); }} topics={data.topics} pillarsData={data.pillarsData} />
          <p className="review-filter-count">{filteredQueue.length} de {queue.length} revisões na fila</p>
          {notice && <p role="status">{notice}</p>}
          <div className="review-records-list">
            {filteredQueue.length ? filteredQueue.slice(0, queueLimit).map((r) => {
              const source = data.topics.find((item) => item.id === r.topicId);
              const pillarTitle = pillarTitleOf(source?.subjectName, source?.level);
              const state = r.due < today ? "overdue" : r.due === today ? "today" : "upcoming";
              return <article className="review-record-card" key={r.id}>
                <div className="review-record-main">
                  <strong className="review-record-title">{r.name || nameOf(r.topicId)}</strong>
                  <div className="review-record-meta">{source?.subjectName && <span className="review-record-subject">{source.subjectName}</span>}{source?.level && <span>Pilar {String(source.level).padStart(2, "0")}</span>}<time dateTime={r.due}>Para {displayDate(r.due)}</time></div>
                  {pillarTitle && <p className="review-record-context">{pillarTitle}</p>}
                </div>
                <div className="review-record-side"><span className="review-record-status" data-state={state}>{state === "overdue" ? "Atrasada" : state === "today" ? "Para hoje" : "Agendada"}</span>{r.due <= today && source && <button type="button" className="button-secondary" aria-label={`Registrar revisão de ${r.name || nameOf(r.topicId)}`} onClick={() => startReview(r.topicId, r.id)}>Registrar</button>}</div>
              </article>;
            }) : <EmptyState title={queue.length ? "Nenhuma revisão encontrada" : "Nenhuma revisão agendada"}>{queue.length ? "Ajuste os filtros para ver outras revisões." : data.topics.length ? "As próximas revisões aparecerão aqui." : "Adicione um conteúdo à jornada para começar."}</EmptyState>}
          </div>
          {filteredQueue.length > queueLimit && <button type="button" className="button-secondary review-show-more" onClick={() => setQueueLimit((count) => count + 12)}>Mostrar mais revisões</button>}
        </div>}
      </section>
      {editing && <Modal title="Registrar revisão" onClose={() => setEditing(false)}>
      <form className="review-entry-form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const day = String(f.get("date")),
            due = String(f.get("due"));
          if (
            (due && due <= day) ||
            (checkpoint &&
              (queue.find((q) => q.id === checkpoint)?.due ?? "") > day)
          ) {
            setError("Confira a data da revisão e a próxima verificação.");
            return;
          }
          setError("");
          const record = {
            id: crypto.randomUUID(),
            topicName: nameOf(topic),
            checkpoint,
            recordedAt: Date.now(),
            outcome: String(f.get("outcome")) as
              "practice" | "retained" | "revalidate",
            date: String(f.get("date")),
            due: String(f.get("due")),
            topicId: String(f.get("topic")),
            count: Number(f.get("count")),
            notes: String(f.get("notes")),
          };
          update((c) => ({
            ...c,
            reviewLog: [record, ...(c.reviewLog ?? [])],
          }));
          selectCheckpoint("");
          setEditing(false);
          setNotice("Revisão registrada.");
        }}
      >
        <label>
          Conteúdo
          <select
            name="topic"
            value={topic}
            onChange={(e) => {
              selectTopic(e.target.value);
              selectCheckpoint("");
            }}
            required
          >
            {data.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Data da revisão
          <input
            required
            name="date"
            type="date"
            max={dateKey()}
            defaultValue={dateKey()}
          />
        </label>
        <label>
          Flashcards revisados
          <input required name="count" type="number" min={0} />
        </label>
        <label>
          Retenção
          <select name="outcome">
            <option value="practice">Prática sem verificação</option>
            <option value="retained">Retenção confirmada na revisão</option>
            <option value="revalidate">
              Dificuldade identificada · revalidar domínio
            </option>
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <label>
          Resultado
          <textarea name="notes" required />
        </label>
        <label>
          Próxima revisão
          <input name="due" type="date" />
        </label>
        <button className="button-primary" disabled={!data.topics.length}>Salvar revisão</button>
      </form>
      </Modal>}
      <section className="surface-panel reviews-section review-records-panel" aria-labelledby="review-history-title">
        <header className="reviews-heading review-records-heading"><div><span className="section-eyebrow">REGISTROS DA JORNADA</span><h2 id="review-history-title"><History size={23} aria-hidden="true" /> Histórico de revisões</h2><p>Consulte o resultado de cada revisão por matéria, pilar, data ou situação.</p></div><button type="button" className="button-secondary" aria-expanded={showHistory} aria-controls="review-history-content" onClick={() => setShowHistory(!showHistory)}>{showHistory ? "Recolher" : "Abrir histórico"}</button></header>
        {showHistory && <div className="review-records-content" id="review-history-content">
          <ReviewFilterBar kind="history" value={historyFilter} onChange={(value) => { setHistoryFilter(value); setHistoryLimit(12); }} topics={data.topics} pillarsData={data.pillarsData} />
          <p className="review-filter-count">{filteredHistory.length} de {history.length} registros</p>
          <div className="review-records-list">
            {filteredHistory.length ? filteredHistory.slice(0, historyLimit).map((entry) => {
              const source = data.topics.find((item) => item.id === entry.topicId);
              const pillarTitle = pillarTitleOf(source?.subjectName, source?.level);
              return <article className="review-record-card" key={entry.id}>
                <div className="review-record-main">
                  <strong className="review-record-title">{entry.topicName || nameOf(entry.topicId)}</strong>
                  <div className="review-record-meta">{source?.subjectName && <span className="review-record-subject">{source.subjectName}</span>}{source?.level && <span>Pilar {String(source.level).padStart(2, "0")}</span>}<time dateTime={entry.date}>{displayDate(entry.date)}</time></div>
                  {pillarTitle && <p className="review-record-context">{pillarTitle}</p>}
                  {entry.notes && <p className="review-record-notes">{entry.notes}</p>}
                  {entry.due && <p className="review-record-next">Próxima revisão: <time dateTime={entry.due}>{displayDate(entry.due)}</time></p>}
                </div>
                <div className="review-record-side"><span className="review-record-outcome" data-outcome={entry.outcome ?? "unknown"}>{entry.outcome ? reviewOutcomeLabels[entry.outcome] : "Sem resultado informado"}</span><span className="review-record-count"><strong>{entry.count}</strong> flashcards revisados</span></div>
              </article>;
            }) : <EmptyState title={history.length ? "Nenhum registro encontrado" : "Nenhuma revisão registrada"}>{history.length ? "Ajuste os filtros para ver outros resultados." : "Suas revisões aparecerão aqui depois do primeiro registro."}</EmptyState>}
          </div>
          {filteredHistory.length > historyLimit && <button type="button" className="button-secondary review-show-more" onClick={() => setHistoryLimit((count) => count + 12)}>Mostrar mais registros</button>}
        </div>}
      </section>
    </div>
  );
}
