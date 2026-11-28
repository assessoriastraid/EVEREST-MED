import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Settings2,
  ArrowRight,
  Check,
} from "lucide-react";
import type { StudyTopic, FiveStepSession } from "../types";
import { dateKey } from "../utils/dates";
import { PageHeader, Metric, EmptyState } from "./ui/WorkspaceUI";
const steps = ["Teoria", "Explicação", "Aplicação", "Correção", "Validação"];
export function StudyMethodView({
  topics,
  preselectedTopicId,
  onCompleteSession,
  stepDurations,
  onOpenPreferences,
  onOpenSubjects,
}: {
  topics: StudyTopic[];
  preselectedTopicId?: string | null;
  onCompleteSession: (topic: StudyTopic, session: FiveStepSession) => void;
  stepDurations: Record<number, number>;
  onOpenPreferences: () => void;
  onOpenSubjects: () => void;
}) {
  const [topicId, setTopicId] = useState(
    preselectedTopicId ?? topics[0]?.id ?? "",
  );
  const [query, setQuery] = useState("");
  const [step, setStep] = useState(1);
  const [notes, setNotes] = useState("");
  const [scores, setScores] = useState<Record<number, string>>({
    3: "",
    4: "",
    5: "",
  });
  const [done, setDone] = useState(false);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(stepDurations[1] || 720);
  const deadline = useRef(0);
  const submitted = useRef(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/features", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((features) => {
        if (!controller.signal.aborted) setAiAvailable(features?.ai === true);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [feedback, setFeedback] = useState("");
  const topic = topics.find((t) => t.id === topicId) ?? topics[0];
  const filtered = topics.filter((t) =>
    `${t.name} ${t.subjectName}`.toLowerCase().includes(query.toLowerCase()),
  );
  const reset = () => {
    setStep(1);
    setNotes("");
    setScores({ 3: "", 4: "", 5: "" });
    setDone(false);
    setRunning(false);
    setRemaining(stepDurations[1] || 720);
    setFeedback("");
    submitted.current = false;
  };
  useEffect(() => {
    setRemaining(stepDurations[step] || 600);
    setRunning(false);
  }, [step, stepDurations]);
  useEffect(() => {
    if (!running) return;
    deadline.current = Date.now() + remaining * 1000;
    const tick = setInterval(() => {
      const left = Math.max(
        0,
        Math.ceil((deadline.current - Date.now()) / 1000),
      );
      setRemaining(left);
      if (!left) setRunning(false);
    }, 250);
    return () => clearInterval(tick);
  }, [running]);
  const validScore = (n: number) =>
    scores[n] !== "" &&
    Number.isInteger(Number(scores[n])) &&
    Number(scores[n]) >= 0 &&
    Number(scores[n]) <= (n === 5 ? 20 : 10);
  const canContinue =
    step === 2 ? notes.trim().length > 0 : step >= 3 ? validScore(step) : true;
  const evaluate = async () => {
    if (!topic || !notes.trim()) return;
    setAiLoading(true);
    setFeedback("");
    try {
      const response = await fetch("/api/ai-feynman-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicName: topic.name,
          feynmanExplanation: notes,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(result.error || "Não foi possível avaliar agora.");
      setFeedback(String(result.feedback || "Avaliação recebida."));
    } catch (e) {
      setFeedback(
        e instanceof Error ? e.message : "Não foi possível avaliar agora.",
      );
    } finally {
      setAiLoading(false);
    }
  };
  const finish = () => {
    if (!topic || submitted.current || ![3, 4, 5].every(validScore)) return;
    submitted.current = true;
    const passed = Number(scores[5]) >= 16;
    const level = passed
      ? Math.min(11, (topic.level || 1) + 1)
      : topic.level || 1;
    const updated: StudyTopic = {
      ...topic,
      level,
      status: passed ? (level === 11 ? "Dominado" : "Revisado") : "Estudando",
      questionsSolved: (topic.questionsSolved || 0) + 40,
      questionsCorrect:
        (topic.questionsCorrect || 0) +
        Number(scores[3]) +
        Number(scores[4]) +
        Number(scores[5]),
      lastStudyDate: dateKey(),
      feynmanExplanation: notes,
    };
    onCompleteSession(updated, {
      id: crypto.randomUUID(),
      topicId: topic.id,
      topicName: topic.name,
      date: dateKey(),
      feynmanNotes: notes,
      step3Correct: Number(scores[3]),
      step4Correct: Number(scores[4]),
      step5Correct: Number(scores[5]),
      passedValidation: passed,
      promotedLevel: level,
    });
    setRunning(false);
    setDone(true);
  };
  const time = `${Math.floor(remaining / 60)
    .toString()
    .padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;
  return (
    <div className="screen-stack">
      <PageHeader
        eyebrow="SESSÃO DE FOCO"
        title="Cinco passos até a validação"
        description="Estude a teoria, explique com suas palavras e confira o que ficou claro ao resolver questões."
        action={
          <button className="button-secondary" onClick={onOpenPreferences}>
            <Settings2 size={16} />
            Ajustar tempos
          </button>
        }
      />
      {!topic ? (
        <EmptyState
          title="Escolha seu primeiro conteúdo"
          action={
            <button className="button-primary" onClick={onOpenSubjects}>
              Ir para matérias
            </button>
          }
        >
          Você precisa de um assunto cadastrado para começar a sessão.
        </EmptyState>
      ) : done ? (
        <section className="session-complete surface-panel">
          <span className="completion-icon">
            <Check size={32} />
          </span>
          <h2>Sessão concluída</h2>
          <p>{topic.name}</p>
          <div className="metrics-grid three">
            <Metric label="Questões resolvidas" value="40" />
            <Metric label="Acertos na validação" value={`${scores[5]}/20`} />
            <Metric
              label="Resultado"
              value={Number(scores[5]) >= 16 ? "Aprovado" : "Revisar"}
            />
          </div>
          <p>
            {Number(scores[5]) >= 16
              ? "Você atingiu a meta de 80%. O progresso deste conteúdo foi atualizado."
              : "A validação ficou abaixo de 80%. Revise os pontos que ainda geraram dúvida e tente outra sessão."}
          </p>
          <button className="button-primary" onClick={reset}>
            Começar outra sessão
          </button>
        </section>
      ) : (
        <>
          <section className="surface-panel session-selection">
            <label>
              Buscar conteúdo
              <input
                type="search"
                placeholder="Nome do assunto ou da matéria"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              Conteúdo da sessão
              <select
                value={filtered.some((t) => t.id === topic.id) ? topic.id : ""}
                onChange={(e) => {
                  reset();
                  setTopicId(e.target.value);
                }}
              >
                {!filtered.length && (
                  <option value="">Nenhum conteúdo encontrado</option>
                )}
                {filtered.length > 0 &&
                  !filtered.some((t) => t.id === topic.id) && (
                    <option value="">Selecione um resultado</option>
                  )}
                {filtered.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.subjectName} · {t.name}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Selecionado:{" "}
              <strong>
                {topic.subjectName} · {topic.name}
              </strong>{" "}
              · Nível {topic.level || 1}
            </p>
          </section>
          <ol className="method-steps ascent-method" aria-label="Etapas da sessão">
            {steps.map((name, i) => (
              <li
                key={name}
                style={{ "--step-rise": `${i * 5}px` } as React.CSSProperties}
                className={
                  i + 1 === step ? "active" : i + 1 < step ? "completed" : ""
                }
                aria-current={i + 1 === step ? "step" : undefined}
              >
                <span>{i + 1 < step ? <Check size={15} /> : i + 1}</span>
                <strong>{name}</strong>
              </li>
            ))}
          </ol>
          <div className="session-layout">
            <section className="surface-panel session-work">
              <span className="section-eyebrow">ETAPA {step} DE 5</span>
              <h2>
                {steps[step - 1]} · {topic.name}
              </h2>
              {step === 1 && (
                <>
                  <p>
                    Estude a teoria deste assunto com seu material. Anote as
                    ideias principais e o que você ainda precisa entender.
                  </p>
                  <ul className="study-checklist">
                    <li>Entenda os conceitos antes de decorar fórmulas.</li>
                    <li>Observe um exemplo resolvido.</li>
                    <li>Separe as dúvidas para revisar depois.</li>
                  </ul>
                </>
              )}
              {step === 2 && (
                <>
                  <p>
                    Explique o assunto como se estivesse ensinando alguém. Isso
                    ajuda a perceber o que ainda não ficou claro.
                  </p>
                  <label>
                    Sua explicação
                    <textarea
                      rows={8}
                      placeholder="Escreva com suas palavras…"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </label>
                  {aiAvailable && (
                    <button
                      className="button-secondary"
                      disabled={!notes.trim() || aiLoading}
                      onClick={evaluate}
                    >
                      {aiLoading ? "Avaliando…" : "Pedir avaliação à IA"}
                    </button>
                  )}
                  {feedback && (
                    <p className="inline-feedback" role="status">
                      {feedback}
                    </p>
                  )}
                </>
              )}
              {step >= 3 && (
                <>
                  <p>
                    {step === 3
                      ? "Resolva dez questões sobre o assunto. Depois, registre quantas acertou."
                      : step === 4
                        ? "Revise os erros da etapa anterior e resolva mais dez questões. Registre o novo resultado."
                        : "Resolva vinte novas questões para conferir o que você aprendeu. Com 16 acertos ou mais, você avança um nível."}
                  </p>
                  <label className="score-field">
                    Acertos nesta etapa (0 a {step === 5 ? 20 : 10})
                    <input
                      aria-label={`Acertos em ${steps[step - 1]}`}
                      type="number"
                      min="0"
                      max={step === 5 ? 20 : 10}
                      step="1"
                      value={scores[step]}
                      onChange={(e) =>
                        setScores({ ...scores, [step]: e.target.value })
                      }
                      placeholder="Informe seus acertos"
                    />
                  </label>
                  <p className="settings-note">
                    Registre o resultado depois de corrigir as questões.
                  </p>
                </>
              )}
              <div className="form-actions">
                <button
                  className="button-secondary"
                  disabled={step === 1}
                  onClick={() => setStep(step - 1)}
                >
                  Voltar
                </button>
                {step < 5 ? (
                  <button
                    className="button-primary"
                    disabled={!canContinue}
                    onClick={() => setStep(step + 1)}
                  >
                    Próxima etapa <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    className="button-primary"
                    disabled={!canContinue || ![3, 4, 5].every(validScore)}
                    onClick={finish}
                  >
                    Concluir sessão <Check size={16} />
                  </button>
                )}
              </div>
            </section>
            <aside className="session-timer surface-panel">
              <span className="section-eyebrow">TEMPO DE FOCO</span>
              <h2>{steps[step - 1]}</h2>
              <strong role="timer" aria-label="Tempo restante">
                {time}
              </strong>
              <div className="button-row">
                <button
                  className="button-primary"
                  disabled={remaining === 0}
                  onClick={() => setRunning(!running)}
                >
                  {running ? <Pause size={16} /> : <Play size={16} />}{" "}
                  {running ? "Pausar" : "Iniciar"}
                </button>
                <button
                  className="icon-button"
                  aria-label="Reiniciar cronômetro"
                  onClick={() => {
                    setRunning(false);
                    setRemaining(stepDurations[step] || 600);
                  }}
                >
                  <RotateCcw size={18} />
                </button>
              </div>
              <p>
                {remaining === 0
                  ? "Tempo encerrado. Você pode avançar quando estiver pronto."
                  : running
                    ? "Concentre-se nesta etapa."
                    : "Inicie quando estiver pronto."}
              </p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
