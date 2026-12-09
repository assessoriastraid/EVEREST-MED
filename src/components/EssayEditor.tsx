import { useState } from "react";
import { ArrowLeft, ArrowRight, FileText, Save } from "lucide-react";
import {
  competencies, essayLabel, essayParts, essayScores, feedbackFields, partKeys, type EssayCategory,
  type EssayError, type EssayPart, type NumberedEssay,
} from "../utils/essays";
import { dateKey } from "../utils/dates";
import { AnimatedValue } from "./ui/AnimatedValue";

export type EssayEditorDraft = { essay: NumberedEssay; corrected: boolean; grades: (number | null)[] };

type Scope = { competence: number; part?: never } | { part: EssayPart; competence?: never };
const belongs = (error: EssayError, scope: Scope) => scope.competence != null ? error.competence === scope.competence : error.part === scope.part;

export function EssayEditor({ draft, categories, onChange, onSave, onReport }: {
  draft: EssayEditorDraft;
  categories: EssayCategory[];
  onChange: (draft: EssayEditorDraft) => void;
  onSave: (essay: NumberedEssay) => void;
  onReport: (essay: NumberedEssay, grades?: (number | null)[]) => void;
}) {
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState(0);
  const [error, setError] = useState("");
  const { essay, corrected, grades } = draft;
  const errors = essay.errors ?? [];
  const tabs = corrected ? ["Dados", "Competências", "Estrutura", "Feedback"] : ["Dados", "Feedback"];
  const total = grades.reduce<number>((sum, grade) => sum + (grade ?? 0), 0);
  const allGrades = grades.every((grade): grade is number => grade != null);
  const useLegacy = essay.legacyTotal != null && grades.every((grade) => grade == null);
  const change = (patch: Partial<EssayEditorDraft>) => { setError(""); onChange({ ...draft, ...patch }); };
  const updateEssay = (patch: Partial<NumberedEssay>) => change({ essay: { ...essay, ...patch } });
  const changeStep = (index: number) => { setStep(index); setFocus(0); };

  function materialize(reportOnly: boolean) {
    if (!reportOnly && (!essay.theme.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(essay.date) || essay.date < "1900-01-01" || essay.date > dateKey())) {
      setError("Preencha o tema e uma data de realização válida.");
      changeStep(0);
      return;
    }
    if (!reportOnly && corrected && !allGrades && !useLegacy) {
      setError("Selecione as cinco pontuações antes de salvar a correção.");
      changeStep(1);
      return;
    }
    const result: NumberedEssay = {
      ...essay, theme: essay.theme.trim() || "Sem tema informado",
      scores: corrected && allGrades ? grades : null,
      legacyTotal: corrected && useLegacy ? essay.legacyTotal : undefined,
    };
    if (reportOnly) onReport(result, corrected && !allGrades && !useLegacy ? grades : undefined);
    else onSave(result);
  }

  function updateOccurrence(id: string, patch: Partial<EssayError>) {
    updateEssay({ errors: errors.map((item) => item.id === id ? { ...item, ...patch } : item) });
  }

  function toggleCategory(categoryId: string, scope: Scope) {
    const selected = errors.filter((item) => item.categoryId === categoryId && belongs(item, scope));
    const withinCompetence = scope.competence != null;
    if (selected.length) {
      const ids = new Set(selected.map((item) => item.id));
      updateEssay({ errors: errors.flatMap((item) => {
        if (!ids.has(item.id)) return [item];
        if (withinCompetence && item.part) return [{ ...item, competence: undefined }];
        if (!withinCompetence && item.competence != null) return [{ ...item, part: undefined }];
        return [];
      }) });
      return;
    }
    const existing = errors.find((item) => item.categoryId === categoryId && (withinCompetence ? item.competence == null : !item.part));
    if (existing) updateOccurrence(existing.id, scope);
    else updateEssay({ errors: [...errors, { id: crypto.randomUUID(), categoryId, ...scope }] });
  }

  function renderCategories(scope: Scope) {
    const selected = errors.filter((item) => belongs(item, scope));
    const isCompetence = scope.competence != null;
    const suggested = categories.filter((entry) => !entry.competences && !entry.parts ||
      (isCompetence ? entry.competences?.includes(scope.competence) : entry.parts?.includes(scope.part)));
    function options(options: EssayCategory[]) {
      return <div className="essay-error-options">{options.map((item) => <label key={item.id}>
        <input type="checkbox" checked={selected.some((entry) => entry.categoryId === item.id)} onChange={() => toggleCategory(item.id, scope)} />
        {item.label}
      </label>)}</div>;
    }
    return <>
      <h4>Categorias de erro</h4>
      {options(suggested)}
      <details><summary>Outras categorias</summary>{options(categories.filter((item) => !suggested.includes(item)))}</details>
      {!!selected.length && <ul className="essay-error-links">{selected.map((item) => (
        <li key={item.id}>
          <strong>{categories.find((entry) => entry.id === item.categoryId)?.label ?? item.categoryId}</strong>
          {isCompetence ? <label>Relacionar à parte<select value={item.part ?? ""} onChange={(event) => updateOccurrence(item.id, { part: event.target.value as EssayPart || undefined })}>
            <option value="">Parte não informada</option>
            {partKeys.map((part) => <option key={part} value={part}>{essayParts[part]}</option>)}
          </select></label> : <label>Relacionar à competência<select value={item.competence ?? ""} onChange={(event) =>
            updateOccurrence(item.id, { competence: event.target.value === "" ? undefined : Number(event.target.value) })}>
            <option value="">Competência não informada</option>
            {competencies.map((entry, index) => <option key={entry.title} value={index}>C{index + 1} · {entry.title}</option>)}
          </select></label>}
        </li>
      ))}</ul>}
    </>;
  }

  return (
    <form className="essay-editor" onSubmit={(event) => { event.preventDefault(); materialize(false); }} noValidate>
      <header className="essay-editor-header">
        <div><strong>{essayLabel(essay)}</strong><span>Nota total</span></div>
        <output aria-live="polite"><AnimatedValue value={corrected ? useLegacy ? essay.legacyTotal ?? "—" : total : "—"} /> <small>/ 1.000</small></output>
      </header>
      <div className="essay-tabs" role="group" aria-label="Seções do registro">
        {tabs.map((tab, index) => <button type="button" key={tab} aria-pressed={step === index} onClick={() => changeStep(index)}>{tab}</button>)}
      </div>
      <div className="essay-editor-body">
        {step === 0 && <div className="essay-fields">
          <label className="essay-span-all">Título ou tema<input value={essay.theme} required onChange={(event) => updateEssay({ theme: event.target.value })} /></label>
          <label>Data de realização<input type="date" min="1900-01-01" max={dateKey()} required value={essay.date} onChange={(event) => updateEssay({ date: event.target.value })} /></label>
          <label>Status<select value={corrected ? "corrected" : "pending"} onChange={(event) => change({ corrected: event.target.value === "corrected" })}>
            <option value="pending">Aguardando correção</option><option value="corrected">Corrigida</option>
          </select></label>
        </div>}
        {corrected && step === 1 && <>
          <div className="essay-tabs" role="group" aria-label="Selecionar competência">
            {competencies.map((entry, index) => <button key={entry.title} type="button" aria-pressed={index === focus} onClick={() => setFocus(index)}>
              C{index + 1}{grades[index] != null ? ` · ${grades[index]}` : ""}
            </button>)}
          </div>
          <div className="essay-editor-section">
            <h3>C{focus + 1} · {competencies[focus].title}</h3>
            <p>{competencies[focus].description}</p>
            <label>Pontuação<select value={grades[focus] ?? ""} onChange={(event) =>
              change({ grades: grades.map((value, index) => index === focus ? event.target.value === "" ? null : Number(event.target.value) : value) })}>
              <option value="">Selecione</option>
              {!essayScores.includes(grades[focus] ?? 0) && <option value={grades[focus]!}>{grades[focus]} · nota anterior</option>}
              {essayScores.map((score) => <option key={score}>{score}</option>)}
            </select></label>
            <label>Justificativa da pontuação<textarea rows={3} value={essay.feedback[focus] ?? ""} onChange={(event) =>
              updateEssay({ feedback: essay.feedback.map((value, index) => index === focus ? event.target.value : value) })} /></label>
            {renderCategories({ competence: focus })}
          </div>
        </>}
        {corrected && step === 2 && <>
          <div className="essay-tabs" role="group" aria-label="Selecionar parte da redação">
            {partKeys.map((part, index) => <button key={part} type="button" aria-pressed={index === focus} onClick={() => setFocus(index)}>
              {part === "d1" || part === "d2" ? part.toUpperCase() : essayParts[part]}
            </button>)}
          </div>
          <div className="essay-editor-section">
            <h3>{essayParts[partKeys[focus]]}</h3>
            <label>Observações<textarea rows={3} value={essay.partNotes?.[partKeys[focus]] ?? ""} onChange={(event) =>
              updateEssay({ partNotes: { ...essay.partNotes, [partKeys[focus]]: event.target.value } })} /></label>
            {renderCategories({ part: partKeys[focus] })}
          </div>
        </>}
        {step === tabs.length - 1 && step !== 0 && <div className="essay-fields">
          {Object.entries(feedbackFields).map(([key, label]) => <label key={key} className={key === "notes" ? "essay-span-all" : undefined}>{label}
            <textarea rows={4} value={essay[key as keyof typeof feedbackFields] ?? ""} onChange={(event) => updateEssay({ [key]: event.target.value })} />
          </label>)}
          {errors.filter((item) => item.competence == null && !item.part).map((item) => <div className="essay-span-all essay-fields" key={item.id}>
            <strong className="essay-span-all">{categories.find((entry) => entry.id === item.categoryId)?.label ?? item.categoryId}</strong>
            <label>Relacionar à competência<select value={item.competence ?? ""} onChange={(event) => {
              if (event.target.value !== "") updateOccurrence(item.id, { competence: Number(event.target.value) });
            }}>
              <option value="">Competência não informada</option>
              {competencies.map((entry, index) => <option key={entry.title} value={index}>C{index + 1} · {entry.title}</option>)}
            </select></label>
            <label>Relacionar à parte<select value={item.part ?? ""} onChange={(event) => {
              if (event.target.value) updateOccurrence(item.id, { part: event.target.value as EssayPart });
            }}>
              <option value="">Parte não informada</option>
              {partKeys.map((part) => <option key={part} value={part}>{essayParts[part]}</option>)}
            </select></label>
          </div>)}
        </div>}
      </div>
      {error && <p role="alert" className="essay-message">{error}</p>}
      <footer className="essay-editor-footer">
        <div className="essay-actions">
          {step > 0 && <button type="button" className="button-secondary" onClick={() => changeStep(step - 1)}><ArrowLeft size={15} /> Voltar</button>}
          {step + 1 < tabs.length && <button type="button" className="button-secondary" onClick={() => changeStep(step + 1)}>Próximo <ArrowRight size={15} /></button>}
        </div>
        <div className="essay-actions">
          <button type="button" className="button-secondary" onClick={() => materialize(true)}><FileText size={16} /> Gerar relatório</button>
          <button type="submit" className="button-primary"><Save size={16} /> Salvar redação</button>
        </div>
      </footer>
    </form>
  );
}
