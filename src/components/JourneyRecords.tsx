import { reviewQueue } from "../utils/retention";
import { AssessmentForm } from "./AssessmentForm";
import { MockAnalytics } from "./MockAnalytics";
import { AnimatedValue } from "./ui/AnimatedValue";
import { useState, type CSSProperties } from "react";
import { History, ListFilter, Plus } from "lucide-react";
import { Modal, PageHeader } from "./ui/WorkspaceUI";
import { ReviewDashboard } from "./ReviewDashboard";
import "./reviews.css";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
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
      <header className="assessment-overview"><span className="section-eyebrow">SEU PERCURSO</span><h2>Desempenho e evolução</h2><p>Registre as provas e acompanhe seus resultados em relação às metas.</p></header>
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
      <section className="assessment-register-entry surface-panel">
        <div><span className="section-eyebrow">NOVA PROVA</span><h3>Registre seu próximo simulado</h3><p>Questões por área, notas e redação do primeiro dia no mesmo registro.</p></div>
        <button type="button" className="button-primary" aria-expanded={showRegistration} onClick={() => setShowRegistration(!showRegistration)}>{showRegistration ? "Fechar registro" : "Registrar simulado"}</button>
      </section>
      {showRegistration && <AssessmentForm data={data} update={update} onSaved={() => setShowRegistration(false)} />}
      {data.mockTests.some((entry) => !registeredIds.has(entry.id)) && <section className="assessment-history assessment-legacy"><h2>Registros anteriores</h2>
        {data.mockTests.filter((entry) => !registeredIds.has(entry.id)).map((x) => <div className="assessment-record" key={x.id}><strong>{x.title}</strong><span>{displayDate(x.date)}</span></div>)}
      </section>}
    </div>
  );
}
type ReviewFilter = { query: string; subject: string; pillar: string };
const emptyReviewFilter = (): ReviewFilter => ({ query: "", subject: "", pillar: "" });

