import { useState, type FormEvent } from "react";
import { CalendarDays, Check, Minus, X } from "lucide-react";
import { PacQuestionRegister } from "./PacStageForm";
import { pacQuestionTotals, pacOutcomeLabels, type PacQuestionItem } from "../utils/pacQuestions";
import "./pac.css";
import type { StudyData } from "../hooks/useStudyData";
import type { LearningGoalConfig } from "../utils/learningGoals";
import { moduleEnabled, moduleLabel } from "../utils/learningGoals";
import {
  areaPerformance, comparableProgress, deleteLearningRecord, learningRecords,
  recordTrend, saveLearningRecord, validatedContent,
  DEFAULT_MOCK_QUESTIONS, MAX_MOCK_QUESTIONS, resizeMockItems,
  type LearningRecord, type LearningRecordType,
} from "../utils/learningEvidence";
import { dateKey, displayDate } from "../utils/dates";
import { indicators } from "../utils/journey";
import { resolvedMetrics } from "../utils/learningMetricValues";
import type { Update } from "./Protocol";
import { EmptyState, Metric, PageHeader } from "./ui/WorkspaceUI";
import { GoalRadar } from "./GoalRadar";
import "./universal-learning.css";

type Kind = "mocks" | "evaluations" | "projects" | "essays";
type AreaOption = { id: string; label: string };
const defaults: Record<LearningRecordType, string> = {
  test: "Prova", theory: "Teoria", practical: "Prática", project: "Projeto", essay: "Redação",
};
const kindTypes: Record<Kind, LearningRecordType[]> = {
  mocks: ["test"], evaluations: ["test", "theory", "practical"], projects: ["project"], essays: ["essay"],
};
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function presentation(config: LearningGoalConfig) {
  const areas: AreaOption[] = config.areas.map(({ id, label }) => ({ id, label }));
  const name = (type: LearningRecordType) => type === "test" ? config.terms.assessment : defaults[type];
  const kindName = (kind: Kind) => moduleLabel(config, kind);
  const areaName = (id?: string) => areas.find((area) => area.id === id)?.label ?? id ?? "Sem área";
  return { areas, name, kindName, areaName };
}

const scoreText = (record: LearningRecord) => record.score !== undefined && record.maxScore !== undefined
  ? `${number.format(record.score)} / ${number.format(record.maxScore)}` : null;

export function ConfiguredMetrics({ data, config }: { data: StudyData; config: LearningGoalConfig }) {
  const metrics = resolvedMetrics(config, data);
  if (!metrics.length) return null;
  return <section className="universal-panel universal-learning" aria-label="Indicadores configurados"><h2>Metas e indicadores</h2><div className="universal-metrics">{metrics.map(({ metric, value, maximum, targetComparable }) => <Metric key={metric.id} label={metric.label} value={typeof value === "number" ? `${number.format(value)}${maximum ? ` / ${number.format(maximum)}` : ""} ${metric.kind === "quantitative" ? metric.unit : ""}` : value} detail={metric.kind === "quantitative" && metric.target !== undefined && targetComparable ? `Meta: ${number.format(metric.target)} ${metric.unit}` : metric.source.kind === "manual" ? "Registro manual" : "Resultado registrado"} />)}</div></section>;
}

