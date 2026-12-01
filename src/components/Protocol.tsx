import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  BookOpen, Check, CircleAlert, Focus, Maximize2, PauseOctagon, Play, RotateCcw,
  ScanLine, ShieldCheck, SkipForward, Swords, Trash2, Workflow,
} from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { ErrorEntry, FiveStepSession } from "../types";
import { displayDate } from "../utils/dates";
import {
  currentPacDraft, pacAttempt, pacClock, pacContent, pacDuration, pacStages, pacValidation,
  type PacAction, type PacStageInput,
} from "../utils/pac";
import { Modal } from "./ui/WorkspaceUI";
import { clearPacInput, PacStageForm, savedPacInput } from "./PacStageForm";
import { PacResultCharts, pacReport } from "./PacResultCharts";
import { pacOutcomeLabels, pacReasonCounts } from "../utils/pacQuestions";
import "./pac.css";

export type Update = (fn: (data: StudyData) => StudyData) => void;

const icons = [BookOpen, Workflow, ScanLine, Focus, ShieldCheck];
const stageNumber = (index: number) => String(index + 1).padStart(2, "0");
const timerText = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
const percent = (correct: number, answered: number | undefined) =>
  answered ? `${(100 * correct / answered).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—";
const resultText = (session: FiveStepSession) => session.interrupted
  ? "Ciclo interrompido"
  : session.passedValidation ? "Validação alcançada" : "Validação não alcançada";

function Progression({ step, state, interrupted }: {
  step: number;
  state: "ready" | "running" | "recording";
  interrupted?: number;
}) {
  return (
    <ol className="pac-progression" aria-label="Etapas do protocolo">
      {pacStages.map((stage, index) => {
        const status = index === interrupted ? "interrupted"
          : index < step ? "done" : index === step ? state : "future";
        const label = {
          interrupted: "Interrompida", done: "Concluída", ready: "Aguardando início",
          running: "Em execução", recording: "Aguardando registro", future: "Aguardando vez",
        }[status];
        const Icon = status === "done" ? Check : status === "interrupted" ? PauseOctagon : icons[index];
        return (
          <li key={stage.name} data-state={status} aria-current={index === step ? "step" : undefined}>
            <span className="pac-step-mark"><Icon size={17} aria-hidden="true" /></span>
            <div><span>{stage.name}</span><small>{label}</small></div>
          </li>
        );
      })}
    </ol>
  );
}

function TimerFace({ phase, remaining, duration }: {
  phase: ReturnType<typeof pacClock>["phase"];
  remaining: number;
  duration: number;
}) {
  return (
    <div className="pac-clock" data-phase={phase} data-ending={phase === "running" && remaining <= 15}
      style={{ "--pac-remaining": `${Math.min(100, 100 * remaining / duration)}%` } as CSSProperties}>
      <div className="pac-clock-inner">
        <span className="pac-clock-status" role="status">
          {phase === "ready" ? "Aguardando PLAY" : phase === "running" ? "Em execução" : "Registro pendente"}
        </span>
        <strong role="timer">{timerText(remaining)}</strong>
        <span>Tempo restante</span>
      </div>
    </div>
  );
}

function Result({ session, attempt, errorBank, onRetry, onClose }: {
  session: FiveStepSession;
  attempt: number;
  errorBank: ErrorEntry[];
  onRetry?: () => void;
  onClose: () => void;
}) {
  const answered = session.answered?.reduce((total, value) => total + value, 0);
  const correct = session.step3Correct + session.step4Correct + session.step5Correct;
  const report = pacReport(session, errorBank);
  const validationAnswered = session.answered?.[2];
  const metrics = [
    ["Tempo líquido investido", session.elapsedSeconds == null ? "—" : timerText(session.elapsedSeconds), "neutral"],
    ["Questões respondidas", answered ?? "—", "neutral"],
    ["Acertos", correct, "correct"],
    ["Erros", answered == null ? "—" : Math.max(0, answered - correct), "wrong"],
    ["Aproveitamento geral", percent(correct, answered), "neutral"],
    ["Aproveitamento na validação", percent(session.step5Correct, validationAnswered), validationAnswered ? (session.passedValidation ? "correct" : "wrong") : "neutral"],
  ] as const;
  const passed = session.passedValidation;
  const ResultIcon = passed ? ShieldCheck : CircleAlert;
  return (
    <section className="pac-result" data-passed={passed} aria-labelledby="pac-result-title">
      <ResultIcon size={42} strokeWidth={1.4} aria-hidden="true" />
      <span className="pac-kicker">Tentativa {attempt} · {displayDate(session.date)}</span>
      <h2 id="pac-result-title" tabIndex={-1}>
        {session.interrupted ? resultText(session) : <>Validação <em>{passed ? "alcançada" : "não alcançada"}</em></>}
      </h2>
      <p className="pac-result-topic">
        {session.pac?.subjectName && <span>{session.pac.subjectName} · </span>}
        {session.topicName}
      </p>
      <dl className="pac-result-metrics">
        {metrics.map(([label, value, tone]) => <div key={label} data-outcome={tone}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {session.interrupted ? <p>Motivo da interrupção · {session.interrupted}</p> : session.pac && (
        <ul className="pac-criteria" aria-label="Critérios de validação">
          {pacValidation(session.pac.stages[4]).map((criterion) => (
            <li key={criterion.label} data-met={criterion.passed}>
              {criterion.passed ? <Check size={16} aria-hidden="true" /> : <CircleAlert size={16} aria-hidden="true" />}
              {criterion.label}<span>{criterion.passed ? "Atingido" : "Pendente"}</span>
            </li>
          ))}
        </ul>
      )}
      <PacResultCharts report={report} answered={answered} correct={correct}
        validationAnswered={validationAnswered} validationCorrect={session.step5Correct} />
      {!passed && !session.interrupted && <p>Use os primeiros 20 minutos da próxima tentativa para corrigir as dificuldades identificadas.</p>}
      {!!session.pac?.stages.length && (
        <details className="pac-attempt-log">
          <summary>Registros das etapas</summary>
          <ol>
            {report.map(({ record, name, totals, items }) => record && (
              <li key={name}>
                <strong>{name} · {timerText(record.elapsed)}</strong>
                {totals && (
                  <span>
                    {totals.answered} respondidas · {totals.correct} acertos · {totals.wrong} erros · {totals.blank} em branco
                  </span>
                )}
                {record.notes && <p>{record.notes}</p>}
                {items && (
                  <details>
                    <summary>Ver questões</summary>
                    <ol className="pac-question-history">
                      {items.map((item, index) => (
                        <li key={index} data-outcome={item.outcome}>
                          <strong>Questão {index + 1} · {pacOutcomeLabels[item.outcome]}</strong>
                          {item.reason && <span>{item.reason}</span>}
                          {item.observation && <p>{item.observation}</p>}
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
      <div className="pac-actions">
        {onRetry && <button type="button" className="pac-primary" onClick={onRetry}><RotateCcw size={17} aria-hidden="true" /> Iniciar nova tentativa</button>}
        <button type="button" className="pac-secondary" onClick={onClose}>Escolher conteúdo</button>
      </div>
    </section>
  );
}

export function Protocol({ data, objective, selected, dispatch }: {
  data: StudyData;
  objective: string;
  selected: string | null;
  dispatch: (action: PacAction) => void;
}) {
  const choices = useMemo(() => pacContent(data), [data.topics, data.pillarsData]);
  const [choiceKey, setChoiceKey] = useState(() => choices.find((entry) => entry.topic.id === selected)?.key ?? "");
  const [resultId, setResultId] = useState("");
  const [timerExpanded, setTimerExpanded] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FiveStepSession>();
  const [interruptOpen, setInterruptOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [now, setNow] = useState(Date.now);
  const contentRef = useRef<HTMLDivElement>(null);
  const focusAfterAdvance = useRef(false);
  const draft = currentPacDraft(data);
  const chosen = choices.find((entry) => entry.key === choiceKey) ?? choices[0];
  const active = draft ? choices.find((entry) => entry.topic.id === draft.topicId) : chosen;
  const result = !draft ? data.fiveStepSessions.find((session) => session.id === resultId) : undefined;
  const step = draft?.records.length ?? 0;
  const stage = pacStages[step];
  const { phase, elapsed, remaining, finishedOnTime } = pacClock(draft, Math.max(now, draft?.clock?.startedAt ?? 0));
  const reviewingQuestions = phase === "recording" && stage.goal > 0;
  const priorSeconds = draft?.records.reduce((sum, record) => sum + record.elapsed, 0) ?? 0;
  const lastFailed = active && data.fiveStepSessions.find((session) => session.topicId === active.topic.id && !session.interrupted);
  const recovery = step === 3 ? draft?.records[2] : undefined;
  const recoveryReasons = recovery?.items ? pacReasonCounts(recovery.items, "wrong") : [];
  const startedAt = draft?.clock?.startedAt;
  const finishedAt = draft?.clock?.finishedAt;

  useEffect(() => {
    if (startedAt == null || finishedAt != null) return;
    const deadline = startedAt + stage.seconds * 1000;
    let interval: ReturnType<typeof setInterval> | undefined;
    const refresh = () => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (timestamp >= deadline && interval != null) clearInterval(interval);
    };
    refresh();
    if (Date.now() < deadline) interval = setInterval(refresh, 200);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      if (interval != null) clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [startedAt, finishedAt, stage.seconds]);

  useEffect(() => {
    if (result || focusAfterAdvance.current) {
      focusAfterAdvance.current = false;
      contentRef.current?.scrollIntoView({ block: "start" });
      contentRef.current?.querySelector<HTMLElement>(result ? "h2" : ".pac-play")?.focus({ preventScroll: true });
    }
  }, [result?.id, step]);

  const subject = chosen?.topic.subjectName ?? "";
  const subjects = [...new Set(choices.map((entry) => entry.topic.subjectName))];
  const subjectChoices = choices.filter((entry) => entry.topic.subjectName === subject);
  const pillars = [...new Map(subjectChoices.map((entry) => [entry.topic.level, entry.pillar]))];
  const subpillars = subjectChoices.filter((entry) => entry.topic.level === chosen?.topic.level);

  function play() {
    if (!active && !draft) return;
    const at = Date.now();
    setNow(at);
    dispatch({
      type: "play",
      id: draft?.id ?? crypto.randomUUID(),
      step,
      at,
      topic: active ? { ...active.topic, id: active.topic.id ?? crypto.randomUUID() } : undefined,
    });
  }

  function confirm(input: PacStageInput) {
    if (!draft) return;
    focusAfterAdvance.current = true;
    if (step === 4) setResultId(draft.id);
    else if (active) setChoiceKey(active.key);
    dispatch({ type: "confirm", id: draft.id, step, at: Date.now(), input, reviewIntervals: [...(data.reviewIntervals ?? [7, 30])] });
    clearPacInput(draft.id, step);
  }

  function openStageLog() {
    setTimerExpanded(false);
    requestAnimationFrame(() => {
      const form = document.getElementById("pac-stage-log");
      form?.scrollIntoView({ block: "start" });
      form?.focus({ preventScroll: true });
    });
  }

  function completeFeynman() {
    if (draft) confirm(savedPacInput(draft.id, step) ?? draft.pendingInput ?? { notes: "" });
  }

  function finishStage() {
    if (!draft) return;
    const at = Date.now();
    setNow(at);
    dispatch({ type: "finish", id: draft.id, step, at });
    if (step === 1) {
      completeFeynman();
      return;
    }
    openStageLog();
  }

  function interrupt() {
    if (!draft || !reason.trim()) return;
    if (active) setChoiceKey(active.key);
    setResultId(draft.id);
    dispatch({
      type: "interrupt", id: draft.id, step, at: Date.now(), reason,
      input: phase === "recording" ? savedPacInput(draft.id, step) ?? draft.pendingInput : undefined,
    });
    clearPacInput(draft.id, step);
    setInterruptOpen(false);
    setReason("");
  }

  function selectFirst(predicate: (choice: NonNullable<typeof chosen>) => boolean) {
    setChoiceKey(choices.find(predicate)?.key ?? "");
  }

  const shownStep = result
    ? result.interrupted ? Math.max(0, (result.stageSeconds?.length ?? 1) - 1) : pacStages.length
    : step;
  const retryTarget = result && choices.find((entry) => entry.topic.id === result.topicId);
  const attemptNumber = result
    ? result.pac?.attempt ?? Math.max(1, data.fiveStepSessions.filter((item) => item.topicId === result.topicId).reverse().findIndex((item) => item.id === result.id) + 1)
    : draft?.attempt ?? (active?.topic.id ? pacAttempt(data.fiveStepSessions, active.topic.id) : 1);
  const timerActions = (
    <div className="pac-timer-controls">
      <div className="pac-actions">
        {phase === "ready" && (
          <button type="button" className="pac-primary pac-play" disabled={!active && !draft} onClick={play}>
            <Play size={19} fill="currentColor" aria-hidden="true" /> PLAY
          </button>
        )}
        {phase === "running" && draft && (
          <button type="button" className="pac-primary" onClick={finishStage}>
            {step === 4 ? <Check size={18} aria-hidden="true" /> : <SkipForward size={18} aria-hidden="true" />}
            {step === 4 ? "Terminei o exercício" : step === 1 ? "Prosseguir" : "Avançar etapa"}
          </button>
        )}
        {phase === "recording" && !reviewingQuestions && (step === 1 ? (
          <button type="button" className="pac-primary" onClick={completeFeynman}>Prosseguir</button>
        ) : (
          <button type="button" className="pac-timer-jump pac-primary" onClick={openStageLog}>Ver registro</button>
        ))}
      </div>
      <div className="pac-timer-tools">
        <button type="button" className="pac-tool" onClick={() => setTimerExpanded(true)}>
          <Maximize2 size={16} aria-hidden="true" /> Ampliar timer
        </button>
        {draft && (
          <button type="button" className="pac-tool" onClick={() => setInterruptOpen(true)}>
            <PauseOctagon size={16} aria-hidden="true" /> Interromper
          </button>
        )}
      </div>
    </div>
  );
  return (
    <div className="pac-board">
      <header className="pac-hero">
        <div>
          <span className="pac-kicker">EVERWESTY · {objective}</span>
          <h1>Ascensão <em>Cognitiva</em></h1>
          <p>Protocolo de Ascensão Cognitiva</p>
        </div>
        <div className="pac-identity"><Swords size={25} strokeWidth={1.35} aria-hidden="true" /><strong>PAC</strong><span>70 min · 40 questões</span></div>
      </header>

      <Progression step={shownStep} state={phase} interrupted={result?.interrupted ? shownStep : undefined} />

      <div ref={contentRef} className="pac-content">
        {result ? (
          <Result session={result} attempt={attemptNumber} errorBank={data.errorBank} onClose={() => setResultId("")}
            onRetry={retryTarget && !result.passedValidation ? () => {
              setChoiceKey(retryTarget.key);
              focusAfterAdvance.current = true;
              setResultId("");
            } : undefined} />
        ) : (
          <section className="pac-workbench" aria-label="Execução do protocolo" data-phase={phase} data-reviewing={reviewingQuestions || undefined}>
            <div className="pac-timer-pane" inert={timerExpanded || undefined}>
              <div className="pac-timer-heading">
                <span className="pac-kicker">Etapa {stageNumber(step)} / 05</span>
                <h2>{stage.name}</h2>
              </div>
              {reviewingQuestions ? (
                <span className="pac-review-time">Tempo restante <strong role="timer">{timerText(remaining)}</strong></span>
              ) : <TimerFace phase={phase} remaining={remaining} duration={stage.seconds} />}
              {timerActions}
            </div>

            <div className="pac-instructions" key={step}>
              <div className="pac-topic">
                <span className="pac-kicker">Tentativa {attemptNumber}</span>
                {!draft && chosen ? (
                  <div className="pac-selectors">
                    <label>Matéria
                      <select value={subject} onChange={(event) => selectFirst((entry) => entry.topic.subjectName === event.target.value)}>
                        {subjects.map((name) => <option key={name}>{name}</option>)}
                      </select>
                    </label>
                    <label>Pilar
                      <select value={chosen.topic.level} onChange={(event) => selectFirst((entry) => entry.topic.subjectName === subject && entry.topic.level === Number(event.target.value))}>
                        {pillars.map(([level, name]) => <option key={level} value={level}>{name}</option>)}
                      </select>
                    </label>
                    <label>Subpilar
                      <select value={chosen.key} onChange={(event) => setChoiceKey(event.target.value)}>
                        {subpillars.map((entry) => <option key={entry.key} value={entry.key}>{entry.topic.name}</option>)}
                      </select>
                    </label>
                  </div>
                ) : draft ? (
                  <>
                    <h3>{active?.topic.name ?? "Conteúdo arquivado"}</h3>
                    {active && (
                      <dl className="pac-context">
                        <div><dt>Matéria</dt><dd>{active.topic.subjectName}</dd></div>
                        <div><dt>Pilar</dt><dd>{active.pillar}</dd></div>
                      </dl>
                    )}
                    {selected && selected !== draft.topicId && (
                      <p>Conclua ou interrompa esta tentativa para trocar de subpilar.</p>
                    )}
                  </>
                ) : <p>Adicione um subpilar em Pilares para iniciar o PAC.</p>}
              </div>
              {phase !== "recording" && <div className="pac-objective">
                <h3>{stage.objective}</h3>
                <p>{stage.instructions}</p>
                {step === 0 && lastFailed && !lastFailed.passedValidation && (
                  <p className="pac-callout">Retome as dificuldades da tentativa anterior durante a Aquisição.</p>
                )}
                {recovery?.questions && (
                  <div className="pac-callout">
                    <strong>Diagnóstico · {recovery.questions.answered - recovery.questions.correct} erros</strong>
                    {recovery.notes && <p>{recovery.notes}</p>}
                    {recoveryReasons.length > 0 && <p>{recoveryReasons.map(({ label, count }) => `${label} (${count})`).join(" · ")}</p>}
                  </div>
                )}
              </div>}
              <div className="pac-total">
                <span>Tempo líquido acumulado <strong>{timerText(priorSeconds + elapsed)}</strong></span>
                <progress value={step} max={5} aria-label="Etapas concluídas" />
                <small>{step} de 5 etapas concluídas</small>
              </div>
              {phase === "recording" && draft && step === 0 && (
                <PacStageForm key={`${draft.id}:${step}`} id={draft.id} step={step} initialInput={draft.pendingInput} onConfirm={confirm} />
              )}
            </div>
            {reviewingQuestions && draft && (
              <div className="pac-review-pane">
                {step === 4 && !finishedOnTime && <p className="pac-callout">O prazo da validação terminou. Registre o que conseguiu resolver.</p>}
                <PacStageForm key={`${draft.id}:${step}`} id={draft.id} step={step} initialInput={draft.pendingInput} onConfirm={confirm} />
              </div>
            )}
          </section>
        )}
      </div>

      <section className="pac-history" aria-labelledby="pac-history-title">
        <h2 id="pac-history-title">Histórico de tentativas</h2>
        {data.fiveStepSessions.length === 0 ? <p>Seus ciclos registrados aparecem aqui.</p> : (
          <ul>
            {data.fiveStepSessions.map((session) => (
              <li key={session.id}>
                <div><strong>{session.topicName}</strong><span>{displayDate(session.date)} · {resultText(session)}</span></div>
                <div className="pac-history-actions">
                  <button type="button" className="pac-secondary" disabled={!!draft || resultId === session.id} onClick={() => {
                    setResultId(session.id);
                    contentRef.current?.scrollIntoView({ block: "start" });
                  }}>Ver resultado</button>
                  <button type="button" className="pac-secondary" aria-label={`Excluir tentativa de ${session.topicName}`}
                    onClick={() => setDeleteTarget(session)}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {timerExpanded && !result && (
        <Modal title="Timer ampliado" className="pac-timer-modal" onClose={() => setTimerExpanded(false)}>
          <strong className="pac-focus-time" role="timer">{timerText(remaining)}</strong>
        </Modal>
      )}
      {deleteTarget && (
        <Modal title="Excluir tentativa" onClose={() => setDeleteTarget(undefined)}>
          <div className="pac-confirm-delete">
            <p><strong>{deleteTarget.topicName}</strong> · {displayDate(deleteTarget.date)}</p>
            <p>As questões do ciclo, as revisões previstas e os indicadores serão atualizados. Os erros encaminhados ficam no Banco de Erros.</p>
            <div className="form-actions">
              <button type="button" className="button-secondary" onClick={() => setDeleteTarget(undefined)}>Cancelar</button>
              <button type="button" className="button-primary" onClick={() => {
                dispatch({ type: "delete-session", id: deleteTarget.id, at: Date.now() });
                if (resultId === deleteTarget.id) setResultId("");
                setDeleteTarget(undefined);
              }}>Excluir tentativa</button>
            </div>
          </div>
        </Modal>
      )}
      {interruptOpen && draft && (
        <Modal title="Interromper esta tentativa" onClose={() => setInterruptOpen(false)}>
          <form className="pac-log" onSubmit={(event) => { event.preventDefault(); interrupt(); }}>
            <p>O tempo e as etapas concluídas ficarão no histórico.</p>
            <label>Motivo da interrupção<input value={reason} onChange={(event) => setReason(event.target.value)} required /></label>
            <button type="submit" className="pac-primary" disabled={!reason.trim()}>Registrar interrupção</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
