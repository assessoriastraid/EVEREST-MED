import { reviewQueue } from "../utils/retention";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { AssessmentForm } from "./AssessmentForm";
import { useState } from "react";
import type { StudyData, EssayRecord } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { fromOrdinal, ordinal } from "../utils/journey";
import { dateKey } from "../utils/dates";
import { parseCurriculum, template } from "../utils/importCurriculum";
export function ImportCurriculum({
  data,
  update,
}: {
  data: StudyData;
  update: Update;
}) {
  const [raw, setRaw] = useState(""),
    [feedback, setFeedback] = useState("");
  const { subjects, errors } = parseCurriculum(raw, data.pillarsData);
  return (
    <details className="v1-panel">
      <summary>Importar estrutura de aprendizagem</summary>
      <label>
        Cole a matéria, os pilares e os subpilares
        <textarea
          rows={7}
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setFeedback("");
          }}
          placeholder={template}
        />
      </label>
      <button
        onClick={() =>
          navigator.clipboard.writeText(template).then(
            () => setFeedback("Modelo copiado."),
            () => setFeedback(template),
          )
        }
      >
        Copiar modelo
      </button>
      {errors.map((e) => (
        <p key={e}>{e}</p>
      ))}
      {subjects.map((s) => (
        <section key={s.id}>
          <h3>{s.name}</h3>
          {s.levels.map((p) => (
            <p key={p.level}>
              {p.title} · {p.sublevels.join(", ")}
            </p>
          ))}
        </section>
      ))}
      <button
        disabled={!subjects.length || !!errors.length}
        onClick={() => {
          update((c) => {
            const result = parseCurriculum(raw, c.pillarsData);
            if (result.errors.length) return c;
            const added = result.subjects.map((s) => ({
              ...s,
              id: crypto.randomUUID(),
            }));
            return {
              ...c,
              pillarsData: [...c.pillarsData, ...added],
              topics: [
                ...c.topics,
                ...added.flatMap((s) =>
                  s.levels.flatMap((p) =>
                    p.sublevels.map((name) => ({
                      id: crypto.randomUUID(),
                      subjectName: s.name,
                      name,
                      area: s.area,
                      level: p.level,
                      incidence: "Média" as const,
                      status: "Pendente" as const,
                    })),
                  ),
                ),
              ],
            };
          });
          setRaw("");
          setFeedback("Estrutura adicionada.");
        }}
      >
        Confirmar importação
      </button>
      <p role="status">{feedback}</p>
    </details>
  );
}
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
export function Essays({ data, update }: { data: StudyData; update: Update }) {
  const blank = (): EssayRecord => ({
    id: crypto.randomUUID(),
    date: dateKey(),
    theme: "",
    scores: null,
    feedback: Array(5).fill(""),
    notes: "",
  });
  const [r, set] = useState(blank),
    [filter, setFilter] = useState(""),
    [message, setMessage] = useState("");
  const [selection, select] = useState<string[]>([]),
    [competence, setCompetence] = useState(-1),
    [from, setFrom] = useState(""),
    [until, setUntil] = useState(""),
    [min, setMin] = useState(""),
    [category, setCategory] = useState("");
  const total = (x: EssayRecord) => x.scores?.reduce((sum, n) => sum + n, 0);
  const historical = (data.essays ?? []).map((row) => {
    if (Array.isArray(row.feedback)) return row;
    const old = row as unknown as import("../types").EssayDraft;
    const values = [
      old.feedbackC1,
      old.feedbackC2,
      old.feedbackC3,
      old.feedbackC4,
      old.feedbackC5,
    ];
    return {
      ...row,
      theme: old.theme || old.title || "Redação",
      scores: values.every((v) => typeof v === "number")
        ? (values as number[])
        : null,
      feedback: Array(5).fill(""),
      notes: old.feedbackDetails ?? "",
    };
  });
  const list = historical.filter(
    (x) =>
      x.theme.toLowerCase().includes(filter.toLowerCase()) &&
      (!from || x.date >= from) &&
      (!until || x.date <= until) &&
      (!min || (total(x) ?? -1) >= Number(min)) &&
      (!category || x.categories?.includes(category)),
  );
  const graded = list
    .filter((x) => x.scores)
    .sort((a, b) => a.date.localeCompare(b.date));
  const series = graded.map((x) => ({
    date: x.date,
    nota: competence < 0 ? total(x) : x.scores![competence],
  }));
  const frequencies = new Map<string, number>();
  for (const x of list)
    for (const tag of x.categories ?? [])
      frequencies.set(tag, (frequencies.get(tag) ?? 0) + 1);
  return (
    <section className="v1-panel">
      <h1>Treino de redação</h1>
      <div className="journey-numbers">
        {[
          ["Realizadas", list.length],
          ["Corrigidas", graded.length],
          [
            "Média",
            graded.length
              ? Math.round(
                  graded.reduce((n, x) => n + total(x)!, 0) / graded.length,
                )
              : "—",
          ],
          [
            "Melhor nota",
            graded.length ? Math.max(...graded.map((x) => total(x)!)) : "—",
          ],
          ["Última nota", graded.length ? total(graded.at(-1)!) : "—"],
        ].map(([label, value]) => (
          <div key={label}>
            {label}
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <label>
        Evolução
        <select
          value={competence}
          onChange={(e) => setCompetence(+e.target.value)}
        >
          <option value="-1">Nota total</option>
          {[0, 1, 2, 3, 4].map((i) => (
            <option key={i} value={i}>
              Competência {i + 1}
            </option>
          ))}
        </select>
      </label>
      {series.length > 0 && (
        <div style={{ height: 220 }}>
          <ResponsiveContainer>
            <LineChart data={series}>
              <XAxis dataKey="date" />
              <YAxis domain={[0, competence < 0 ? 1000 : 200]} />
              <Tooltip />
              <Line dataKey="nota" stroke="#e32f48" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {Array.from(frequencies.entries()).map(([tag, n]) => (
        <p key={tag}>
          {tag} · {n} ocorrências
        </p>
      ))}
      <ExternalFolder
        label="Drive"
        value={data.driveUrl}
        save={(driveUrl) => update((c) => ({ ...c, driveUrl }))}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update((c) => ({
            ...c,
            essays: [
              {
                ...r,
                categories: [
                  ...new Set(
                    (r.categories ?? []).map((v) => v.trim()).filter(Boolean),
                  ),
                ],
              },
              ...(c.essays ?? []).filter((x) => x.id !== r.id),
            ],
          }));
          set(blank());
        }}
      >
        <label>
          Tema
          <input
            required
            value={r.theme}
            onChange={(e) => set({ ...r, theme: e.target.value })}
          />
        </label>
        <label>
          Data
          <input
            type="date"
            max={dateKey()}
            required
            value={r.date}
            onChange={(e) => set({ ...r, date: e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={!!r.scores}
            onChange={(e) =>
              set({ ...r, scores: e.target.checked ? Array(5).fill(0) : null })
            }
          />{" "}
          Correção disponível
        </label>
        {r.scores?.map((v, i) => (
          <div key={i}>
            <label>
              C{i + 1} · nota
              <input
                type="number"
                min={0}
                max={200}
                required
                value={v}
                onChange={(e) =>
                  set({
                    ...r,
                    scores: r.scores!.map((n, j) =>
                      i === j ? +e.target.value : n,
                    ),
                  })
                }
              />
            </label>
            <label>
              Feedback C{i + 1}
              <input
                value={r.feedback[i]}
                onChange={(e) =>
                  set({
                    ...r,
                    feedback: r.feedback.map((s, j) =>
                      j === i ? e.target.value : s,
                    ),
                  })
                }
              />
            </label>
          </div>
        ))}
        <label>
          Pontos de melhoria e feedback geral
          <textarea
            value={r.notes}
            onChange={(e) => set({ ...r, notes: e.target.value })}
          />
        </label>
        <label>
          Categorias de erro (separadas por vírgula)
          <input
            value={(r.categories ?? []).join(",")}
            onChange={(e) =>
              set({ ...r, categories: e.target.value.split(",") })
            }
          />
        </label>
        <button>Salvar redação</button>
      </form>
      <label>
        Período inicial
        <input
          type="date"
          max={until}
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
      </label>
      <label>
        Período final
        <input
          type="date"
          min={from}
          value={until}
          onChange={(e) => setUntil(e.target.value)}
        />
      </label>
      <label>
        Nota mínima
        <input
          type="number"
          min="0"
          max="1000"
          value={min}
          onChange={(e) => setMin(e.target.value)}
        />
      </label>
      <label>
        Categoria de erro
        <input value={category} onChange={(e) => setCategory(e.target.value)} />
      </label>
      <label>
        Buscar tema
        <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      </label>
      {list.map((x) => (
        <p key={x.id}>
          <input
            aria-label={"Selecionar " + x.theme}
            type="checkbox"
            checked={selection.includes(x.id)}
            onChange={(e) =>
              select(
                e.target.checked
                  ? [...selection, x.id]
                  : selection.filter((id) => id !== x.id),
              )
            }
          />{" "}
          {x.theme} ·{" "}
          {x.scores?.reduce((a, b) => a + b, 0) ?? "Aguardando correção"}{" "}
          <button onClick={() => set(x)}>Editar</button>
        </p>
      ))}
      <button
        disabled={!list.length}
        onClick={() =>
          navigator.clipboard
            .writeText(
              list
                .filter((x) => !selection.length || selection.includes(x.id))
                .map((x) =>
                  [
                    x.theme,
                    x.date,
                    "Nota total: " +
                      (x.scores?.reduce((a, b) => a + b, 0) ??
                        "Aguardando correção"),
                    ...x.feedback.map(
                      (f, i) =>
                        "C" + (i + 1) + ": " + (x.scores?.[i] ?? "—") + " " + f,
                    ),
                    x.notes,
                  ].join("\n"),
                )
                .join("\n\n"),
            )
            .then(
              () => setMessage("Relatório copiado."),
              () => setMessage("Permita o acesso à área de transferência."),
            )
        }
      >
        Copiar relatório
      </button>
      <p role="status">{message}</p>
    </section>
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
