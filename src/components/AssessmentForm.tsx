import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Minus, NotebookPen, X } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { ErrorEntry } from "../types";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { competencies, essayCategoryList, essayReport, essayTotal, numberedEssays, type NumberedEssay } from "../utils/essays";
import { blankPacQuestions, pacOutcomeLabels, pacOutcomes, pacQuestionTotals, pacReasons, type PacQuestionItem } from "../utils/pacQuestions";
import { PacReasonRail } from "./PacReasonRail";
import { EssayEditor, type EssayEditorDraft } from "./EssayEditor";
import { Modal } from "./ui/WorkspaceUI";
import { AnimatedValue } from "./ui/AnimatedValue";
import "./pac.css";
import "./essays.css";
import "./assessments.css";

export type AssessmentArea = { name: string; total: number; correct: number; omitted: number; score?: number; questions?: PacQuestionItem[] };
export type Assessment = {
  id: string; name: string; date: string; score: number; unit: string; source: string;
  type?: string; origin?: string; minutes?: number; feedback?: string; essayId?: string;
  day?: "first" | "second" | "full";
  areas?: AssessmentArea[];
};
const firstAreas = ["Linguagens", "Ciências Humanas"];
const secondAreas = ["Ciências da Natureza", "Matemática"];
const areasFor = (day: Assessment["day"]) => day === "first" ? firstAreas : day === "second" ? secondAreas : [...firstAreas, ...secondAreas];
const newArea = (name: string): AssessmentArea => ({ name, total: 45, correct: 0, omitted: 45, questions: blankPacQuestions(45) });
const scoreText = (value?: number) => value == null ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const outcomeIcons = { correct: Check, wrong: X, blank: Minus };

