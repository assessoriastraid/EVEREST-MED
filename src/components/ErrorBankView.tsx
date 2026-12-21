import { useId, useRef, useState } from "react";
import { Plus, Trash2, Check, RotateCcw, Copy, Pencil, ListFilter, TriangleAlert, Layers3, CalendarDays, SlidersHorizontal, ChartNoAxesCombined, FileText, Clock3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SubjectInfo } from "../data/subjectPillarsData";
import "./error-bank-filters.css";
import type {
  StudyTopic,
  ErrorEntry,
  ErrorCategory,
  StudyArea,
} from "../types";
import { PageHeader, EmptyState, Modal } from "./ui/WorkspaceUI";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import { dateKey, displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { chartTooltip } from "./ui/chartStyle";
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
function ErrorDateInput({ label, hint, value, onChange, min, max }: { label: string; hint: string; value: string; onChange: (value: string) => void; min?: string; max?: string }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openCalendar = () => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try { if (input.showPicker) input.showPicker(); else input.click(); }
    catch { input.click(); }
  };
  return <div className="error-date-field"><div className="error-date-heading"><label htmlFor={id}>{label}</label><small>Ex.: {hint}</small></div><div className="error-date-control"><input ref={inputRef} id={id} type="date" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} /><button type="button" aria-label={`Abrir calendário de ${label.toLocaleLowerCase("pt-BR")}`} onClick={openCalendar}><CalendarDays size={18} aria-hidden="true" /></button></div></div>;
}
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
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [causeSubject, setCauseSubject] = useState("");
  const [showRecords, setShowRecords] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [form, setForm] = useState<ErrorEntry | null>(null);
  const [selected, setSelected] = useState<string[]>([]),
    [copied, setCopied] = useState("");
  const today = dateKey();
  const visibleErrors = initialFlashOnly ? errors.filter((entry) => entry.flashcard) : errors;
  const topicFor = (entry: ErrorEntry) => topics.find((topic) => topic.id === entry.topicId || topic.name === entry.topicName);
  const subjectFor = (entry: ErrorEntry) => entry.subjectName || topicFor(entry)?.subjectName || "";
  const causeFor = (entry: ErrorEntry) => entry.pacQuestion?.reason?.trim() || entry.category || "A classificar";
  const filtered = visibleErrors.filter(
    (e) =>
      (!subject || subjectFor(e) === subject) &&
      (!pillar || (e.level ?? topicFor(e)?.level) === Number(pillar)) &&
      (!from || e.date >= from) && (!to || e.date <= to) &&
      (origin === "all" || (origin === "mock" ? !!e.assessmentId : !e.assessmentId)) &&
      (category === "Todas" || e.category === category) &&
      (status === "all" ||
        (status === "resolved" ? e.resolved : !e.resolved)) &&
      `${e.topicName} ${subjectFor(e)} ${e.questionContext} ${e.source ?? ""} ${e.pacQuestion?.reason ?? ""} ${e.causeAnalysis} ${e.correctionAction} ${e.given ?? ""} ${e.expected ?? ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const causeErrors = visibleErrors.filter((entry) => !causeSubject || subjectFor(entry) === causeSubject);
  const chartRows = [...causeErrors.reduce((map, entry) => {
    const label = causeFor(entry);
    map.set(label, (map.get(label) ?? 0) + 1);
    return map;
  }, new Map<string, number>())]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "pt-BR"));
  const areaRows = [...causeErrors.reduce((map, entry) => {
    const label = entry.area || "Geral";
    map.set(label, (map.get(label) ?? 0) + 1);
    return map;
  }, new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const resolvedCount = visibleErrors.filter((entry) => entry.resolved).length;
  const pendingCount = visibleErrors.length - resolvedCount;
  const overdueCount = visibleErrors.filter((entry) => !entry.resolved && entry.date < fromOrdinal(ordinal(today) - 7)).length;
  const resolvedPercent = visibleErrors.length ? Math.round((resolvedCount / visibleErrors.length) * 100) : 0;
  const summaryRows = [{ label: "Registrados", value: visibleErrors.length, tone: "all" }, { label: "Para revisar", value: pendingCount, tone: "pending" }, { label: "Resolvidos", value: resolvedCount, tone: "resolved" }];
  const subjects = [...new Set([...pillarsData.map((item) => item.name), ...topics.map((topic) => topic.subjectName), ...visibleErrors.map(subjectFor)].filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const causeSubjects = [...new Set(visibleErrors.map(subjectFor).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const selectedVisible = filtered.filter((entry) => selected.includes(entry.id));
  const pillars = [...new Set([...pillarsData.filter((item) => !subject || item.name === subject).flatMap((item) => item.levels.map((level) => level.level)), ...topics.filter((topic) => !subject || topic.subjectName === subject).map((topic) => topic.level), ...visibleErrors.filter((entry) => !!entry.level && (!subject || subjectFor(entry) === subject)).map((entry) => entry.level!)])].sort((a, b) => a - b);
  const formPillars = pillarsData.find((item) => item.name === form?.subjectName)?.levels ?? [];
  return (
    <div className="screen-stack error-bank-page">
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
      <section className="error-overview" aria-label="Resumo do banco de erros">
        <div className="error-overview-metrics">
          <article className="error-overview-card error-overview-priority">
            <span className="section-eyebrow">PRIORIDADE DA JORNADA</span>
            <h2><TriangleAlert size={22} aria-hidden="true" /> Para revisar</h2>
            <div className="error-overview-value"><strong><AnimatedValue value={pendingCount} /></strong><span>erros aguardam revisão</span></div>
            <div className="error-overview-secondary"><div><span><FileText size={17} aria-hidden="true" /> Erros registrados</span><strong><AnimatedValue value={visibleErrors.length} /></strong></div><div><span><Clock3 size={17} aria-hidden="true" /> Em atraso</span><strong><AnimatedValue value={overdueCount} /></strong></div></div>
            <p>Em atraso: pendentes registrados há mais de 7 dias.</p>
          </article>
          <article className="error-overview-card error-overview-resolved">
            <span className="section-eyebrow">RETOMADA DO CONTEÚDO</span>
            <h2><Check size={22} aria-hidden="true" /> Erros resolvidos</h2>
            <div className="error-overview-value"><strong><AnimatedValue value={resolvedCount} /></strong><span>de {visibleErrors.length} registros</span></div>
            <div className="error-overview-progress"><div><span>Progresso das revisões</span><strong><AnimatedValue value={`${resolvedPercent}%`} /></strong></div><div className="error-resolution-track" role="img" aria-label={`${resolvedPercent}% dos erros resolvidos`}><i style={{ width: `${resolvedPercent}%` }} /></div></div>
          </article>
        </div>
        <div className="error-status-panel">
          <header><div><span className="section-eyebrow">PANORAMA DO BANCO</span><h2><ChartNoAxesCombined size={22} aria-hidden="true" /> Situação dos erros</h2><p>Compare todos os registros com os que ainda precisam de revisão e os já resolvidos.</p></div></header>
          <ChartReveal className="error-status-chart">{(animate) => <ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={summaryRows} margin={{ top: 16, right: 10, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="error-summary-all" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#211016" /><stop offset=".6" stopColor="#702032" /><stop offset="1" stopColor="#b43247" /></linearGradient>
              <linearGradient id="error-summary-pending" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#211016" /><stop offset=".6" stopColor="#a81027" /><stop offset="1" stopColor="#ed1c2e" /></linearGradient>
              <linearGradient id="error-summary-resolved" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#10231a" /><stop offset=".6" stopColor="#187a50" /><stop offset="1" stopColor="#40d387" /></linearGradient>
            </defs>
            <CartesianGrid stroke="#ffffff16" vertical={false} /><XAxis dataKey="label" tick={{ fill: "#c6bdc4", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tick={{ fill: "#bcb3ba", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip {...chartTooltip} formatter={(value) => [Number(value).toLocaleString("pt-BR"), "Erros"]} /><Bar dataKey="value" name="Erros" radius={[7, 7, 1, 1]} maxBarSize={76} isAnimationActive={animate} animationDuration={1100}>{summaryRows.map((row) => <Cell key={row.tone} fill={`url(#error-summary-${row.tone})`} />)}</Bar>
          </BarChart></ResponsiveContainer>}</ChartReveal>
        </div>
      </section>
      <section className="surface-panel error-dashboard">
        <header className="error-dashboard-heading">
          <div>
            <span className="section-eyebrow">DASHBOARD DO BANCO</span>
            <h2><TriangleAlert size={25} aria-hidden="true" /> Onde os erros se concentram</h2>
          </div>
          <span><AnimatedValue value={causeErrors.length} /> registros analisados</span>
        </header>
        <label className="error-cause-filter">Matéria<select value={causeSubject} onChange={(event) => setCauseSubject(event.target.value)}><option value="">Todas as matérias</option>{causeSubjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <ChartReveal className="error-dashboard-grid" mountOnEnter={false}>{() => <>
          <section className="error-bar-chart" aria-label="Frequência dos principais tipos de erro">
            <h3><TriangleAlert size={22} aria-hidden="true" /> Principal causa</h3>
            {chartRows[0] ? <div className="error-primary-cause">
              <div><span>Maior recorrência</span><strong>{chartRows[0].label}</strong></div>
              <strong><AnimatedValue value={chartRows[0].value} /><small> de {causeErrors.length} erros</small></strong>
              <div className="error-primary-track" role="img" aria-label={`${chartRows[0].value} de ${causeErrors.length} erros: ${chartRows[0].label}`}><i style={{ width: `${chartRows[0].value / causeErrors.length * 100}%` }} /></div>
            </div> : <p>Aguardando registros para gerar o gráfico.</p>}
            {!!chartRows.length && <div className="error-other-causes"><h3><ListFilter size={20} aria-hidden="true" /> Motivos de todos os erros</h3><p>Cada barra mostra quantos registros têm esse motivo na matéria selecionada.</p>{chartRows.map((row) => (
              <div className="error-bar-row" key={row.label}>
                <span title={row.label}>{row.label}</span>
                <div><i style={{ width: `${(row.value / causeErrors.length) * 100}%` }} /></div>
                <strong><AnimatedValue value={row.value} /> <small>(<AnimatedValue value={`${Math.round(row.value / causeErrors.length * 100)}%`} />)</small></strong>
              </div>
            ))}</div>}
            {!!areaRows.length && <div className="error-area-summary"><h3><Layers3 size={20} aria-hidden="true" /> Áreas mais afetadas</h3>{areaRows.map(([label, count]) => <div className="error-bar-row" key={label}><span>{label}</span><div><i style={{ width: `${count / causeErrors.length * 100}%` }} /></div><strong><AnimatedValue value={count} /></strong></div>)}</div>}
          </section>
        </>}</ChartReveal>
      </section>
      <section className="surface-panel error-records-panel" aria-labelledby="error-records-title">
        <header className="error-records-heading"><div><span className="section-eyebrow">REGISTROS DA JORNADA</span><h2 id="error-records-title"><ListFilter size={23} aria-hidden="true" /> Registros de erros</h2><p>Encontre o motivo, a resposta e a próxima ação de cada erro.</p></div><button type="button" className="button-secondary" aria-expanded={showRecords} aria-controls="error-records-content" onClick={() => setShowRecords(!showRecords)}>{showRecords ? "Recolher" : "Abrir registros"}</button></header>
        {showRecords && <div className="error-records-content" id="error-records-content">
          <div className="error-record-filters" aria-label="Filtrar registros de erros">
            <div className="error-filter-title"><SlidersHorizontal size={17} aria-hidden="true" /><strong>Filtros</strong></div>
            <label>Matéria<select value={subject} onChange={(event) => { setSubject(event.target.value); setPillar(""); setVisibleCount(12); }}><option value="">Todas as matérias</option>{subjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
            <label>Pilar<select value={pillar} onChange={(event) => { setPillar(event.target.value); setVisibleCount(12); }}><option value="">Todos os pilares</option>{pillars.map((level) => <option key={level} value={level}>{String(level).padStart(2, "0")} · {subject ? (pillarsData.find((item) => item.name === subject)?.levels.find((item) => item.level === level)?.title ?? `Pilar ${level}`) : `Pilar ${level}`}</option>)}</select></label>
            <ErrorDateInput label="Data inicial" hint={displayDate(fromOrdinal(ordinal(today) - 29), { day: "2-digit", month: "2-digit", year: "numeric" })} value={from} max={to || today} onChange={(value) => { setFrom(value); setVisibleCount(12); }} />
            <ErrorDateInput label="Data final" hint={displayDate(today, { day: "2-digit", month: "2-digit", year: "numeric" })} value={to} min={from || undefined} max={today} onChange={(value) => { setTo(value); setVisibleCount(12); }} />
            <label>Situação<select value={status} onChange={(event) => { setStatus(event.target.value); setVisibleCount(12); }}><option value="all">Todos os erros</option><option value="pending">Para revisar</option><option value="resolved">Resolvidos</option></select></label>
            <label>Buscar<input type="search" placeholder="Conteúdo, motivo ou resposta" value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(12); }} /></label>
            <label>Origem<select value={origin} onChange={(event) => { setOrigin(event.target.value); setVisibleCount(12); }}><option value="all">Todas as origens</option><option value="pillars">Erros dos pilares</option><option value="mock">Erros dos simulados</option></select></label>
            <label>Categoria<select value={category} onChange={(event) => { setCategory(event.target.value); setVisibleCount(12); }}><option>Todas</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <p className="error-record-count">{filtered.length} de {visibleErrors.length} registros</p>
          <div className="error-actions-bar">
        <button
          className="error-copy-button"
          disabled={!selectedVisible.length}
          onClick={() =>
            navigator.clipboard
              .writeText(
                selectedVisible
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
          Copiar selecionados{selectedVisible.length ? ` (${selectedVisible.length})` : ""}
        </button>
        {copied && <span role="status">{copied}</span>}
          </div>
          <div className="error-list">
        {filtered.slice(0, visibleCount).map((entry) => (
          <article className="error-record-card" data-resolved={entry.resolved} key={entry.id}>
            <div className="error-record-main">
              <strong className="error-record-title">{entry.topicName}</strong>
              <div className="error-record-meta">{subjectFor(entry) && <span className="error-record-subject">{subjectFor(entry)}</span>}{(entry.level ?? topicFor(entry)?.level) && <span>Pilar {String(entry.level ?? topicFor(entry)?.level).padStart(2, "0")}</span>}<time dateTime={entry.date}>{displayDate(entry.date)}</time></div>
              {(entry.source || entry.area !== "Geral" || entry.pacQuestion) && <p className="error-record-context">{[entry.source, entry.area !== "Geral" ? entry.area : null, entry.pacQuestion ? `Questão ${entry.pacQuestion.number} · ${pacOutcomeLabels[entry.pacQuestion.outcome]}` : null].filter(Boolean).join(" · ")}</p>}
              <div className="error-record-cause"><span>Por que errei</span><strong>{causeFor(entry)}</strong></div>
              {(entry.given || entry.expected) && <div className="error-record-answers">{entry.given && <span><small>Sua resposta</small>{entry.given}</span>}{entry.expected && <span><small>Resposta correta</small>{entry.expected}</span>}</div>}
              <details className="error-record-details">
                <summary>Ver análise e próxima ação</summary>
                {entry.questionContext && <p><strong>Contexto:</strong> {entry.questionContext}</p>}
                {entry.causeAnalysis && entry.causeAnalysis !== causeFor(entry) && <p><strong>Observação:</strong> {entry.causeAnalysis}</p>}
                <p><strong>Próxima ação:</strong> {entry.correctionAction || "Defina uma ação para revisar esta questão."}</p>
              </details>
            </div>
            <div className="error-record-score" data-resolved={entry.resolved}><span><strong>1</strong> erro registrado</span><div className="error-record-score-track" aria-hidden="true"><i /></div><small>{entry.resolved ? "Erro resolvido" : "Aguardando revisão"}</small></div>
            <div className="error-record-side"><div className="error-row-actions">
              <label className="error-row-select" title="Selecionar registro">
                <input type="checkbox" aria-label={`Selecionar erro ${entry.topicName}`} checked={selected.includes(entry.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, entry.id] : selected.filter((id) => id !== entry.id))} />
              </label>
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
            </div></div>
          </article>
        ))}
          </div>
          {filtered.length > visibleCount && <button className="button-secondary error-show-more" type="button" onClick={() => setVisibleCount((count) => count + 12)}>Mostrar mais registros</button>}
      {!filtered.length && (
        <EmptyState
          title={
            visibleErrors.length
              ? "Nenhum erro com esses filtros"
              : "Seu banco de erros está vazio"
          }
        >
          {visibleErrors.length
            ? "Tente outro termo ou altere os filtros."
            : "Quando uma questão gerar dúvida, registre aqui para revisar depois."}
        </EmptyState>
      )}
        </div>}
      </section>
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
