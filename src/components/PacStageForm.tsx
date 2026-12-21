import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Minus, NotebookPen, X } from "lucide-react";
import { pacStages, type PacStageInput } from "../utils/pac";
import {
  blankPacQuestions, pacOutcomeLabels, pacOutcomes, pacQuestionTotals, pacReasons, validatePacItems,
  type PacQuestionItem,
} from "../utils/pacQuestions";
import { PacReasonRail } from "./PacReasonRail";
import { AnimatedValue } from "./ui/AnimatedValue";

const outcomeIcons = { correct: Check, wrong: X, blank: Minus };
const reasonPrompts = { correct: "Por que acertou?", wrong: "Por que errou?", blank: "Por que ficou em branco?" };

const inputKey = (id: string, step: number) => `everwesty:pac-input:${id}:${step}`;

export function savedPacInput(id: string, step: number): PacStageInput | undefined {
  try {
    const raw = sessionStorage.getItem(inputKey(id, step));
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function clearPacInput(id: string, step: number) {
  try {
    sessionStorage.removeItem(inputKey(id, step));
  } catch {
    // This cache is optional. Confirmed records are saved with the journey.
  }
}

/** Shared question register used by the PAC method and general mock exams. */
export function PacQuestionRegister({ items, onChange, heading = "Registro da etapa" }: {
  items: PacQuestionItem[];
  onChange: (items: PacQuestionItem[]) => void;
  heading?: string;
}) {
  const [selectedIndex, setSelected] = useState(0);
  const [noteQuestion, setNoteQuestion] = useState<number | null>(null);
  const goal = items.length;
  const selected = Math.min(selectedIndex, Math.max(0, goal - 1));
  const item = items[selected];
  const noteOpen = selected === noteQuestion;
  const totals = pacQuestionTotals(items);
  function changeItem(patch: Partial<PacQuestionItem>) {
    onChange(items.map((question, index) => index === selected ? { ...question, ...patch } : question));
  }
  if (!item) return null;
  return (
    <>
          <header className="pac-log-heading">
            <div>
              <h3><ClipboardCheck size={18} aria-hidden="true" /> {heading}</h3>
              <p><strong><AnimatedValue value={`${totals.answered}/${goal}`} /></strong> respondidas</p>
            </div>
            <div className="pac-question-summary" aria-label="Resumo das respostas">
              <span data-outcome="correct"><Check size={14} aria-hidden="true" /> <AnimatedValue value={totals.correct} /> {totals.correct === 1 ? "acerto" : "acertos"}</span>
              <span data-outcome="wrong"><X size={14} aria-hidden="true" /> <AnimatedValue value={totals.wrong} /> {totals.wrong === 1 ? "erro" : "erros"}</span>
              <span data-outcome="blank"><Minus size={14} aria-hidden="true" /> <AnimatedValue value={totals.blank} /> em branco</span>
            </div>
          </header>
          <div className="pac-question-grid" role="group" aria-label="Selecionar questão">
            {items.map((question, index) => {
              const Icon = outcomeIcons[question.outcome];
              return (
                <button key={index} type="button" aria-pressed={index === selected} data-outcome={question.outcome}
                  aria-label={`Questão ${index + 1}, ${pacOutcomeLabels[question.outcome]}`}
                  onClick={() => setSelected(index)}>
                  <span>{String(index + 1).padStart(2, "0")}</span><Icon size={13} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <div className="pac-question-editor">
            <div className="pac-question-editor-head">
              <h4 aria-live="polite">Questão {String(selected + 1).padStart(2, "0")}</h4>
              <div className="pac-question-nav" role="group" aria-label="Navegar entre questões">
                <button type="button" className="pac-question-arrow" aria-label="Questão anterior"
                  disabled={selected === 0} onClick={() => setSelected(selected - 1)}><ArrowLeft size={17} aria-hidden="true" /></button>
                <button type="button" className="pac-question-arrow" aria-label="Próxima questão"
                  disabled={selected + 1 >= goal} onClick={() => setSelected(selected + 1)}><ArrowRight size={17} aria-hidden="true" /></button>
              </div>
            </div>
            <div className="pac-question-fields">
              <div className="pac-outcome-picker" role="group" aria-label="Resultado da questão">
                {pacOutcomes.map((outcome) => {
                  const Icon = outcomeIcons[outcome];
                  return (
                    <button key={outcome} type="button" aria-pressed={item.outcome === outcome} data-outcome={outcome}
                      onClick={() => {
                        if (item.outcome === outcome) return;
                        changeItem({ outcome, reason: undefined, saveToBank: undefined,
                          observation: outcome === "correct" ? undefined : item.observation });
                        if (outcome === "correct") setNoteQuestion(null);
                      }}>
                      <Icon size={15} aria-hidden="true" /> {pacOutcomeLabels[outcome]}
                    </button>
                  );
                })}
              </div>
              <div className="pac-question-reasons">
                <div className="pac-reason-heading">
                  <p className="pac-field-label" id="pac-reason-label">{reasonPrompts[item.outcome]}</p>
                  <p className="pac-log-hint" id="pac-reason-help">Toque num ponto ou arraste pela linha.</p>
                </div>
                <PacReasonRail key={`${selected}:${item.outcome}`} options={pacReasons[item.outcome]} value={item.reason}
                  onSelect={(reason) => changeItem({ reason })} />
              </div>
              <div className="pac-question-notes">
                {item.outcome === "correct" ? (
                  <label className="pac-check">
                    <input type="checkbox" checked={Boolean(item.saveToBank)}
                      onChange={(event) => changeItem({ saveToBank: event.target.checked })} />
                    Guardar este acerto para revisão no Banco de Erros
                  </label>
                ) : (
                  <>
                    <div className="pac-note-actions">
                      <button type="button" className="pac-tool" aria-expanded={noteOpen} aria-controls="pac-review-note"
                        onClick={() => setNoteQuestion(noteOpen ? null : selected)}>
                        <NotebookPen size={16} aria-hidden="true" />
                        {noteOpen ? "Recolher observação" : item.observation?.trim() ? "Editar observação" : "Adicionar observação"}
                      </button>
                      <p className="pac-log-hint">Você pode registrar depois no Banco de Erros.</p>
                    </div>
                    <div id="pac-review-note" hidden={!noteOpen}>
                      <label>Observação para revisão
                        <textarea value={item.observation ?? ""} rows={2} maxLength={1000}
                          placeholder="O que você quer revisar nesta questão?"
                          onChange={(event) => changeItem({ observation: event.target.value })} />
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
  );
}

export function PacStageForm({ id, step, initialInput, onConfirm }: {
  id: string;
  step: number;
  initialInput?: PacStageInput;
  onConfirm: (input: PacStageInput) => void;
}) {
  const goal = pacStages[step].goal;
  const [input, setInput] = useState<PacStageInput>(() => {
    const saved = savedPacInput(id, step) ?? initialInput;
    if (!goal) return saved ?? { notes: "" };
    if (saved && !saved.items && saved.questions?.answered) return saved;
    return { ...saved, notes: saved?.notes ?? "", items: validatePacItems(saved?.items, goal) ?? blankPacQuestions(goal) };
  });
  const change = (next: PacStageInput) => {
    setInput(next);
    try {
      sessionStorage.setItem(inputKey(id, step), JSON.stringify(next));
    } catch {
      // The form remains available in memory.
    }
  };
  const items = input.items;

  return (
    <form className="pac-log" id="pac-stage-log" tabIndex={-1} onSubmit={(event) => {
      event.preventDefault();
      onConfirm(input);
    }}>
      {items?.length ? (
        <PacQuestionRegister items={items} onChange={(items) => change({ ...input, items })} />
      ) : goal > 0 && input.questions && (
        <div className="pac-legacy-log">
          <h3>Registro da etapa</h3>
          <p>Rascunho anterior com <AnimatedValue value={input.questions.answered} /> respondidas e <AnimatedValue value={input.questions.correct} /> acertos.</p>
          <button type="button" className="pac-secondary" onClick={() => change({ ...input, questions: undefined, items: blankPacQuestions(goal) })}>
            Refazer questão por questão
          </button>
        </div>
      )}
      <div className="pac-log-footer">
        {step === 4 ? (
          <label className="pac-check">
            <input type="checkbox" checked={Boolean(input.validationRules)}
              onChange={(event) => change({ ...input, validationRules: event.target.checked })} />
            Usei questões inéditas e resolvi sem consulta
          </label>
        ) : null}
        <button type="submit" className="pac-primary">
          {step === 4 ? "Ver resultado da validação" : goal ? "Salvar e avançar" : "Prosseguir"}
        </button>
      </div>
    </form>
  );
}
