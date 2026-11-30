import { useState } from "react";
import { Check, ClipboardCheck, Minus, X } from "lucide-react";
import { pacStages, type PacStageInput } from "../utils/pac";
import {
  blankPacQuestions, pacOutcomeLabels, pacOutcomes, pacQuestionTotals, pacReasons, validatePacItems,
  type PacQuestionItem,
} from "../utils/pacQuestions";

const outcomeIcons = { correct: Check, wrong: X, blank: Minus };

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

  return (
    <form className="pac-log" id="pac-stage-log" tabIndex={-1} onSubmit={(event) => {
      event.preventDefault();
      onConfirm(input);
    }}>
      {items && item && totals ? (
        <>
          <header className="pac-log-heading">
            <h3><ClipboardCheck size={18} aria-hidden="true" /> Registro da etapa</h3>
            <span>{totals.answered}/{goal} respondidas</span>
          </header>
          <div className="pac-question-summary" aria-label="Resumo das respostas">
            <span data-outcome="correct"><Check size={14} aria-hidden="true" /> {totals.correct} {totals.correct === 1 ? "acerto" : "acertos"}</span>
            <span data-outcome="wrong"><X size={14} aria-hidden="true" /> {totals.wrong} {totals.wrong === 1 ? "erro" : "erros"}</span>
            <span data-outcome="blank"><Minus size={14} aria-hidden="true" /> {totals.blank} em branco</span>
          </div>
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
              <strong>Questão {String(selected + 1).padStart(2, "0")}</strong>
              <button type="button" className="pac-next-question" disabled={selected + 1 >= goal} onClick={() => setSelected(selected + 1)}>
                Próxima questão
              </button>
            </div>
            <div className="pac-outcome-picker" role="group" aria-label="Resultado da questão selecionada">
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
            <div>
              <p className="pac-field-label">
                {item.outcome === "correct" ? "Por que acertou?" : item.outcome === "wrong" ? "Por que errou?" : "Por que ficou em branco?"}
              </p>
              <div className="pac-reason-picker" role="group" aria-label="Motivo da questão selecionada">
                {pacReasons[item.outcome].map((reason) => (
                  <button key={reason} type="button" aria-pressed={item.reason === reason}
                    onClick={() => changeItem({ reason: item.reason === reason ? undefined : reason })}>{reason}</button>
                ))}
              </div>
            </div>
            <label>
              Observação da questão (opcional)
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
          <p className="pac-log-hint">Erros e questões em branco vão para o Banco de Erros. Você também pode completar os motivos e as observações por lá.</p>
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
      {step === 4 && (
        <label className="pac-check">
          <input type="checkbox" checked={Boolean(input.validationRules)}
            onChange={(event) => change({ ...input, validationRules: event.target.checked })} />
          Usei questões inéditas e resolvi sem consulta
        </label>
      )}
      <button type="submit" className="pac-primary">
        {step === 4 ? "Ver resultado da validação" : goal ? "Salvar e avançar" : "Prosseguir"}
      </button>
    </form>
  );
}
