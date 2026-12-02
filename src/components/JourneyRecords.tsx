import { reviewQueue } from "../utils/retention";
import { AssessmentForm } from "./AssessmentForm";
import { useState } from "react";
import { Modal } from "./ui/WorkspaceUI";
import { ReviewDashboard } from "./ReviewDashboard";
import "./reviews.css";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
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
  return (
    <section className="v1-panel">
      <span className="section-eyebrow">EVERESTY · MEDICINA</span>
      <h1>Metas e avaliações</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          update((c) => ({
            ...c,
            targetScore: Number(f.get("score")),
            targetUnit: String(f.get("unit")).trim(),
          }));
        }}
      >
        <h2>Meta da jornada</h2>
        <label>
          Meta
          <input
            name="score"
            required
            type="number"
            min=".01"
            step="any"
            defaultValue={data.targetScore}
          />
        </label>
        <label>
          Unidade
          <input
            name="unit"
            required
            defaultValue={data.targetUnit}
            placeholder="Pontos ENEM"
          />
        </label>
        <button>Salvar meta</button>
      </form>
      <AssessmentForm data={data} update={update} />
      {data.mockTests.map((x) => (
        <p key={x.id}>
          {x.date} · {x.title}
        </p>
      ))}
    </section>
  );
}
export function Reviews({ data, update }: { data: StudyData; update: Update }) {
  const [topic, selectTopic] = useState(data.topics[0]?.id ?? ""),
    [checkpoint, selectCheckpoint] = useState(""),
    [error, setError] = useState(""),
    [editing, setEditing] = useState(false),
    [notice, setNotice] = useState("");
  const today = dateKey(),
    queue = reviewQueue(data),
    history = [...(data.reviewLog ?? [])].sort((a, b) =>
      b.date.localeCompare(a.date) || (b.recordedAt ?? 0) - (a.recordedAt ?? 0)),
    nameOf = (id: string) =>
      data.topics.find((t) => t.id === id)?.name ?? "Conteúdo arquivado";
  function startReview(topicId = data.topics[0]?.id ?? "", checkpointId = "") {
    selectTopic(topicId);
    selectCheckpoint(checkpointId);
    setError("");
    setNotice("");
    setEditing(true);
  }
  return (
    <div className="screen-stack reviews-tab">
      <ReviewDashboard today={today} queue={queue} history={history} />
      <section className="surface-panel reviews-section">
        <header className="reviews-heading">
          <h2>Fila de revisões <small>({queue.length})</small></h2>
          <button className="button-primary" disabled={!data.topics.length} onClick={() => startReview()}>Registrar revisão</button>
        </header>
      {notice && <p role="status">{notice}</p>}
      {!queue.length && <p>Nenhuma revisão agendada.</p>}
      {!data.topics.length && <p>Adicione um conteúdo à jornada para registrar a primeira revisão.</p>}
      <ul className="reviews-list">
      {queue.map((r) => (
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