export function UniversalDashboard({ data, config, objective, embedded = false }: {
  data: StudyData; config: LearningGoalConfig; objective: string; embedded?: boolean;
}) {
  const today = dateKey();
  const records = learningRecords(data).filter((row) => row.date <= today && (
    row.type === "project" ? moduleEnabled(config, "projects") :
    row.type === "essay" ? moduleEnabled(config, "essays") :
    row.type === "test" ? moduleEnabled(config, "mocks") || moduleEnabled(config, "evaluations") :
    moduleEnabled(config, "evaluations")
  ));
  const view = presentation(config);
  const mastery = moduleEnabled(config, "method") ? validatedContent(data) : null;
  const progression = moduleEnabled(config, "method") ? indicators(data, today) : null;
  const areas = areaPerformance(records, today);
  const trend = recordTrend(records, today).slice(-6);
  const latest = comparableProgress(records, { today });
  const evidenceMinutes = learningRecords(data).filter((row) => row.date <= today)
    .reduce((sum, row) => sum + (row.minutes ?? 0), 0);
  const pacMinutes = data.fiveStepSessions.filter((row) => row.date <= today)
    .reduce((sum, row) => sum + (Number.isFinite(row.elapsedSeconds) && row.elapsedSeconds! >= 0 ? row.elapsedSeconds! / 60 : 0), 0);
  const manualMinutes = (data.activities ?? []).filter((row) => row.kind === "hours" && row.date <= today)
    .reduce((sum, row) => sum + (Number.isFinite(row.minutes) && row.minutes! >= 0 ? row.minutes! : 0), 0);
  const totalMinutes = evidenceMinutes + pacMinutes + manualMinutes;
  const maxTrend = Math.max(1, ...trend.map((row) => row.count));
  return <div className="universal-learning screen-stack">
    {!embedded && <PageHeader eyebrow={`EVERESTY · ${objective}`} title="Análises" accent="da jornada" description="Compare seus resultados, as horas dedicadas e os conteúdos validados." />}
    {!embedded && <><GoalRadar data={data} config={config} /><GoalRadar data={data} config={config} scope="subjects" /></>}
    {(!embedded || !!records.length || moduleEnabled(config, "hours") && totalMinutes > 0) && <section className="universal-metrics" aria-label="Resumo da jornada">
      {!embedded && mastery?.ipc != null && <Metric label="Linha de prontidão · IPC" value={`${number.format(mastery.ipc)} / 200`} detail={`${mastery.validated} de ${mastery.total} conteúdos com validação PAC vigente`} />}
      {!embedded && progression?.estimate != null && <Metric label="Motor de Ascensão" value={`${number.format(progression.estimate)} h`} detail="Carga estimada para validar o conteúdo restante" />}
      {!embedded && progression?.ivt != null && <Metric label="Viabilidade do prazo" value={`${number.format(progression.ivt)}%`} detail="Meta: pelo menos 100% das horas estimadas" />}
      {!embedded && progression?.rda != null && <Metric label="Ritmo necessário" value={`${number.format(progression.rda)} / semana`} detail="Conteúdos a validar até o prazo" />}
      {!!records.length && <Metric label="Registros" value={records.length} detail="Provas, teoria, práticas e projetos" />}
      {moduleEnabled(config, "hours") && totalMinutes > 0 && <Metric label="Horas registradas" value={`${number.format(totalMinutes / 60)} h`} detail={`Manuais ${number.format(manualMinutes / 60)} h · PAC ${number.format(pacMinutes / 60)} h · evidências ${number.format(evidenceMinutes / 60)} h`} />}
      {latest.latest && <Metric label={`Último resultado · ${view.name(latest.latest.type)}`} value={scoreText(latest.latest) ?? "—"} detail={latest.latest.title} />}
    </section>}
    {!embedded && <ConfiguredMetrics data={data} config={config} />}
    {areas.length > 0 && <section className="universal-panel" aria-labelledby="universal-area-title">
      <h2 id="universal-area-title">Desempenho por área</h2>
      <p>Cada área mostra o último resultado pontuado. Variações usam apenas resultados do mesmo tipo e escala.</p>
      <div className="universal-area-list">{areas.map((area) => <article key={area.areaId}>
        <div><strong>{view.areaName(area.areaId)}</strong><small>{area.latest && view.name(area.latest.type)}</small></div>
        <div className="universal-area-score"><strong>{area.latest && scoreText(area.latest)}</strong>{area.delta !== null && <small>{area.delta > 0 ? "+" : ""}{number.format(area.delta)} desde o registro comparável anterior</small>}</div>
        <div className="universal-meter" role="meter" aria-label={`Resultado em ${view.areaName(area.areaId)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={area.percent ?? 0}><i style={{ width: `${area.percent ?? 0}%` }} /></div>
      </article>)}</div>
    </section>}
    {trend.length > 0 && <section className="universal-panel" aria-labelledby="universal-trend-title">
      <h2 id="universal-trend-title">Registros por mês</h2>
      <div className="universal-trend">{trend.map((row) => <div key={row.month}>
        <strong>{row.count}</strong><div role="img" aria-label={`${row.month}: ${row.count} registros`}><i style={{ height: `${100 * row.count / maxTrend}%` }} /></div><small>{row.month.slice(5)}/{row.month.slice(2, 4)}</small>
      </div>)}</div>
    </section>}
    {!records.length && mastery?.ipc == null && <EmptyState title="Comece pela sua trilha">Adicione conteúdos ou registre uma evidência para acompanhar a jornada.</EmptyState>}
  </div>;
}

type RecordDraft = Omit<LearningRecord, "score" | "maxScore" | "minutes" | "questionResults" | "questionItems"> & {
  score: string; maxScore: string; minutes: string;
  questionItems?: PacQuestionItem[]; questionCount?: string;
};
const draftFor = (type: LearningRecordType): RecordDraft => ({
  id: crypto.randomUUID(), date: dateKey(), type, title: "", areaId: "", score: "", maxScore: "", criteria: "", notes: "", minutes: "",
});
const editDraft = (row: LearningRecord): RecordDraft => ({
  ...row, questionItems: row.questionItems ?? row.questionResults?.map((outcome) => ({ outcome })), areaId: row.areaId ?? "", criteria: row.criteria ?? "", notes: row.notes ?? "",
  score: row.score?.toString() ?? "", maxScore: row.maxScore?.toString() ?? "", minutes: row.minutes?.toString() ?? "",
});

export function UniversalRecords({ data, config, update, kind, objective }: {
  data: StudyData; config: LearningGoalConfig; update: Update; kind: Kind; objective: string;
}) {
  const view = presentation(config);
  const types = kind === "evaluations" && moduleEnabled(config, "mocks")
    ? kindTypes.evaluations.filter((type) => type !== "test") : kindTypes[kind];
  const records = learningRecords(data).filter((row) => types.includes(row.type))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, "pt-BR"));
  const [draft, setDraft] = useState<RecordDraft | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const patch = (values: Partial<RecordDraft>) => setDraft((current) => current ? { ...current, ...values } : current);
  const begin = (row?: LearningRecord) => {
    const next = row ? editDraft(row) : draftFor(types[0]);
    if (kind === "mocks" && !row) {
      next.questionItems = resizeMockItems([], DEFAULT_MOCK_QUESTIONS);
      next.questionCount = String(DEFAULT_MOCK_QUESTIONS);
    } else if (next.questionItems) next.questionCount = String(next.questionItems.length);
    setDraft(next); setError(""); setMessage("");
  };
  const questionItems = draft?.questionItems;
  const questionSummary = questionItems ? { ...pacQuestionTotals(questionItems), total: questionItems.length } : undefined;
  const changeQuestionCount = (value: string) => {
    if (!questionItems) return;
    const count = Number(value);
    if (value === "" || !Number.isInteger(count) || count < 1 || count > MAX_MOCK_QUESTIONS) { patch({ questionCount: value }); return; }
    if (count < questionItems.length && questionItems.slice(count).some((item) => item.outcome !== "blank" || item.reason || item.observation) &&
      !window.confirm("Reduzir a quantidade remove os resultados das últimas questões. Continuar?")) return;
    patch({ questionCount: value, questionItems: resizeMockItems(questionItems, count) });
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !types.includes(draft.type)) return;
    if (questionSummary && Number(draft.questionCount) !== questionSummary.total) {
      setError("Confira a quantidade de questões."); return;
    }
    const hasScore = !!questionSummary || draft.score !== "" || draft.maxScore !== "";
    const score = questionSummary?.correct ?? Number(draft.score), maxScore = questionSummary?.total ?? Number(draft.maxScore);
    const minutes = Number(draft.minutes);
    if (!draft.title.trim() || !draft.date || draft.date > dateKey() || hasScore &&
      ((!questionSummary && (draft.score === "" || draft.maxScore === "")) || !Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) ||
      draft.minutes !== "" && (!Number.isFinite(minutes) || minutes < 0)) {
      setError("Confira título, data, pontuação e tempo informado."); return;
    }
    const record: LearningRecord = {
      id: draft.id, date: draft.date, type: draft.type, title: draft.title.trim(),
      areaId: draft.areaId?.trim() || undefined, criteria: draft.criteria?.trim() || undefined,
      notes: draft.notes?.trim() || undefined,
      ...(hasScore ? { score, maxScore } : {}), ...(draft.minutes !== "" ? { minutes } : {}),
      ...(questionItems ? { questionItems } : {}),
    };
    update((current) => saveLearningRecord(current, record, view.areaName(record.areaId === undefined ? "Geral" : record.areaId)));
    setDraft(null); setError(""); setMessage("Registro salvo.");
  };
  if (!moduleEnabled(config, kind)) return <div className="universal-learning screen-stack">
    <PageHeader eyebrow={`EVERESTY · ${objective}`} title={view.kindName(kind)} accent="da jornada" description="Este módulo está desativado para esta jornada." />
  </div>;
  return <div className="universal-learning screen-stack">
    <PageHeader eyebrow={`EVERESTY · ${objective}`} title={view.kindName(kind)} accent="da jornada" description={kind === "mocks" ? "Registre um teste de conhecimento e acompanhe sua evolução a cada tentativa." : kind === "essays" ? "Registre suas redações e acompanhe os resultados das correções." : "Registre evidências do que aprendeu e acompanhe seus resultados."} action={<button type="button" className="button-primary" onClick={() => begin()}>Novo registro</button>} />
    {message && <p className="universal-message" role="status">{message}</p>}
    {draft && <form className="universal-panel universal-form" onSubmit={submit}>
      <h2>{records.some((row) => row.id === draft.id) ? "Editar registro" : "Novo registro"}</h2>
      <div className="universal-form-grid">
        <label>Título<input required maxLength={160} value={draft.title} onChange={(event) => patch({ title: event.target.value })} /></label>
        <label>Data<span className="universal-date-control"><span aria-hidden="true">{draft.date ? displayDate(draft.date, { day: "numeric", month: "short", year: "numeric" }) : "Selecionar data"}</span><CalendarDays size={18} aria-hidden="true" /><input aria-label="Data do registro" type="date" required max={dateKey()} value={draft.date} onChange={(event) => patch({ date: event.target.value })} /></span></label>
        {types.length > 1 && <label>Tipo<select value={draft.type} onChange={(event) => patch({ type: event.target.value as LearningRecordType })}>{types.map((type) => <option key={type} value={type}>{view.name(type)}</option>)}</select></label>}
        <label>Área{view.areas.length ? <select value={draft.areaId} onChange={(event) => patch({ areaId: event.target.value })}><option value="">{kind === "mocks" ? "Simulado geral" : "Sem área"}</option>{view.areas.map((area) => <option key={area.id} value={area.id}>{area.label}</option>)}</select> : <input value={draft.areaId} onChange={(event) => patch({ areaId: event.target.value })} placeholder={kind === "mocks" ? "Simulado geral" : "Opcional"} />}</label>
        {questionItems ? <label>Quantidade de questões<input type="number" min="1" max={MAX_MOCK_QUESTIONS} step="1" required value={draft.questionCount ?? String(questionItems.length)} onChange={(event) => changeQuestionCount(event.target.value)} /></label> : kind !== "mocks" ? <><label>Pontuação<input type="number" min="0" step="any" value={draft.score} onChange={(event) => patch({ score: event.target.value })} /></label>
        <label>Pontuação máxima<input type="number" min="0" step="any" value={draft.maxScore} onChange={(event) => patch({ maxScore: event.target.value })} /></label></> : <label>Resultado anterior<input readOnly value={draft.score !== "" && draft.maxScore !== "" ? `${draft.score} / ${draft.maxScore}` : "Sem pontuação"} /></label>}
        <label>Tempo em minutos<input type="number" min="0" step="any" value={draft.minutes} onChange={(event) => patch({ minutes: event.target.value })} /></label>
      </div>
      {questionItems && <section className="pac-board universal-mock-pac" aria-label="Registro das questões"><div className="pac-log"><PacQuestionRegister key={draft.id} items={questionItems} onChange={(items) => patch({ questionItems: items })} heading="Registro do simulado" /></div></section>}
      {kind !== "mocks" && <><label>Critérios de avaliação<textarea rows={3} value={draft.criteria} onChange={(event) => patch({ criteria: event.target.value })} /></label>
      <label>Notas<textarea rows={4} value={draft.notes} onChange={(event) => patch({ notes: event.target.value })} /></label>
      <p className="universal-hint">Este registro documenta uma evidência. O domínio de conteúdo continua dependendo da validação PAC.</p></>}
      {error && <p className="universal-error" role="alert">{error}</p>}
      <div className="universal-actions"><button className="button-primary" type="submit">Salvar registro</button><button className="button-secondary" type="button" onClick={() => { setDraft(null); setError(""); }}>Cancelar</button></div>
    </form>}
    {records.length ? <section className="universal-record-list" aria-label="Histórico de registros">{records.map((row) => <article className="universal-panel" key={row.id}>
      <div className="universal-record-head"><div><small>{view.name(row.type)}{row.areaId ? ` · ${view.areaName(row.areaId)}` : kind === "mocks" ? " · Simulado geral" : ""} · {displayDate(row.date)}</small><h2>{row.title}</h2></div>{scoreText(row) && <strong>{scoreText(row)}</strong>}</div>
      {kind === "mocks" && (row.questionItems || row.questionResults) && (() => {
        const items = row.questionItems ?? row.questionResults!.map((outcome): PacQuestionItem => ({ outcome }));
        const totals = pacQuestionTotals(items);
        return <details className="universal-mock-history"><summary>{totals.correct} acertos · {totals.wrong} erros · {totals.blank} em branco · {number.format(totals.correct * 100 / items.length)}% de aproveitamento</summary><div className="universal-mock-grid">{items.map((item, index) => <span key={index} data-result={item.outcome === "blank" ? "pending" : item.outcome} title={[pacOutcomeLabels[item.outcome], item.reason, item.observation].filter(Boolean).join(" · ")} aria-label={`Questão ${index + 1}: ${pacOutcomeLabels[item.outcome]}`}>{String(index + 1).padStart(2, "0")}{item.outcome === "correct" ? <Check size={13}/> : item.outcome === "wrong" ? <X size={13}/> : <Minus size={13}/>}</span>)}</div></details>;
      })()}
      {row.criteria && <p><b>Critérios:</b> {row.criteria}</p>}{row.notes && <p><b>Notas:</b> {row.notes}</p>}{row.minutes !== undefined && <small>{number.format(row.minutes)} min registrados</small>}
      <div className="universal-actions"><button type="button" className="button-secondary" onClick={() => begin(row)}>Editar</button><button type="button" className="button-secondary" onClick={() => { if (!window.confirm(`Excluir “${row.title}”?`)) return; update((current) => deleteLearningRecord(current, row.id)); if (draft?.id === row.id) setDraft(null); setMessage("Registro excluído."); }}>Excluir</button></div>
    </article>)}</section> : <EmptyState title="Nenhum registro ainda">Use “Novo registro” para adicionar uma evidência.</EmptyState>}
  </div>;
}