function ReviewFilterBar({ value, onChange, topics, pillarsData }: { value: ReviewFilter; onChange: (value: ReviewFilter) => void; topics: StudyData["topics"]; pillarsData: StudyData["pillarsData"] }) {
  const subjects = [...new Set(topics.map((item) => item.subjectName).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const pillars = [...new Set(topics.filter((item) => !value.subject || item.subjectName === value.subject).map((item) => item.level))].sort((a, b) => a - b);
  return <div className="review-filter-bar" aria-label="Filtrar revisões">
    <label>Matéria<select value={value.subject} onChange={(event) => onChange({ ...value, subject: event.target.value, pillar: "" })}><option value="">Todas as matérias</option>{subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
    <label>Pilar<select value={value.pillar} onChange={(event) => onChange({ ...value, pillar: event.target.value })}><option value="">Todos os pilares</option>{pillars.map((level) => <option key={level} value={level}>{String(level).padStart(2, "0")} · {value.subject ? (pillarsData.find((item) => item.name === value.subject)?.levels.find((item) => item.level === level)?.title ?? `Pilar ${level}`) : `Pilar ${level}`}</option>)}</select></label>
    <label>Conteúdo<input type="search" value={value.query} onChange={(event) => onChange({ ...value, query: event.target.value })} placeholder="Buscar conteúdo" /></label>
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
  const today = dateKey(),
    queue = reviewQueue(data),
    history = [...(data.reviewLog ?? [])].sort((a, b) =>
      b.date.localeCompare(a.date) || (b.recordedAt ?? 0) - (a.recordedAt ?? 0)),
    nameOf = (id: string) =>
      data.topics.find((t) => t.id === id)?.name ?? "Conteúdo arquivado";
  const matchesFilter = (topicId: string, name: string, filter: ReviewFilter) => {
    const item = data.topics.find((entry) => entry.id === topicId);
    return (!filter.subject || item?.subjectName === filter.subject)
      && (!filter.pillar || item?.level === Number(filter.pillar))
      && (!filter.query || `${name} ${item?.subjectName ?? ""}`.toLocaleLowerCase("pt-BR").includes(filter.query.trim().toLocaleLowerCase("pt-BR")));
  };
  const filteredQueue = queue.filter((item) => matchesFilter(item.topicId, item.name || nameOf(item.topicId), queueFilter));
  const filteredHistory = history.filter((entry) => matchesFilter(entry.topicId, entry.topicName || nameOf(entry.topicId), historyFilter));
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
      <section className="surface-panel reviews-section">
        <header className="reviews-heading">
          <h2><ListFilter size={22} aria-hidden="true" /> Fila de revisões <small>{queue.length}</small></h2>
        </header>
      <ReviewFilterBar value={queueFilter} onChange={(value) => { setQueueFilter(value); setQueueLimit(12); }} topics={data.topics} pillarsData={data.pillarsData} />
      <p className="review-filter-count">{filteredQueue.length} de {queue.length} revisões na fila</p>
      {notice && <p role="status">{notice}</p>}
      {!queue.length && <p>Nenhuma revisão agendada.</p>}
      {!data.topics.length && <p>Adicione um conteúdo à jornada para registrar a primeira revisão.</p>}
      <ul className="reviews-list">
      {filteredQueue.slice(0, queueLimit).map((r) => {
        const source = data.topics.find((item) => item.id === r.topicId);
        const pillarTitle = data.pillarsData.find((item) => item.name === source?.subjectName)?.levels.find((level) => level.level === source?.level)?.title;
        return (
        <li key={r.id}>
          <div><strong>{r.name || nameOf(r.topicId)}</strong>
          {source && <small className="review-item-context">{source.subjectName} · {pillarTitle ?? `Pilar ${source.level}`}</small>}
          <time dateTime={r.due}>{displayDate(r.due)}</time></div>
          <span className="review-status" data-priority={r.due <= today}>
            {r.due < today ? "Atrasada" : r.due === today ? "Hoje" : "Agendada"}
          </span>
          {r.due <= today &&
            data.topics.some((t) => t.id === r.topicId) && (
              <button
                type="button"
                className="button-secondary"
                aria-label={`Registrar revisão de ${r.name || nameOf(r.topicId)}`}
                onClick={() => startReview(r.topicId, r.id)}
              >
                Registrar
              </button>
            )}
        </li>
      );})}
      </ul>
      {filteredQueue.length > queueLimit && <button type="button" className="button-secondary review-show-more" onClick={() => setQueueLimit((count) => count + 12)}>Ver mais revisões</button>}
      {queue.length > 0 && !filteredQueue.length && <p>Nenhuma revisão corresponde aos filtros.</p>}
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
      <section className="surface-panel reviews-section">
        <header className="reviews-heading"><h2><History size={22} aria-hidden="true" /> Histórico de revisões <small>{history.length}</small></h2></header>
        <ReviewFilterBar value={historyFilter} onChange={(value) => { setHistoryFilter(value); setHistoryLimit(12); }} topics={data.topics} pillarsData={data.pillarsData} />
        <p className="review-filter-count">{filteredHistory.length} de {history.length} registros</p>
        {!history.length && <p>Suas revisões aparecerão aqui depois do primeiro registro.</p>}
        <ul className="reviews-list">
          {filteredHistory.slice(0, historyLimit).map((entry) => {
            const source = data.topics.find((item) => item.id === entry.topicId);
            const pillarTitle = data.pillarsData.find((item) => item.name === source?.subjectName)?.levels.find((level) => level.level === source?.level)?.title;
            return (
            <li key={entry.id}>
              <details>
                <summary>{entry.topicName || nameOf(entry.topicId)} · {displayDate(entry.date)}</summary>
                {source && <p className="review-item-context">{source.subjectName} · {pillarTitle ?? `Pilar ${source.level}`}</p>}
                <p>{entry.count} flashcards revisados{entry.outcome === "retained" && " · Retenção confirmada"}{entry.outcome === "revalidate" && " · Revalidar domínio"}{entry.outcome === "practice" && " · Prática sem verificação"}</p>
                <p>{entry.notes}</p>
                {entry.due && <p>Próxima revisão em {displayDate(entry.due)}</p>}
              </details>
            </li>
          );})}
        </ul>
        {filteredHistory.length > historyLimit && <button type="button" className="button-secondary review-show-more" onClick={() => setHistoryLimit((count) => count + 12)}>Ver mais registros</button>}
        {history.length > 0 && !filteredHistory.length && <p>Nenhum registro corresponde aos filtros.</p>}
      </section>
    </div>
  );
}
