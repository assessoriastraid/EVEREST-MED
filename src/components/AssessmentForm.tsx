import { useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { ErrorEntry } from "../types";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { competencies, essayCategoryList, essayReport, essayTotal, numberedEssays, plannedEssayCount, type NumberedEssay } from "../utils/essays";
import { blankPacQuestions, pacOutcomeLabels, pacOutcomes, pacQuestionTotals, pacReasons, type PacQuestionItem } from "../utils/pacQuestions";
import { PacReasonRail } from "./PacReasonRail";
import { EssayEditor, type EssayEditorDraft } from "./EssayEditor";
import { Modal } from "./ui/WorkspaceUI";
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

export function AssessmentForm({ data, update }: { data: StudyData; update: Update }) {
  const fresh = (): Assessment => ({ id: crypto.randomUUID(), name: "", source: "", date: dateKey(), score: 0, unit: "Pontos ENEM", day: "first", type: "Simulado", origin: "Correção externa", areas: firstAreas.map(newArea) });
  const [r, set] = useState<Assessment>(fresh);
  const [activeArea, setActiveArea] = useState(firstAreas[0]);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const [essayDraft, setEssayDraft] = useState<EssayEditorDraft>();
  const [report, setReport] = useState("");
  const essays = numberedEssays(data.essays);
  const mockTarget = plannedEssayCount(data.plan, { weekly: data.examGoals?.mockWeekly, monthly: data.examGoals?.mockMonthly }) ?? data.examGoals?.mockCount;
  const patch = (part: Partial<Assessment>) => set((current) => ({ ...current, ...part }));
  const area = r.areas?.find((item) => item.name === activeArea);
  const items = area?.questions;
  const item = items?.[selected];
  const totals = items ? pacQuestionTotals(items) : undefined;
  function changeDay(day: Assessment["day"]) {
    patch({ day, areas: areasFor(day).map((name) => r.areas?.find((item) => item.name === name) ?? newArea(name)), essayId: day === "second" ? undefined : r.essayId });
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
    const existing = essays.find((entry) => entry.assessmentId === assessment.id || entry.id === assessment.essayId);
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
        errorBank: [...entries.map((entry) => ({ ...entry, ...(() => {
          const prior = oldById.get(entry.id);
          return prior ? { category: prior.category, causeAnalysis: prior.causeAnalysis || entry.causeAnalysis, correctionAction: prior.correctionAction, resolved: prior.resolved, flashcard: prior.flashcard } : {};
        })() })), ...current.errorBank.filter((entry) => entry.assessmentId !== next.id)],
      };
    });
    set(fresh()); setActiveArea(firstAreas[0]); setSelected(0); setError("");
  }
  return <div className="assessment-workspace">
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
      <div className="assessment-area-tabs" role="tablist" aria-label="Áreas do ENEM">
        {r.areas?.map((entry) => <button type="button" role="tab" aria-selected={activeArea === entry.name} key={entry.name} onClick={() => { setActiveArea(entry.name); setSelected(0); }}>{entry.name}</button>)}
      </div>
      {area && <section className="assessment-area" key={area.name}>
        <header><h3>{area.name}</h3><div className="assessment-totals"><span>{area.correct} acertos</span><span>{area.total - area.correct - area.omitted} erros</span><span>{area.omitted} em branco</span></div></header>
        <div className="assessment-fields">
          <label>Nota obtida (quando disponível)<input type="number" min="0" max="1000" step="any" value={area.score ?? ""} onChange={(event) => patch({ areas: r.areas?.map((entry) => entry.name === area.name ? { ...entry, score: event.target.value === "" ? undefined : Number(event.target.value) } : entry) })} /></label>
          <div className="assessment-target">Meta · {scoreText(data.examGoals?.areaScores?.[area.name])} pontos · {scoreText(data.examGoals?.areaCorrect?.[area.name])} acertos</div>
        </div>
        {!items && <div className="assessment-fields">
          {(["total", "correct", "omitted"] as const).map((key) => <label key={key}>{key === "total" ? "Total de questões" : key === "correct" ? "Acertos" : "Omissões"}<input type="number" min="0" value={area[key]} onChange={(event) => patch({ areas: r.areas?.map((entry) => entry.name === area.name ? { ...entry, [key]: Number(event.target.value) } : entry) })} /></label>)}
          <p className="assessment-hint">Registro anterior mantido. Os totais continuam editáveis.</p>
        </div>}
        {items && item && totals && <>
          <div className="assessment-question-grid" role="group" aria-label={`Questões de ${area.name}`}>
            {items.map((question, index) => <button type="button" key={index} aria-pressed={selected === index} data-outcome={question.outcome} onClick={() => setSelected(index)}>{String(index + 1).padStart(2, "0")}</button>)}
          </div>
          <div className="assessment-question-editor">
            <h4>Questão {String(selected + 1).padStart(2, "0")}</h4>
            <div className="assessment-outcomes" role="group" aria-label="Resultado da questão">
              {pacOutcomes.map((outcome) => <button type="button" key={outcome} aria-pressed={item.outcome === outcome} data-outcome={outcome} onClick={() => changeItem({ outcome, reason: undefined, saveToBank: undefined })}>{pacOutcomeLabels[outcome]}</button>)}
            </div>
            <p id="pac-reason-label">{item.outcome === "correct" ? "Por que acertou?" : item.outcome === "wrong" ? "Por que errou?" : "Por que ficou em branco?"}</p>
            <p id="pac-reason-help" className="assessment-hint">Toque no motivo correspondente.</p>
            <PacReasonRail key={`${area.name}:${selected}:${item.outcome}`} options={pacReasons[item.outcome]} value={item.reason} onSelect={(reason) => changeItem({ reason })} />
            <label>Observação para revisão<textarea rows={2} value={item.observation ?? ""} onChange={(event) => changeItem({ observation: event.target.value })} /></label>
            {item.outcome === "correct" && <label className="assessment-check"><input type="checkbox" checked={!!item.saveToBank} onChange={(event) => changeItem({ saveToBank: event.target.checked })} /> Guardar acerto para revisão</label>}
            <div className="assessment-question-nav"><button type="button" disabled={selected === 0} onClick={() => setSelected(selected - 1)}>Anterior</button><button type="button" disabled={selected === items.length - 1} onClick={() => setSelected(selected + 1)}>Próxima</button></div>
          </div>
        </>}
      </section>}
      <div className="assessment-fields">
        <label>Nota geral (quando disponível)<input type="number" min="0" max="1000" step="any" value={r.score || ""} onChange={(event) => patch({ score: Number(event.target.value) })} /></label>
        <label>Origem da nota<select value={r.origin ?? "Correção externa"} onChange={(event) => patch({ origin: event.target.value })}><option>Correção externa</option><option>Oficial</option><option>Estimativa</option></select></label>
      </div>
      <label>Diagnóstico e observações<textarea value={r.feedback ?? ""} onChange={(event) => patch({ feedback: event.target.value })} /></label>
      <p className="assessment-target">Meta geral · {scoreText(data.targetScore)} pontos</p>
      {error && <p role="alert">{error}</p>}
      <div className="assessment-actions"><button className="button-primary" type="submit">Salvar simulado</button>{data.assessments?.some((entry) => entry.id === r.id) && <button type="button" className="button-secondary" onClick={() => { set(fresh()); setActiveArea(firstAreas[0]); }}>Cancelar edição</button>}</div>
    </form>
    <section className="assessment-history"><h2>Histórico de simulados</h2>
      <p>{data.assessments?.length ?? 0}{mockTarget != null ? ` de ${mockTarget}` : ""} registrados</p>
      {(data.assessments ?? []).map((entry) => {
        const essay = essays.find((row) => row.assessmentId === entry.id || row.id === entry.essayId);
        return <article key={entry.id} className="assessment-record">
          <div><strong>{entry.name}</strong><span>{entry.source} · {displayDate(entry.date)} · {entry.day === "first" ? "Primeiro dia" : entry.day === "second" ? "Segundo dia" : "Prova completa"}</span></div>
          <strong>{entry.score ? `${scoreText(entry.score)} pts` : "Nota pendente"}</strong>
          <div className="assessment-actions">
            {entry.day !== "second" && <button type="button" className="button-secondary" onClick={() => openEssay(entry)}>{essay ? "Editar redação" : "Registrar redação"}</button>}
            <button type="button" className="button-secondary" onClick={() => { set(entry); setActiveArea(entry.areas?.[0]?.name ?? firstAreas[0]); setSelected(0); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
            <button type="button" className="button-secondary" onClick={() => { if (!confirm("Excluir simulado, redação vinculada e erros registrados nesta prova?")) return; update((current) => ({ ...current, assessments: current.assessments?.filter((row) => row.id !== entry.id), essays: current.essays?.filter((row) => row.assessmentId !== entry.id), errorBank: current.errorBank.filter((row) => row.assessmentId !== entry.id) })); }}>Excluir</button>
          </div>
        </article>;
      })}
    </section>
    {essayDraft && <Modal title="Redação do simulado" onClose={() => setEssayDraft(undefined)} className="essay-modal">
      <EssayEditor draft={essayDraft} categories={essayCategoryList(data.essaySettings ?? {}, essays)} onChange={setEssayDraft} onSave={(essay) => {
        const assessmentId = essay.assessmentId ?? essay.id.split(":")[1];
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