export function AssessmentForm({ data, update, onSaved }: { data: StudyData; update: Update; onSaved?: () => void }) {
  const fresh = (): Assessment => ({ id: crypto.randomUUID(), name: "", source: "", date: dateKey(), score: 0, unit: "Pontos ENEM", day: "first", type: "Simulado", origin: "Correção externa", areas: firstAreas.map(newArea) });
  const [r, set] = useState<Assessment>(fresh);
  const [activeArea, setActiveArea] = useState(firstAreas[0]);
  const [selected, setSelected] = useState(0);
  const [noteQuestion, setNoteQuestion] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [essayDraft, setEssayDraft] = useState<EssayEditorDraft>();
  const [pendingEssay, setPendingEssay] = useState<NumberedEssay | null>(null);
  const [report, setReport] = useState("");
  const essays = numberedEssays(data.essays);
  const patch = (part: Partial<Assessment>) => set((current) => ({ ...current, ...part }));
  const area = r.areas?.find((item) => item.name === activeArea);
  const items = area?.questions;
  const item = items?.[selected];
  const totals = items ? pacQuestionTotals(items) : undefined;
  const activePendingEssay = pendingEssay?.assessmentId === r.id ? pendingEssay : null;
  function changeDay(day: Assessment["day"]) {
    patch({ day, areas: areasFor(day).map((name) => r.areas?.find((item) => item.name === name) ?? newArea(name)), essayId: day === "second" ? undefined : r.essayId });
    if (day === "second") setPendingEssay(null);
    setActiveArea(areasFor(day)[0]); setSelected(0);
  }
  function changeItem(part: Partial<PacQuestionItem>) {
    patch({ areas: r.areas?.map((entry) => entry.name === activeArea ? {
      ...entry,
      questions: entry.questions?.map((question, index) => index === selected ? { ...question, ...part } : question),
      ...(() => {
        const next = entry.questions?.map((question, index) => index === selected ? { ...question, ...part } : question);
        const counts = next ? pacQuestionTotals(next) : null;
        return counts ? { correct: counts.correct, omitted: counts.blank } : {};
      })(),
    } : entry) });
  }
  function openEssay(assessment: Assessment) {
    const existing = pendingEssay?.assessmentId === assessment.id ? pendingEssay : essays.find((entry) => entry.assessmentId === assessment.id || entry.id === assessment.essayId);
    const row: NumberedEssay = existing ? { ...existing, assessmentId: assessment.id } : {
      id: `simulado:${assessment.id}:redacao`, number: Math.max(data.essaySettings?.nextNumber ?? 1, ...essays.map((entry) => entry.number + 1)),
      assessmentId: assessment.id, date: assessment.date, theme: "", scores: null,
      feedback: competencies.map(() => ""), notes: "", errors: [],
    };
    setEssayDraft({ essay: row, corrected: essayTotal(row) !== null, grades: row.scores ?? competencies.map(() => null) });
  }
  function saveAssessment() {
    if (!r.name.trim() || !r.source.trim()) { setError("Informe o nome e a fonte da prova."); return; }
    if (r.areas?.some((entry) => entry.correct + entry.omitted > entry.total || entry.total < 0)) { setError("Acertos e omissões excedem o total da área."); return; }
    const next = { ...r, name: r.name.trim(), source: r.source.trim() };
    const entries: ErrorEntry[] = (next.areas ?? []).flatMap((a) => (a.questions ?? []).flatMap((question, index) => {
      if (question.outcome === "correct" && !question.saveToBank) return [];
      if (question.outcome === "blank" && !question.reason && !question.observation) return [];
      return [{
        id: `${next.id}:${a.name}:${index + 1}`, assessmentId: next.id, date: next.date,
        topicName: next.name, subjectName: a.name, area: a.name as ErrorEntry["area"],
        source: `Simulado · ${next.source}`, category: "A classificar" as const,
        questionContext: `Questão ${index + 1} · ${pacOutcomeLabels[question.outcome]}`,
        causeAnalysis: question.observation ?? "", correctionAction: "", resolved: false,
        pacQuestion: { number: index + 1, outcome: question.outcome, reason: question.reason },
      }];
    }));
    update((current) => {
      const old = current.errorBank.filter((entry) => entry.assessmentId === next.id);
      const oldById = new Map(old.map((entry) => [entry.id, entry]));
      return {
        ...current,
        assessments: [next, ...(current.assessments ?? []).filter((entry) => entry.id !== next.id)],
        ...(activePendingEssay ? {
          essays: [{ ...activePendingEssay, assessmentId: next.id, date: next.date, savedAt: new Date().toISOString() }, ...(current.essays ?? []).filter((essay) => essay.id !== activePendingEssay.id && essay.assessmentId !== next.id)],
          essaySettings: { ...current.essaySettings, nextNumber: Math.max(current.essaySettings?.nextNumber ?? 1, activePendingEssay.number + 1) },
        } : {}),
        errorBank: [...entries.map((entry) => ({ ...entry, ...(() => {
          const prior = oldById.get(entry.id);
          return prior ? { category: prior.category, causeAnalysis: prior.causeAnalysis || entry.causeAnalysis, correctionAction: prior.correctionAction, resolved: prior.resolved, flashcard: prior.flashcard } : {};
        })() })), ...current.errorBank.filter((entry) => entry.assessmentId !== next.id)],
      };
    });
    set(fresh()); setActiveArea(firstAreas[0]); setSelected(0); setPendingEssay(null); setError("");
    onSaved?.();
  }
  return <div className="assessment-workspace pac-board">
    <form className="assessment-form" onSubmit={(event) => { event.preventDefault(); saveAssessment(); }}>
      <h2>{data.assessments?.some((entry) => entry.id === r.id) ? "Editar simulado" : "Registrar simulado"}</h2>
      <div className="assessment-fields">
        <label>Nome da prova<input required value={r.name} onChange={(event) => patch({ name: event.target.value })} /></label>
        <label>Fonte da prova<input required value={r.source} onChange={(event) => patch({ source: event.target.value })} /></label>
        <label>Data de realização<input type="date" required max={dateKey()} value={r.date} onChange={(event) => patch({ date: event.target.value })} /></label>
        <label>Etapa<select value={r.day ?? "full"} onChange={(event) => changeDay(event.target.value as Assessment["day"])}>
          <option value="first">Primeiro dia</option><option value="second">Segundo dia</option><option value="full">Prova completa</option>
        </select></label>
      </div>
      <p className="assessment-hint">Registre cada questão com os mesmos critérios da Ascensão Cognitiva. Questões em branco sem motivo informado ficam fora do Banco de Erros.</p>
      {r.day !== "second" && <div className="assessment-essay-entry"><div><strong>Redação do primeiro dia</strong><p>Use o mesmo registro de Redações: tema, C1–C5, diagnóstico e critérios de correção.</p>{activePendingEssay && <small>Redação pronta para salvar com este simulado · <AnimatedValue value={essayTotal(activePendingEssay) ?? "Aguardando correção"} /> pontos</small>}</div><button type="button" className="button-secondary" onClick={() => openEssay(r)}>{activePendingEssay || r.essayId ? "Editar redação" : "Registrar redação"}</button></div>}
      <div className="assessment-area-tabs" role="tablist" aria-label="Áreas do ENEM">
        {r.areas?.map((entry) => <button type="button" role="tab" aria-selected={activeArea === entry.name} key={entry.name} onClick={() => { setActiveArea(entry.name); setSelected(0); }}>{entry.name}</button>)}
      </div>
      {area && <section className="assessment-area pac-log" key={area.name}>
        <header className="pac-log-heading"><div><h3><ClipboardCheck size={18} aria-hidden="true" /> Registro de {area.name}</h3><p><strong><AnimatedValue value={`${area.total - area.omitted}/${area.total}`} /></strong> respondidas</p></div><div className="pac-question-summary" aria-label="Resumo das respostas"><span data-outcome="correct"><Check size={14} /> <AnimatedValue value={area.correct} /> acertos</span><span data-outcome="wrong"><X size={14} /> <AnimatedValue value={area.total - area.correct - area.omitted} /> erros</span><span data-outcome="blank"><Minus size={14} /> <AnimatedValue value={area.omitted} /> em branco</span></div></header>
        <div className="assessment-fields">
          <label>Nota obtida (quando disponível)<input type="number" min="0" max="1000" step="any" value={area.score ?? ""} onChange={(event) => patch({ areas: r.areas?.map((entry) => entry.name === area.name ? { ...entry, score: event.target.value === "" ? undefined : Number(event.target.value) } : entry) })} /></label>
          <div className="assessment-target">Meta · <AnimatedValue value={scoreText(data.examGoals?.areaScores?.[area.name])} /> pontos · <AnimatedValue value={scoreText(data.examGoals?.areaCorrect?.[area.name])} /> acertos</div>
        </div>
        {!items && <div className="assessment-fields">
          {(["total", "correct", "omitted"] as const).map((key) => <label key={key}>{key === "total" ? "Total de questões" : key === "correct" ? "Acertos" : "Omissões"}<input type="number" min="0" value={area[key]} onChange={(event) => patch({ areas: r.areas?.map((entry) => entry.name === area.name ? { ...entry, [key]: Number(event.target.value) } : entry) })} /></label>)}
          <p className="assessment-hint">Registro anterior mantido. Os totais continuam editáveis.</p>
        </div>}
        {items && item && totals && <>
          <div className="assessment-question-grid pac-question-grid" role="group" aria-label={`Questões de ${area.name}`}>
            {items.map((question, index) => { const Icon = outcomeIcons[question.outcome]; return <button type="button" key={index} aria-pressed={selected === index} data-outcome={question.outcome} onClick={() => setSelected(index)}><span>{String(index + 1).padStart(2, "0")}</span><Icon size={13} aria-hidden="true" /></button>; })}
          </div>
          <div className="assessment-question-editor pac-question-editor">
            <div className="pac-question-editor-head"><h4>Questão {String(selected + 1).padStart(2, "0")}</h4><div className="pac-question-nav"><button type="button" className="pac-question-arrow" disabled={selected === 0} aria-label="Questão anterior" onClick={() => setSelected(selected - 1)}><ArrowLeft size={17} /></button><button type="button" className="pac-question-arrow" disabled={selected === items.length - 1} aria-label="Próxima questão" onClick={() => setSelected(selected + 1)}><ArrowRight size={17} /></button></div></div>
            <div className="pac-question-fields"><div className="pac-outcome-picker" role="group" aria-label="Resultado da questão">
              {pacOutcomes.map((outcome) => { const Icon = outcomeIcons[outcome]; return <button type="button" key={outcome} aria-pressed={item.outcome === outcome} data-outcome={outcome} onClick={() => { changeItem({ outcome, reason: undefined, saveToBank: undefined, observation: outcome === "correct" ? undefined : item.observation }); setNoteQuestion(null); }}><Icon size={15} /> {pacOutcomeLabels[outcome]}</button>; })}
            </div>
            <div className="pac-question-reasons" data-outcome={item.outcome}><div className="pac-reason-heading"><p className="pac-field-label" id="pac-reason-label">{item.outcome === "correct" ? "Por que acertou?" : item.outcome === "wrong" ? "Por que errou?" : "Por que ficou em branco?"}</p><p className="pac-log-hint" id="pac-reason-help">Toque num ponto ou arraste pela linha.</p></div><PacReasonRail key={`${area.name}:${selected}:${item.outcome}`} options={pacReasons[item.outcome]} value={item.reason} onSelect={(reason) => changeItem({ reason })} /></div>
            <div className="pac-question-notes">{item.outcome === "correct" ? <label className="pac-check"><input type="checkbox" checked={!!item.saveToBank} onChange={(event) => changeItem({ saveToBank: event.target.checked })} /> Guardar este acerto para revisão no Banco de Erros</label> : <><div className="pac-note-actions"><button type="button" className="pac-tool" onClick={() => setNoteQuestion(noteQuestion === `${activeArea}:${selected}` ? null : `${activeArea}:${selected}`)}><NotebookPen size={16} /> {item.observation?.trim() ? "Editar observação" : "Adicionar observação"}</button><p className="pac-log-hint">Você pode registrar depois no Banco de Erros.</p></div>{noteQuestion === `${activeArea}:${selected}` && <label>Observação para revisão<textarea rows={2} value={item.observation ?? ""} onChange={(event) => changeItem({ observation: event.target.value })} /></label>}</>}</div>
            </div>
          </div>
        </>}
      </section>}
      <div className="assessment-fields">
        <label>Nota geral (quando disponível)<input type="number" min="0" max="1000" step="any" value={r.score || ""} onChange={(event) => patch({ score: Number(event.target.value) })} /></label>
        <label>Origem da nota<select value={r.origin ?? "Correção externa"} onChange={(event) => patch({ origin: event.target.value })}><option>Correção externa</option><option>Oficial</option><option>Estimativa</option></select></label>
      </div>
      <label>Diagnóstico e observações<textarea value={r.feedback ?? ""} onChange={(event) => patch({ feedback: event.target.value })} /></label>
      <p className="assessment-target">Meta geral · <AnimatedValue value={scoreText(data.targetScore)} /> pontos</p>
      {error && <p role="alert">{error}</p>}
      <div className="assessment-actions"><button className="button-primary" type="submit">Salvar simulado</button>{data.assessments?.some((entry) => entry.id === r.id) && <button type="button" className="button-secondary" onClick={() => { set(fresh()); setActiveArea(firstAreas[0]); }}>Cancelar edição</button>}</div>
    </form>
    {(data.assessments?.length ?? 0) > 0 && <section className="assessment-history"><h2>Provas registradas</h2>
      {(data.assessments ?? []).map((entry) => {
        const essay = essays.find((row) => row.assessmentId === entry.id || row.id === entry.essayId);
        return <article key={entry.id} className="assessment-record">
          <div><strong>{entry.name}</strong><span>{entry.source} · {displayDate(entry.date)} · {entry.day === "first" ? "Primeiro dia" : entry.day === "second" ? "Segundo dia" : "Prova completa"}</span></div>
          <strong><AnimatedValue value={entry.score ? `${scoreText(entry.score)} pts` : "Nota pendente"} /></strong>
          <div className="assessment-actions">
            {entry.day !== "second" && <button type="button" className="button-secondary" onClick={() => openEssay(entry)}>{essay ? "Editar redação" : "Registrar redação"}</button>}
            <button type="button" className="button-secondary" onClick={() => { set(entry); setActiveArea(entry.areas?.[0]?.name ?? firstAreas[0]); setSelected(0); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
            <button type="button" className="button-secondary" onClick={() => { if (!confirm("Excluir simulado, redação vinculada e erros registrados nesta prova?")) return; update((current) => ({ ...current, assessments: current.assessments?.filter((row) => row.id !== entry.id), essays: current.essays?.filter((row) => row.assessmentId !== entry.id), errorBank: current.errorBank.filter((row) => row.assessmentId !== entry.id) })); }}>Excluir</button>
          </div>
        </article>;
      })}
    </section>}
    {essayDraft && <Modal title="Redação do simulado" onClose={() => setEssayDraft(undefined)} className="essay-modal">
      <EssayEditor draft={essayDraft} categories={essayCategoryList(data.essaySettings ?? {}, essays)} onChange={setEssayDraft} onSave={(essay) => {
        const assessmentId = essay.assessmentId ?? essay.id.split(":")[1];
        if (!data.assessments?.some((entry) => entry.id === assessmentId)) {
          setPendingEssay(essay);
          patch({ essayId: essay.id });
          setEssayDraft(undefined);
          return;
        }
        update((current) => ({ ...current,
          essays: [{ ...essay, assessmentId, savedAt: new Date().toISOString() }, ...(current.essays ?? []).filter((row) => row.id !== essay.id && row.assessmentId !== assessmentId)],
          assessments: current.assessments?.map((row) => row.id === assessmentId ? { ...row, essayId: essay.id } : row),
          essaySettings: { ...current.essaySettings, nextNumber: Math.max(current.essaySettings?.nextNumber ?? 1, essay.number + 1) },
        })); setEssayDraft(undefined);
      }} onReport={(essay, grades) => setReport(essayReport([essay], essayCategoryList(data.essaySettings ?? {}, essays), null, grades))} />
    </Modal>}
    {report && <Modal title="Relatório da redação" onClose={() => setReport("")}><pre className="assessment-report">{report}</pre><button className="button-secondary" type="button" onClick={() => navigator.clipboard.writeText(report)}>Copiar relatório</button></Modal>}
  </div>;
}
