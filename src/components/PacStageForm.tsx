import { useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, GripVertical, Minus, X } from "lucide-react";
import { pacStages, type PacStageInput } from "../utils/pac";
import {
  blankPacQuestions, pacOutcomeLabels, pacOutcomes, pacQuestionTotals, pacReasons, validatePacItems,
  type PacQuestionItem,
} from "../utils/pacQuestions";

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

export function PacStageForm({ id, step, initialInput, onConfirm }: {
  id: string;
  step: number;
  initialInput?: PacStageInput;
  onConfirm: (input: PacStageInput) => void;
}) {
  const goal = pacStages[step].goal;
  const [selected, setSelected] = useState(0);
  const dropTarget = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; reason: string; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{ reason: string; x: number; y: number; over: boolean } | null>(null);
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
  const item = items?.[selected];
  const totals = items ? pacQuestionTotals(items) : undefined;
  function changeItem(patch: Partial<PacQuestionItem>) {
    if (!items) return;
    change({ ...input, items: items.map((question, index) => index === selected ? { ...question, ...patch } : question) });
  }

  function overDropTarget(x: number, y: number) {
    const bounds = dropTarget.current?.getBoundingClientRect();
    return !!bounds && x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, reason: string) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (!(event.target instanceof Element) || !event.target.closest(".pac-reason-grip")) return;
    const { pointerId: id, clientX: x, clientY: y } = event;
    event.currentTarget.setPointerCapture(id);
    pointer.current = { id, reason, x, y, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current;
    if (start?.id !== event.pointerId) return;
    const { clientX: x, clientY: y } = event;
    if (!start.moved && Math.hypot(x - start.x, y - start.y) < 8) return;
    start.moved = true;
    setDrag({ reason: start.reason, x, y, over: overDropTarget(x, y) });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current;
    if (start?.id !== event.pointerId) return;
    pointer.current = null;
    setDrag(null);
    suppressClick.current = start.moved;
    if (event.type === "pointerup" && start.moved && overDropTarget(event.clientX, event.clientY)) {
      changeItem({ reason: start.reason });
    }
  }

  return (
    <form className="pac-log" id="pac-stage-log" tabIndex={-1} onSubmit={(event) => {
      event.preventDefault();
      onConfirm(input);
    }}>
      {items && item && totals ? (
        <>
          <header className="pac-log-heading">
            <div>
              <h3><ClipboardCheck size={18} aria-hidden="true" /> Registro da etapa</h3>
              <p><strong>{totals.answered}/{goal}</strong> respondidas</p>
            </div>
            <div className="pac-question-summary" aria-label="Resumo das respostas">
              <span data-outcome="correct"><Check size={14} aria-hidden="true" /> {totals.correct} {totals.correct === 1 ? "acerto" : "acertos"}</span>
              <span data-outcome="wrong"><X size={14} aria-hidden="true" /> {totals.wrong} {totals.wrong === 1 ? "erro" : "erros"}</span>
              <span data-outcome="blank"><Minus size={14} aria-hidden="true" /> {totals.blank} em branco</span>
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
              <div className="pac-question-outcomes">
                <p className="pac-field-label" id="pac-outcome-label">Resultado</p>
                <div className="pac-outcome-picker" role="group" aria-labelledby="pac-outcome-label">
                  {pacOutcomes.map((outcome) => {
                    const Icon = outcomeIcons[outcome];
                    return (
                      <button key={outcome} type="button" aria-pressed={item.outcome === outcome} data-outcome={outcome}
                        onClick={() => { if (item.outcome !== outcome) changeItem({ outcome, reason: undefined, saveToBank: undefined }); }}>
                        <Icon size={15} aria-hidden="true" /> {pacOutcomeLabels[outcome]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="pac-question-reasons" data-outcome={item.outcome}>
                <div className="pac-reason-heading">
                  <div>
                    <p className="pac-field-label" id="pac-reason-label">{reasonPrompts[item.outcome]}</p>
                    <p className="pac-log-hint">Toque em um motivo ou arraste pelo ícone.</p>
                  </div>
                  <div ref={dropTarget} className="pac-reason-drop" data-selected={!!item.reason} data-over={drag?.over ?? false} role="status">
                    {item.reason && <Check size={16} aria-hidden="true" />}
                    {item.reason ?? "Solte um motivo aqui"}
                  </div>
                </div>
                <div className="pac-reason-picker" role="group" aria-labelledby="pac-reason-label">
                  {pacReasons[item.outcome].map((reason) => (
                    <button key={reason} type="button" aria-pressed={item.reason === reason} data-dragging={drag?.reason === reason}
                      onPointerDown={(event) => startDrag(event, reason)} onPointerMove={moveDrag}
                      onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
                      onClick={(event) => {
                        if (event.detail > 0 && suppressClick.current) return;
                        changeItem({ reason: item.reason === reason ? undefined : reason });
                      }}>
                      <span className="pac-reason-grip" aria-hidden="true"><GripVertical size={17} /></span>
                      <span>{reason}</span>
                      {item.reason === reason && <Check size={16} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="pac-question-notes">
                <label>
                  Observação (opcional)
                  <textarea value={item.observation ?? ""} rows={2} maxLength={1000}
                    placeholder="O que vale lembrar na revisão?"
                    onChange={(event) => changeItem({ observation: event.target.value })} />
                </label>
                {item.outcome === "correct" && (
                  <label className="pac-check">
                    <input type="checkbox" checked={Boolean(item.saveToBank)}
                      onChange={(event) => changeItem({ saveToBank: event.target.checked })} />
                    Guardar este acerto para revisão no Banco de Erros
                  </label>
                )}
              </div>
            </div>
          </div>
          {drag && createPortal(
            <span className="pac-reason-ghost" aria-hidden="true" style={{ left: drag.x, top: drag.y }}>{drag.reason}</span>,
            document.body,
          )}
        </>
      ) : goal > 0 && input.questions && (
        <div className="pac-legacy-log">
          <h3>Registro da etapa</h3>
          <p>Rascunho anterior com {input.questions.answered} respondidas e {input.questions.correct} acertos.</p>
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
        ) : items && <p className="pac-log-hint">Você também pode adicionar observações no Banco de Erros.</p>}
        <button type="submit" className="pac-primary">
          {step === 4 ? "Ver resultado da validação" : goal ? "Salvar e avançar" : "Prosseguir"}
        </button>
      </div>
    </form>
  );
}
