import { reviewQueue } from "../utils/retention";
import { AssessmentForm } from "./AssessmentForm";
import { MockAnalytics } from "./MockAnalytics";
import { AnimatedValue } from "./ui/AnimatedValue";
import { useState, type CSSProperties } from "react";
import { Modal, PageHeader } from "./ui/WorkspaceUI";
import { ReviewDashboard } from "./ReviewDashboard";
import "./reviews.css";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { plannedEssayCount } from "../utils/essays";
function ExternalFolder({
  value,
  label,
  save,
}: {
  value?: string;
  label: string;
  save: (s: string) => void;
}) {
  const [address, setAddress] = useState(value ?? ""),
    [message, setMessage] = useState("");
  return (
    <details>
      <summary>{label}</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const url = new URL(address);
            if (url.protocol !== "https:") throw Error();
            save(url.href);
            setMessage("");
          } catch {
            setMessage("Informe um endereço HTTPS válido.");
          }
        }}
      >
        <label>
          Endereço
          <input
            type="url"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
        <button>Salvar endereço</button>
      </form>
      {value?.startsWith("https://") && (
        <>
          <a href={value} target="_blank" rel="noreferrer">
            Acessar {label}
          </a>{" "}
          <button
            onClick={() =>
              navigator.clipboard.writeText(value).then(
                () => setMessage("Link copiado."),
                () => setMessage(value),
              )
            }
          >
            Copiar link
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </details>
  );
}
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
export function Reviews({ data, update, objective }: { data: StudyData; update: Update; objective: string }) {
  const [topic, selectTopic] = useState(data.topics[0]?.id ?? ""),
    [checkpoint, selectCheckpoint] = useState(""),
    [error, setError] = useState(""),
    [editing, setEditing] = useState(false),
    [notice, setNotice] = useState("");
  const [reviewSearch, setReviewSearch] = useState("");
  const today = dateKey(),
    queue = reviewQueue(data),
    history = [...(data.reviewLog ?? [])].sort((a, b) =>
      b.date.localeCompare(a.date) || (b.recordedAt ?? 0) - (a.recordedAt ?? 0)),
    nameOf = (id: string) =>
      data.topics.find((t) => t.id === id)?.name ?? "Conteúdo arquivado";
  const filteredQueue = queue.filter((item) => {
    const subject = data.topics.find((entry) => entry.id === item.topicId)?.subjectName ?? "";
    return `${item.name || nameOf(item.topicId)} ${subject}`.toLocaleLowerCase("pt-BR").includes(reviewSearch.trim().toLocaleLowerCase("pt-BR"));
  });
  function startReview(topicId = data.topics[0]?.id ?? "", checkpointId = "") {
    selectTopic(topicId);
    selectCheckpoint(checkpointId);
    setError("");
    setNotice("");
    setEditing(true);
  }
  return (
    <div className="screen-stack reviews-tab">
      <PageHeader eyebrow={`EVERESTY · ${objective}`} title="Revisões" accent="do conteúdo" description="Confira o que precisa ser retomado e registre cada revisão concluída." action={<button className="button-primary" disabled={!data.topics.length} onClick={() => startReview()}>Registrar revisão</button>} />
      <ReviewDashboard today={today} queue={queue} history={history} />
      <section className="surface-panel reviews-section">
        <header className="reviews-heading">
          <h2>Fila de revisões <small>{queue.length}</small></h2>
        </header>
      <label className="reviews-search">Buscar matéria ou conteúdo<input type="search" value={reviewSearch} onChange={(event) => setReviewSearch(event.target.value)} placeholder="Ex.: Biologia, Método Científico" /></label>
      {notice && <p role="status">{notice}</p>}
      {!queue.length && <p>Nenhuma revisão agendada.</p>}
      {!data.topics.length && <p>Adicione um conteúdo à jornada para registrar a primeira revisão.</p>}
      <ul className="reviews-list">
      {filteredQueue.map((r) => (
        <li key={r.id}>
          <div><strong>{r.name || nameOf(r.topicId)}</strong>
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
      ))}
      </ul>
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
        <h2>Histórico de revisões</h2>
        {!history.length && <p>Suas revisões aparecerão aqui depois do primeiro registro.</p>}
        <ul className="reviews-list">
          {history.map((entry) => (
            <li key={entry.id}>
              <details>
                <summary>{entry.topicName || nameOf(entry.topicId)} · {displayDate(entry.date)}</summary>
                <p>{entry.count} flashcards revisados{entry.outcome === "retained" && " · Retenção confirmada"}{entry.outcome === "revalidate" && " · Revalidar domínio"}{entry.outcome === "practice" && " · Prática sem verificação"}</p>
                <p>{entry.notes}</p>
                {entry.due && <p>Próxima revisão em {displayDate(entry.due)}</p>}
              </details>
            </li>
          ))}
        </ul>
      </section>
      <section className="v1-panel reviews-tool">
        <ExternalFolder label="Ferramenta de revisão" value={data.reviewUrl} save={(reviewUrl) => update((c) => ({ ...c, reviewUrl }))} />
      </section>
    </div>
  );
}
