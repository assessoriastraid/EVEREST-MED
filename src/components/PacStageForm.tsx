import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { pacStages, type PacStageInput } from "../utils/pac";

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
  const [input, setInput] = useState<PacStageInput>(() =>
    savedPacInput(id, step) ?? initialInput ?? {
      notes: "",
      questions: goal ? { answered: 0, correct: 0 } : undefined,
      sendErrors: Boolean(goal),
    },
  );
  const change = (next: PacStageInput) => {
    setInput(next);
    try {
      sessionStorage.setItem(inputKey(id, step), JSON.stringify(next));
    } catch {
      // The form remains available in memory.
    }
  };
  const questions = input.questions ?? { answered: 0, correct: 0 };
  const errors = questions.answered - questions.correct;
  const omissions = goal - questions.answered;
  return (
    <form className="pac-log" id="pac-stage-log" tabIndex={-1} onSubmit={(event) => {
      event.preventDefault();
      if (step === 1 && !input.notes.trim()) return;
      onConfirm(input);
    }}>
      <h3><ClipboardCheck size={19} aria-hidden="true" /> Registro da etapa</h3>
      {goal > 0 && (
        <div className="pac-question-fields">
          <label>
            Questões respondidas
            <input type="number" min={0} max={goal} required value={questions.answered}
              onChange={(event) => {
                const answered = Math.max(0, Math.min(goal, Number(event.target.value)));
                change({ ...input, questions: { answered, correct: Math.min(questions.correct, answered) } });
              }} />
          </label>
          <label>
            Acertos
            <input type="number" min={0} max={questions.answered} required value={questions.correct}
              onChange={(event) => {
                const correct = Math.max(0, Math.min(questions.answered, Number(event.target.value)));
                change({ ...input, questions: { ...questions, correct } });
              }} />
          </label>
          <div><span>Erros</span><output aria-label="Erros">{errors}</output></div>
          <div><span>Questões não respondidas</span><output aria-label="Questões não respondidas">{omissions}</output></div>
        </div>
      )}
      {step !== 0 && (
        <label>
          {step === 1 ? "Explique com suas próprias palavras" : "Observações"}
          <textarea value={input.notes} required={step === 1} rows={3}
            placeholder={step === 1 ? "Como você explicaria isso a alguém que está começando?" : "Quais conceitos ou tipos de questão exigiram mais atenção?"}
            onChange={(event) => change({ ...input, notes: event.target.value })} />
        </label>
      )}
      {errors > 0 && (
        <label className="pac-check">
          <input type="checkbox" checked={Boolean(input.sendErrors)}
            onChange={(event) => change({ ...input, sendErrors: event.target.checked })} />
          Encaminhar os erros e as observações ao Banco de Erros
        </label>
      )}
      {step === 4 && (
        <label className="pac-check">
          <input type="checkbox" checked={Boolean(input.validationRules)}
            onChange={(event) => change({ ...input, validationRules: event.target.checked })} />
          Usei questões inéditas e resolvi sem consulta
        </label>
      )}
      <button type="submit" className="pac-primary" disabled={step === 1 && !input.notes.trim()}>
        {step === 4 ? "Ver resultado da validação" : "Confirmar e avançar"}
      </button>
    </form>
  );
}
