import React, { useState } from "react";
import { Plus, Trash2, Check, RotateCcw } from "lucide-react";
import type {
  StudyTopic,
  ErrorEntry,
  ErrorCategory,
  StudyArea,
} from "../types";
import { PageHeader, Metric, EmptyState, Modal } from "./ui/WorkspaceUI";
import { dateKey, displayDate } from "../utils/dates";
import { pacOutcomeLabels, pacReasons } from "../utils/pacQuestions";
const categories: ErrorCategory[] = [
  "Não sabia o conteúdo",
  "Sabia, mas não consegui aplicar",
  "Interpretei a questão incorretamente",
  "Errei por falta de atenção",
  "Não consegui resolver dentro do tempo",
  "A classificar",
];
const areas: StudyArea[] = [
  "Geral",
  "Ciências da Natureza",
  "Matemática",
  "Ciências Humanas",
  "Linguagens",
  "Inglês",
  "Redação",
  "Macetes & Estratégia",
];
export function ErrorBankView({
  errors,
  topics,
  onAddError,
  onToggleResolveError,
  onDeleteError,
}: {
  errors: ErrorEntry[];
  topics: StudyTopic[];
  onAddError: (entry: ErrorEntry) => void;
  onToggleResolveError: (id: string) => void;
  onDeleteError: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState<ErrorEntry | null>(null);
  const [flashOnly, setFlashOnly] = useState(false),
    [selected, setSelected] = useState<string[]>([]),
    [copied, setCopied] = useState("");
  const filtered = errors.filter(
    (e) =>
      (!flashOnly || e.flashcard) &&
      (category === "Todas" || e.category === category) &&
      (status === "all" ||
        (status === "resolved" ? e.resolved : !e.resolved)) &&
      `${e.topicName} ${e.questionContext} ${e.source ?? ""} ${e.pacQuestion?.reason ?? ""} ${e.causeAnalysis}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="screen-stack">
      <PageHeader
        title="Banco"
        accent="de erros"
        description="Registre o que levou ao erro e escolha o que revisar."
        action={
          <button
            className="button-primary"
            onClick={() =>
              setForm({
                id: crypto.randomUUID(),
                topicName: "",
                area: "Geral",
                category: categories[0],
                questionContext: "",
                causeAnalysis: "",
                correctionAction: "",
                date: dateKey(),
                resolved: false,
              })
            }
          >
            <Plus size={16} />
            Registrar erro
          </button>
        }
      />
      <section className="metrics-grid three">
        <Metric label="Erros registrados" value={errors.filter((entry) => !entry.pacQuestion || entry.pacQuestion.outcome === "wrong").length} />
        <Metric
          label="Para revisar"
          value={errors.filter((e) => !e.resolved).length}
        />
        <Metric
          label="Já resolvidos"
          value={errors.filter((e) => e.resolved).length}
        />
      </section>
      <section className="filter-grid surface-panel workbench-light">
        <label>
          Buscar
          <input
            type="search"
            placeholder="Conteúdo ou motivo do erro"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Categoria
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>Todas</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Situação
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Todos os erros</option>
            <option value="pending">Para revisar</option>
            <option value="resolved">Resolvidos</option>
          </select>
        </label>
      </section>
      <section className="v1-panel">
        <label>
          <input
            type="checkbox"
            checked={flashOnly}
            onChange={(e) => setFlashOnly(e.target.checked)}
          />{" "}
          Apenas erros para flashcards
        </label>
        <button
          disabled={!selected.length}
          onClick={() =>
            navigator.clipboard
              .writeText(
                filtered
                  .filter((e) => selected.includes(e.id))
                  .map((e) =>
                    [
                      e.date,
                      e.topicName,
                      e.pacQuestion ? [pacOutcomeLabels[e.pacQuestion.outcome], e.pacQuestion.reason].filter(Boolean).join(" · ") : e.category,
                      e.questionContext,
                      e.causeAnalysis,
                      e.correctionAction,
                    ].join("\n"),
                  )
                  .join("\n\n"),
              )
              .then(
                () => setCopied("Erros copiados."),
                () => setCopied("Falha ao copiar."),
              )
          }
        >
          Copiar selecionados
        </button>
        <p role="status">{copied}</p>
      </section>
      <div className="error-grid">
        {filtered.map((entry) => (
          <article className="surface-panel error-card" key={entry.id}>
            <label>
              <input
                type="checkbox"
                checked={selected.includes(entry.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, entry.id]
                      : selected.filter((id) => id !== entry.id),
                  )
                }
              />{" "}
              Selecionar
            </label>
            <button className="button-secondary" onClick={() => setForm(entry)}>
              {entry.pacQuestion ? "Editar registro" : "Editar erro"}
            </button>
            <header>
              <span
                className={
                  entry.resolved ? "status-badge resolved" : "status-badge"
                }
              >
                {entry.resolved ? "Resolvido" : "Para revisar"}
              </span>
              <small>{displayDate(entry.date)}</small>
              <button
                className="icon-button danger"
                aria-label={`Excluir erro ${entry.topicName}`}
                onClick={() => {
                  if (confirm("Excluir este registro de erro?"))
                    onDeleteError(entry.id);
                }}
              >
                <Trash2 size={16} />
              </button>
            </header>
            <h2>{entry.topicName}</h2>
            <p className="error-meta">
              {entry.area} · {entry.pacQuestion ? entry.source || "PAC" : entry.category}
            </p>
            {entry.questionContext && (
              <div>
                <h3>Contexto</h3>
                <p>{entry.questionContext}</p>
              </div>
            )}
            <div>
              {entry.pacQuestion ? (
                <>
                  <h3>Motivo e observação</h3>
                  <p>{entry.pacQuestion.reason ?? "Motivo não informado"}</p>
                  {entry.causeAnalysis && <p>{entry.causeAnalysis}</p>}
                </>
              ) : (
                <><h3>O que causou o erro</h3><p>{entry.causeAnalysis}</p></>
              )}
            </div>
            <div>
              <h3>O que fazer na próxima vez</h3>
              <p>
                {entry.correctionAction ||
                  "Defina uma ação para revisar esta questão."}
              </p>
            </div>
            <button
              className={entry.resolved ? "button-secondary" : "button-primary"}
              onClick={() => onToggleResolveError(entry.id)}
            >
              {entry.resolved ? (
                <>
                  <RotateCcw size={16} />
                  Reabrir revisão
                </>
              ) : (
                <>
                  <Check size={16} />
                  Marcar como resolvido
                </>
              )}
            </button>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <EmptyState
          title={
            errors.length
              ? "Nenhum erro com esses filtros"
              : "Seu banco de erros está vazio"
          }
        >
          {errors.length
            ? "Tente outro termo ou altere os filtros."
            : "Quando uma questão gerar dúvida, registre aqui para revisar depois."}
        </EmptyState>
      )}
      {form && (
        <Modal title={form.pacQuestion ? `Editar questão ${form.pacQuestion.number} do PAC` : "Registrar erro"} onClose={() => setForm(null)}>
          <form
            className="app-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                !form.topicName.trim() ||
                (!form.pacQuestion && (!form.causeAnalysis.trim() || !form.correctionAction.trim()))
              )
                return;
              onAddError({ ...form, topicName: form.topicName.trim() });
              setForm(null);
            }}
          >
            {form.pacQuestion ? (
              <>
                <p>{form.topicName} · {form.source || "PAC"} · {pacOutcomeLabels[form.pacQuestion.outcome]}</p>
                <label>
                  Motivo (opcional)
                  <select value={form.pacQuestion.reason ?? ""} onChange={(event) => {
                    if (!form.pacQuestion) return;
                    setForm({ ...form, pacQuestion: { ...form.pacQuestion, reason: event.target.value || undefined } });
                  }}>
                    <option value="">Selecione um motivo</option>
                    {pacReasons[form.pacQuestion.outcome].map((reason) => <option key={reason}>{reason}</option>)}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>
                  Conteúdo ou questão
                  <input
                    required
                    list="error-topic-suggestions"
                    placeholder="Ex.: Estequiometria"
                    value={form.topicName}
                    onChange={(e) =>
                      setForm({ ...form, topicName: e.target.value })
                    }
                  />
                  <datalist id="error-topic-suggestions">
                    {topics.map((t) => (
                      <option key={t.id} value={t.name} />
                    ))}
                  </datalist>
                </label>
                <div className="form-grid">
                  <label>
                    Área
                    <select
                      value={form.area}
                      onChange={(e) =>
                        setForm({ ...form, area: e.target.value as StudyArea })
                      }
                    >
                      {areas.map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Tipo de erro
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          category: e.target.value as ErrorCategory,
                        })
                      }
                    >
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Fonte
                  <input
                    value={form.source ?? ""}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                  />
                </label>
                <label>
                  Resposta fornecida
                  <input
                    value={form.given ?? ""}
                    onChange={(e) => setForm({ ...form, given: e.target.value })}
                  />
                </label>
                <label>
                  Resposta correta
                  <input
                    value={form.expected ?? ""}
                    onChange={(e) => setForm({ ...form, expected: e.target.value })}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={!!form.flashcard}
                    onChange={(e) =>
                      setForm({ ...form, flashcard: e.target.checked })
                    }
                  />{" "}
                  Encaminhar para flashcard
                </label>
                <label>
                  Contexto (opcional)
                  <textarea
                    rows={2}
                    placeholder="Qual era a questão?"
                    value={form.questionContext}
                    onChange={(e) =>
                      setForm({ ...form, questionContext: e.target.value })
                    }
                  />
                </label>
              </>
            )}
            <label>
              {form.pacQuestion ? "Observação para revisão" : "O que causou o erro?"}
              <textarea
                required={!form.pacQuestion}
                maxLength={form.pacQuestion ? 1000 : undefined}
                rows={3}
                value={form.causeAnalysis}
                onChange={(e) =>
                  setForm({ ...form, causeAnalysis: e.target.value })
                }
              />
            </label>
            <label>
              {form.pacQuestion ? "O que você vai revisar? (opcional)" : "O que você vai revisar?"}
              <textarea
                required={!form.pacQuestion}
                rows={3}
                value={form.correctionAction}
                onChange={(e) =>
                  setForm({ ...form, correctionAction: e.target.value })
                }
              />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>
              <button className="button-primary" type="submit">
                {form.pacQuestion ? "Salvar registro" : "Salvar erro"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
