import { reviewQueue } from "../utils/retention";
import { AssessmentForm } from "./AssessmentForm";
import { useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { fromOrdinal, ordinal } from "../utils/journey";
import { dateKey } from "../utils/dates";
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
    <details open={!value}>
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
      <p role="status">{message}</p>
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
    [error, setError] = useState("");
  const queue = reviewQueue(data),
    nameOf = (id: string) =>
      data.topics.find((t) => t.id === id)?.name ?? "Conteúdo arquivado";
  return (
    <section className="v1-panel">
      <span className="section-eyebrow">EVERESTY · MEDICINA</span>
      <h1>Plano de retenção</h1>
      <h2>Verificações de retenção</h2>
      {!queue.length && <p>Nenhuma revisão prevista.</p>}
      {queue.map((r) => (
        <p key={r.id}>
          {r.name || nameOf(r.topicId)} · {r.due} ·{" "}
          {r.due < dateKey() ? "Atrasada" : "Prevista"}{" "}
          {r.due <= dateKey() &&
            data.topics.some((t) => t.id === r.topicId) && (
              <button
                type="button"
                aria-pressed={checkpoint === r.id}
                onClick={() => {
                  selectTopic(r.topicId);
                  selectCheckpoint(r.id);
                }}
              >
                {checkpoint === r.id ? "Selecionada" : "Registrar esta revisão"}
              </button>
            )}
        </p>
      ))}
      <ExternalFolder
        label="ferramenta de revisão"
        value={data.reviewUrl}
        save={(reviewUrl) => update((c) => ({ ...c, reviewUrl }))}
      />
      <form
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
          e.currentTarget.reset();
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
        <p role="alert">{error}</p>
        <label>
          Resultado
          <textarea name="notes" required />
        </label>
        <label>
          Próxima revisão
          <input name="due" type="date" />
        </label>
        <button disabled={!data.topics.length}>Registrar revisão</button>
      </form>
      {data.reviewLog?.map((x) => (
        <p key={x.id}>
          {x.date} · {data.topics.find((t) => t.id === x.topicId)?.name} ·{" "}
          {x.notes}
          {x.due ? " · Revisar em " + x.due : ""}
        </p>
      ))}
    </section>
  );
}
