import { useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey } from "../utils/dates";
import { essayLabel, essayTotal, numberedEssays } from "../utils/essays";
export type Assessment = {
  id: string;
  name: string;
  date: string;
  score: number;
  unit: string;
  source: string;
  type?: string;
  origin?: string;
  minutes?: number;
  feedback?: string;
  essayId?: string;
  areas?: { name: string; total: number; correct: number; omitted: number }[];
};
const empty = () => ({ name: "", total: 0, correct: 0, omitted: 0 });
export function AssessmentForm({
  data,
  update,
}: {
  data: StudyData;
  update: Update;
}) {
  const fresh = (): Assessment => ({
    id: crypto.randomUUID(),
    date: dateKey(),
    score: 0,
    name: "",
    source: "",
    unit: data.targetUnit ?? "",
    type: "Simulado",
    origin: "Correção externa",
    areas: [],
  });
  const [r, set] = useState(fresh),
    [error, setError] = useState("");
  const patch = (p: Partial<Assessment>) => set({ ...r, ...p });
  const essays = data.essayModuleEnabled ? numberedEssays(data.essays) : [];
  const linked = essays.find((row) => row.id === r.essayId);
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (r.areas?.some((a) => a.correct + a.omitted > a.total)) {
            setError("Acertos e omissões excedem o total da área.");
            return;
          }
          update((c) => ({
            ...c,
            assessments: [
              r,
              ...(c.assessments ?? []).filter((x) => x.id !== r.id),
            ],
          }));
          set(fresh());
          setError("");
        }}
      >
        <h2>Registrar avaliação</h2>
        {(["name", "date", "source", "unit", "type"] as const).map((k, i) => (
          <label key={k}>
            {
              [
                "Nome",
                "Data",
                "Fonte e critério de correção",
                "Unidade da nota",
                "Tipo de avaliação",
              ][i]
            }
            <input
              required
              type={k === "date" ? "date" : "text"}
              max={k === "date" ? dateKey() : undefined}
              value={r[k] ?? ""}
              onChange={(e) => patch({ [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Nota do simulado
          <input
            type="number"
            step="any"
            required
            value={r.score}
            onChange={(e) => patch({ score: +e.target.value })}
          />
        </label>
        <label>
          Origem da nota
          <select
            value={r.origin ?? "Correção externa"}
            onChange={(e) => patch({ origin: e.target.value })}
          >
            {["Correção externa", "Oficial", "Estimativa"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Tempo utilizado em minutos
          <input
            type="number"
            min="0"
            value={r.minutes ?? ""}
            onChange={(e) => patch({ minutes: +e.target.value })}
          />
        </label>
        {!!essays.length && (
          <label>
            Redação vinculada
            <select
              value={r.essayId ?? ""}
              onChange={(e) => patch({ essayId: e.target.value })}
            >
              <option value="">Sem redação</option>
              {essays.filter((x) => !x.archived || x.id === r.essayId).map((x) => (
                <option value={x.id} key={x.id}>
                  {essayLabel(x)} · {x.theme}
                </option>
              ))}
            </select>
          </label>
        )}
        {linked && <p>{essayLabel(linked)} · {essayTotal(linked) ?? "Aguardando correção"}{linked.scores && ` · ${linked.scores.map((score, index) => `C${index + 1}: ${score}`).join(" / ")}`}</p>}
        {(r.areas ?? []).map((area, i) => (
          <fieldset key={i}>
            <legend>Área {i + 1}</legend>
            {(["name", "total", "correct", "omitted"] as const).map(
              (key, j) => (
                <label key={key}>
                  {["Matéria", "Total de questões", "Acertos", "Omissões"][j]}
                  <input
                    required
                    type={j ? "number" : "text"}
                    min={0}
                    value={area[key]}
                    onChange={(e) =>
                      patch({
                        areas: r.areas!.map((a, k) =>
                          k === i
                            ? {
                                ...a,
                                [key]: j ? +e.target.value : e.target.value,
                              }
                            : a,
                        ),
                      })
                    }
                  />
                </label>
              ),
            )}
            <p>{area.total - area.correct - area.omitted} erros</p>
            <button
              type="button"
              onClick={() =>
                patch({ areas: r.areas!.filter((_, k) => k !== i) })
              }
            >
              Remover área
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() => patch({ areas: [...(r.areas ?? []), empty()] })}
        >
          Adicionar matéria avaliada
        </button>
        <label>
          Feedback e observações
          <textarea
            value={r.feedback ?? ""}
            onChange={(e) => patch({ feedback: e.target.value })}
          />
        </label>
        <p role="alert">{error}</p>
        <button>Salvar avaliação</button>
      </form>
      {data.assessments?.map((x) => {
        const essay = essays.find((row) => row.id === x.essayId);
        return (
        <p key={x.id}>
          {x.date} · {x.name} · {x.score} {x.unit} · {x.origin ?? x.source}{" "}
          {essay && <span>{essayLabel(essay)} · {essayTotal(essay) ?? "Aguardando correção"}{" "}</span>}
          <button onClick={() => set(x)}>Editar</button>{" "}
          <button
            onClick={() => {
              if (confirm("Excluir avaliação e seus resultados?"))
                update((c) => ({
                  ...c,
                  assessments: c.assessments?.filter((a) => a.id !== x.id),
                }));
            }}
          >
            Excluir
          </button>
        </p>
        );
      })}
    </>
  );
}
