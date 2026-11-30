import { useEffect, useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { FiveStepSession } from "../types";
import { dateKey } from "../utils/dates";
export type ProtocolDraft = {
  id: string;
  topicId: string;
  step: number;
  started: number;
  stageStart: number;
  durations: number[];
  times: number[];
  notes: string;
  answered: number[];
  correct: number[];
  strict: boolean;
  threshold?: number;
};
const labels = [
  "Aquisição",
  "Compreensão",
  "Diagnóstico",
  "Recuperação",
  "Validação",
];
const prompts = [
  "Estude o conteúdo com seus materiais.",
  "Explique o que aprendeu com suas palavras.",
  "Registre as 10 questões de diagnóstico.",
  "Trabalhe nas dificuldades com 10 questões direcionadas.",
  "Resolva 20 questões inéditas sem consulta.",
];
export type Update = (fn: (d: StudyData) => StudyData) => void;
export function Protocol({
  data,
  update,
  selected,
}: {
  data: StudyData;
  update: Update;
  selected: string | null;
}) {
  const d = data.methodDraft;
  const [id, setId] = useState(selected ?? data.topics[0]?.id ?? "");
  const [strict, setStrict] = useState(true);
  const [now, setNow] = useState(Date.now);
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (!d) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [d?.id]);
  const begin = () => {
    if (!id) return;
    const t = Date.now();
    setNow(t);
    update((c) =>
      c.methodDraft
        ? c
        : {
            ...c,
            methodDraft: {
              id: crypto.randomUUID(),
              topicId: id,
              step: 0,
              started: t,
              stageStart: t,
              durations: [1, 2, 3, 4, 5].map((k) => data.stepDurations[k]),
              times: [],
              notes: "",
              answered: [0, 0, 0],
              correct: [0, 0, 0],
              threshold: data.threshold ?? 0.8,
              strict,
            },
          },
    );
  };
  const change = (patch: Partial<ProtocolDraft>) =>
    update((c) =>
      c.methodDraft?.id === d?.id
        ? { ...c, methodDraft: { ...d!, ...patch } }
        : c,
    );
  const advance = (interrupted?: string) =>
    update((c) => {
      const x = c.methodDraft;
      if (!x || x.id !== d?.id || x.step !== d.step) return c;
      const stamp = Date.now(),
        elapsed = Math.max(0, Math.floor((stamp - x.stageStart) / 1000)),
        times = [...x.times, elapsed];
      if (!interrupted && x.step < 4)
        return {
          ...c,
          methodDraft: { ...x, times, stageStart: stamp, step: x.step + 1 },
        };
      const topic = c.topics.find((t) => t.id === x.topicId);
      if (!topic) return c;
      const passed =
        !interrupted &&
        x.correct[2] / 20 >= (x.threshold ?? 0.8) &&
        (!x.strict || (x.answered[2] === 20 && elapsed <= x.durations[4]));
      const date = dateKey(),
        session: FiveStepSession = {
          id: x.id,
          date,
          topicId: topic.id,
          topicName: topic.name,
          passedValidation: passed,
          recordedAt: stamp,
          reviewIntervals: [...(data.reviewIntervals ?? [7, 30])],
          elapsedSeconds: times.reduce((a, b) => a + b, 0),
          stageSeconds: times,
          answered: x.answered,
          step3Correct: x.correct[0],
          step4Correct: x.correct[1],
          step5Correct: x.correct[2],
          feynmanNotes: x.notes,
          interrupted,
          ...{
            parameters: {
              strict: x.strict,
              durations: x.durations,
              minimum: x.threshold ?? 0.8,
            },
          },
        };
      const count = x.answered.reduce((a, b) => a + b, 0),
        correct = x.correct.reduce((a, b) => a + b, 0);
      return {
        ...c,
        methodDraft: undefined,
        fiveStepSessions: [session, ...c.fiveStepSessions],
        topics: c.topics.map((t) =>
          t.id !== x.topicId
            ? t
            : {
                ...t,
                status: interrupted
                  ? t.status
                  : passed
                    ? "Dominado"
                    : "Estudando",
                lastStudyDate: date,
                feynmanExplanation: x.notes,
                questionsSolved: (t.questionsSolved || 0) + count,
                questionsCorrect: (t.questionsCorrect || 0) + correct,
              },
        ),
      };
    });
  const ix = (d?.step ?? 0) - 2,
    max = ix === 2 ? 20 : 10;
  const left = d
    ? Math.max(0, d.durations[d.step] - Math.floor((now - d.stageStart) / 1000))
    : 0;
  return (
    <section className="v1-panel">
      <span className="section-eyebrow">EVERESTY · MEDICINA</span>
      <h1>Ciclo de treinamento</h1>
      {!d ? (
        <>
          <label>
            Conteúdo
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {data.topics.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.subjectName} · {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={strict}
              onChange={(e) => setStrict(e.target.checked)}
            />{" "}
            Validação em modo rígido
          </label>
          <button disabled={!id} onClick={begin}>
            Iniciar treinamento
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            advance();
          }}
        >
          <small>
            Etapa {d.step + 1} de 5 ·{" "}
            {data.topics.find((t) => t.id === d.topicId)?.name}
          </small>
          <h2>{labels[d.step]}</h2>
          <p>{prompts[d.step]}</p>
          <strong className="clock-face">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </strong>
          {d.step === 1 && (
            <label>
              Autoexplicação
              <textarea
                required
                value={d.notes}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </label>
          )}
          {ix >= 0 && (
            <>
              {(["answered", "correct"] as const).map((key, i) => (
                <label key={key}>
                  {i ? "Acertos" : "Questões respondidas"}
                  <input
                    type="number"
                    min={0}
                    max={i ? d.answered[ix] : max}
                    required
                    value={d[key][ix]}
                    onChange={(e) =>
                      change({
                        [key]: d[key].map((v, j) =>
                          j === ix ? Number(e.target.value) : v,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <p>{max - d.answered[ix]} omissões</p>
            </>
          )}
          <button>
            {d.step === 4 ? "Validar conhecimento" : "Concluir etapa"}
          </button>
          <details>
            <summary>Interromper sessão</summary>
            <label>
              Motivo
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={!reason.trim()}
              onClick={() => {
                advance(reason.trim());
                setReason("");
              }}
            >
              Registrar interrupção
            </button>
          </details>
        </form>
      )}
      <h2>Histórico</h2>
      {!data.fiveStepSessions.length && <p>Nenhum ciclo registrado.</p>}
      {data.fiveStepSessions.map((s) => (
        <p key={s.id}>
          {s.date} · {s.topicName} ·{" "}
          {s.interrupted
            ? "Interrompido"
            : s.passedValidation
              ? "Validado"
              : "Reiniciar ciclo"}
        </p>
      ))}
    </section>
  );
}
