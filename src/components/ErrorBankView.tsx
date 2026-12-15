import { useState } from "react";
import { Plus, Trash2, Check, RotateCcw, Copy, Pencil, ListFilter, TriangleAlert, TrendingUp, Layers3 } from "lucide-react";
import type { SubjectInfo } from "../data/subjectPillarsData";
import "./error-bank-filters.css";
import type {
  StudyTopic,
  ErrorEntry,
  ErrorCategory,
  StudyArea,
} from "../types";
import { PageHeader, Metric, EmptyState, Modal } from "./ui/WorkspaceUI";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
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
  objective,
  areaOptions,
  initialFlashOnly = false,
  errors,
  topics,
  pillarsData,
  onAddError,
  onToggleResolveError,
  onDeleteError,
}: {
  objective: string;
  areaOptions?: string[];
  initialFlashOnly?: boolean;
  errors: ErrorEntry[];
  topics: StudyTopic[];
  pillarsData: SubjectInfo[];
  onAddError: (entry: ErrorEntry) => void;
  onToggleResolveError: (id: string) => void;
  onDeleteError: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [status, setStatus] = useState("all");
  const [origin, setOrigin] = useState("all");
  const [subject, setSubject] = useState("");
  const [pillar, setPillar] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);
  const [form, setForm] = useState<ErrorEntry | null>(null);
  const [selected, setSelected] = useState<string[]>([]),
    [copied, setCopied] = useState("");
  const topicFor = (entry: ErrorEntry) => topics.find((topic) => topic.id === entry.topicId || topic.name === entry.topicName);
  const filtered = errors.filter(
    (e) =>
      (!initialFlashOnly || e.flashcard) &&
      (!subject || (e.subjectName || topicFor(e)?.subjectName) === subject) &&
      (!pillar || (e.level ?? topicFor(e)?.level) === Number(pillar)) &&
      (origin === "all" || (origin === "mock" ? !!e.assessmentId : !e.assessmentId)) &&
      (category === "Todas" || e.category === category) &&
      (status === "all" ||
        (status === "resolved" ? e.resolved : !e.resolved)) &&
      `${e.topicName} ${e.subjectName ?? topicFor(e)?.subjectName ?? ""} ${e.questionContext} ${e.source ?? ""} ${e.pacQuestion?.reason ?? ""} ${e.causeAnalysis}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const chartRows = [...errors.reduce((map, entry) => {
    const label = entry.pacQuestion?.reason || entry.category;
    map.set(label, (map.get(label) ?? 0) + 1);
    return map;
  }, new Map<string, number>())]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const chartMax = Math.max(1, ...chartRows.map((row) => row.value));
  const areaRows = [...errors.reduce((map, entry) => {
    const label = entry.area || "Geral";
    map.set(label, (map.get(label) ?? 0) + 1);
    return map;
  }, new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const resolvedCount = errors.filter((entry) => entry.resolved).length;
  const resolvedPercent = errors.length ? Math.round((resolvedCount / errors.length) * 100) : 0;
  const subjects = [...new Set([...pillarsData.map((item) => item.name), ...topics.map((topic) => topic.subjectName), ...errors.map((entry) => entry.subjectName ?? "")].filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const pillars = [...new Set([...pillarsData.filter((item) => !subject || item.name === subject).flatMap((item) => item.levels.map((level) => level.level)), ...topics.filter((topic) => !subject || topic.subjectName === subject).map((topic) => topic.level), ...errors.filter((entry) => !!entry.level && (!subject || (entry.subjectName || topicFor(entry)?.subjectName) === subject)).map((entry) => entry.level!)])].sort((a, b) => a - b);
  const formPillars = pillarsData.find((item) => item.name === form?.subjectName)?.levels ?? [];
  return (
    <div className="screen-stack">
      <PageHeader
        eyebrow={`EVERESTY · ${objective}`}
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
        <Metric label="Erros registrados" value={errors.filter((entry) => !entry.pacQuestion || entry.pacQuestion.outcome === "wrong").length} visual={<div className="metric-progress-mini"><i style={{ width: "100%" }} /></div>} />
        <Metric
          label="Para revisar"
          value={errors.filter((e) => !e.resolved).length}
          visual={<div className="metric-progress-mini" role="img" aria-label={`${100 - resolvedPercent}% pendentes`}><i style={{ width: `${100 - resolvedPercent}%` }} /></div>}
        />
        <Metric
          label="Já resolvidos"
          value={errors.filter((e) => e.resolved).length}
          visual={<div className="metric-progress-mini" role="img" aria-label={`${resolvedPercent}% resolvidos`}><i style={{ width: `${resolvedPercent}%` }} /></div>}
        />
      </section>
      <section className="surface-panel error-dashboard">
        <header className="error-dashboard-heading">
          <div>
            <span className="section-eyebrow">DASHBOARD DO BANCO</span>
            <h2>Onde os erros se concentram</h2>
          </div>
          <span><AnimatedValue value={errors.length} /> registros analisados</span>
        </header>
        <ChartReveal className="error-dashboard-grid" mountOnEnter={false}>{() => <>
          <section className="error-bar-chart" aria-label="Frequência dos principais tipos de erro">
            <h3><TriangleAlert size={22} aria-hidden="true" /> Principal causa</h3>
            {chartRows[0] ? <div className="error-primary-cause">
              <div><span>Maior recorrência</span><strong>{chartRows[0].label}</strong></div>
              <strong><AnimatedValue value={chartRows[0].value} /><small> de {errors.length} erros</small></strong>
              <div className="error-primary-track" role="img" aria-label={`${chartRows[0].value} de ${errors.length} erros: ${chartRows[0].label}`}><i style={{ width: `${chartRows[0].value / errors.length * 100}%` }} /></div>
            </div> : <p>Aguardando registros para gerar o gráfico.</p>}
            {chartRows.length > 1 && <div className="error-other-causes"><h4>Outras causas</h4>{chartRows.slice(1).map((row) => (
              <div className="error-bar-row" key={row.label}>
                <span title={row.label}>{row.label}</span>
                <div><i style={{ width: `${(row.value / chartMax) * 100}%` }} /></div>
                <strong><AnimatedValue value={row.value} /> <small>(<AnimatedValue value={`${Math.round(row.value / errors.length * 100)}%`} />)</small></strong>
              </div>
            ))}</div>}
            {!!areaRows.length && <div className="error-area-summary"><h3><Layers3 size={20} aria-hidden="true" /> Áreas mais afetadas</h3>{areaRows.map(([label, count]) => <div className="error-bar-row" key={label}><span>{label}</span><div><i style={{ width: `${count / errors.length * 100}%` }} /></div><strong><AnimatedValue value={count} /></strong></div>)}</div>}
          </section>
          <section className="error-resolution-chart">
            <h3><TrendingUp size={22} aria-hidden="true" /> Progresso das revisões</h3>
            <div className="error-resolution-total"><strong><AnimatedValue value={`${resolvedPercent}%`} /></strong><span>dos registros resolvidos</span></div>
            <div className="error-resolution-track" role="img" aria-label={`${resolvedPercent}% dos erros resolvidos`}><i style={{ width: `${resolvedPercent}%` }} /></div>
            <div className="error-dashboard-legend">
              <span><i className="pending" /><AnimatedValue value={errors.length - resolvedCount} /> para revisar</span>
              <span><i className="resolved" /><AnimatedValue value={resolvedCount} /> resolvidos</span>
            </div>
          </section>
        </>}</ChartReveal>
      </section>
      <section className="filter-grid surface-panel workbench-light error-filters" aria-label="Filtrar erros">
        <label>Origem<select value={origin} onChange={(event) => { setOrigin(event.target.value); setVisibleCount(12); }}><option value="all">Todos os erros</option><option value="pillars">Erros dos pilares</option><option value="mock">Erros dos simulados</option></select></label>
        <label>Matéria<select value={subject} onChange={(event) => { setSubject(event.target.value); setPillar(""); setVisibleCount(12); }}><option value="">Todas as matérias</option>{subjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <label>Pilar<select value={pillar} onChange={(event) => { setPillar(event.target.value); setVisibleCount(12); }}><option value="">Todos os pilares</option>{pillars.map((level) => <option key={level} value={level}>{String(level).padStart(2, "0")} · {subject ? (pillarsData.find((item) => item.name === subject)?.levels.find((item) => item.level === level)?.title ?? `Pilar ${level}`) : `Pilar ${level}`}</option>)}</select></label>
        <label>
          Buscar
          <input
            type="search"
            placeholder="Conteúdo ou motivo do erro"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setVisibleCount(12); }}
          />
        </label>
        <label>
          Categoria
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setVisibleCount(12); }}
          >
            <option>Todas</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Situação
          <select value={status} onChange={(e) => { setStatus(e.target.value); setVisibleCount(12); }}>
            <option value="all">Todos os erros</option>
            <option value="pending">Para revisar</option>
            <option value="resolved">Resolvidos</option>
          </select>
        </label>
      </section>
      <div className="error-actions-bar">
        <button
          className="error-copy-button"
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
          <Copy size={14} />
          Copiar selecionados{selected.length ? ` (${selected.length})` : ""}
        </button>
        {copied && <span role="status">{copied}</span>}
      </div>
      <div className="error-results-heading"><h2><ListFilter size={21} aria-hidden="true" /> Registros de erros <strong>{filtered.length}</strong></h2><small>{filtered.length} de {errors.length} registros</small></div>
      <div className="error-list">
        {filtered.slice(0, visibleCount).map((entry) => (
          <article className="error-row" key={entry.id}>
            <label className="error-row-select">
              <input
                type="checkbox"
                aria-label={`Selecionar erro ${entry.topicName}`}
                checked={selected.includes(entry.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, entry.id]
                      : selected.filter((id) => id !== entry.id),
                  )
                }
              />
            </label>
            <div className="error-row-content">
              <div className="error-row-title">
              <span
                className={
                  entry.resolved ? "status-badge resolved" : "status-badge"
                }
              >
                {entry.resolved ? "Resolvido" : "Para revisar"}
              </span>
                <h2>{entry.topicName}</h2>
              </div>
              <p className="error-meta">
                {[entry.subjectName || topicFor(entry)?.subjectName || entry.area, entry.level ? `Pilar ${String(entry.level).padStart(2, "0")}` : null, entry.pacQuestion ? entry.source || "PAC" : entry.category].filter(Boolean).join(" · ")}
              </p>
              <p className="error-row-summary">
                {entry.pacQuestion?.reason || entry.causeAnalysis || entry.questionContext || "Motivo ainda não informado"}
              </p>
              <details className="error-row-details">
                <summary>Ver detalhes</summary>
                {entry.questionContext && <p><strong>Contexto:</strong> {entry.questionContext}</p>}
                {entry.causeAnalysis && <p><strong>Observação:</strong> {entry.causeAnalysis}</p>}
                <p><strong>Próxima ação:</strong> {entry.correctionAction || "Defina uma ação para revisar esta questão."}</p>
              </details>
            </div>
            <time dateTime={entry.date}>{displayDate(entry.date)}</time>
            <div className="error-row-actions">
              <button className="icon-button" aria-label={`Editar erro ${entry.topicName}`} onClick={() => setForm(entry)}>
                <Pencil size={15} />
              </button>
              <button
                className={entry.resolved ? "icon-button" : "icon-button success"}
                aria-label={entry.resolved ? "Reabrir revisão" : "Marcar como resolvido"}
                onClick={() => onToggleResolveError(entry.id)}
              >
                {entry.resolved ? <RotateCcw size={15} /> : <Check size={15} />}
              </button>
              <button
                className="icon-button danger"
                aria-label={`Excluir erro ${entry.topicName}`}
                onClick={() => {
                  if (confirm("Excluir este registro de erro?"))
                    onDeleteError(entry.id);
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {filtered.length > visibleCount && <button className="button-secondary error-show-more" type="button" onClick={() => setVisibleCount((count) => count + 12)}>Ver mais erros</button>}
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
                    onChange={(e) => {
                      const topic = topics.find((item) => item.name === e.target.value);
                      setForm({ ...form, topicName: e.target.value, topicId: topic?.id, subjectName: topic?.subjectName, level: topic?.level });
                    }}
                  />
                  <datalist id="error-topic-suggestions">
                    {topics.map((t) => (
                      <option key={t.id} value={t.name} />
                    ))}
                  </datalist>
                </label>
                <div className="form-grid">
                  <label>Matéria<select value={form.subjectName ?? ""} onChange={(e) => setForm({ ...form, topicId: undefined, subjectName: e.target.value || undefined, level: undefined })}><option value="">Selecione a matéria</option>{subjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
                  <label>Pilar<select value={form.level ?? ""} onChange={(e) => setForm({ ...form, level: e.target.value ? Number(e.target.value) : undefined })} disabled={!form.subjectName}><option value="">Selecione o pilar</option>{formPillars.map((item) => <option key={item.level} value={item.level}>{String(item.level).padStart(2, "0")} · {item.title}</option>)}</select></label>
                </div>
                <div className="form-grid">
                  <label>
                    Área
                    <select
                      value={form.area}
                      onChange={(e) =>
                        setForm({ ...form, area: e.target.value as StudyArea })
                      }
                    >
                      {[...new Set([...(areaOptions?.length ? areaOptions : areas), form.area])].map((a) => (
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
