import type { ErrorEntry, FiveStepSession } from "../types";
import { pacStages } from "../utils/pac";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import {
  pacOutcomeLabels, pacOutcomes, pacQuestionKey, pacQuestionTotals, pacReasonCounts,
  type PacQuestionItem,
} from "../utils/pacQuestions";

export function pacReport(session: FiveStepSession, errorBank: ErrorEntry[]) {
  const bank = new Map(errorBank.map((entry) => [entry.id, entry]));
  const correctByStep = [0, 0, session.step3Correct, session.step4Correct, session.step5Correct];
  return pacStages.map((stage, index) => {
    const record = session.pac?.stages[index];
    const items = record?.items?.map((item, position) => {
      const entry = bank.get(pacQuestionKey(session.id, index, position + 1));
      return entry?.pacQuestion
        ? { ...item, reason: entry.pacQuestion.reason, observation: entry.causeAnalysis }
        : item;
    });
    const legacyAnswered = session.answered?.[index - 2];
    const questions = record?.questions ?? (!session.pac && stage.goal && legacyAnswered != null &&
      (!session.interrupted || (session.stageSeconds?.length ?? 0) > index)
      ? { answered: legacyAnswered, correct: correctByStep[index] }
      : undefined);
    const totals = items ? pacQuestionTotals(items) : questions ? {
      answered: questions.answered,
      correct: questions.correct,
      wrong: Math.max(0, questions.answered - questions.correct),
      blank: Math.max(0, stage.goal - questions.answered),
    } : undefined;
    return { name: stage.name, goal: stage.goal, record, items, totals, elapsed: record?.elapsed ?? session.stageSeconds?.[index] };
  });
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
const formatPercent = (number: number) => number.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";

export function PacResultCharts({ report, answered, correct, validationAnswered, validationCorrect }: {
  report: ReturnType<typeof pacReport>;
  answered?: number;
  correct: number;
  validationAnswered?: number;
  validationCorrect: number;
}) {
  const stagesWithResults = report.filter((stage) => stage.totals);
  const timed = report.filter((stage) => stage.elapsed != null);
  const maxElapsed = Math.max(1, ...timed.map((stage) => stage.elapsed ?? 0));
  const items: PacQuestionItem[] = report.flatMap((stage) => stage.items ?? []);
  const rates = [
    { label: "Geral", value: answered ? 100 * correct / answered : null },
    { label: "Validação", value: validationAnswered ? 100 * validationCorrect / validationAnswered : null },
  ];
  return (
    <ChartReveal className="pac-report-charts" mountOnEnter={false}>{() => <>
      <section className="pac-report-panel" aria-label="Desempenho por etapa">
        <h3>Desempenho por etapa</h3>
        {stagesWithResults.length ? (
          <>
            <ul className="pac-chart-legend">
              {pacOutcomes.map((outcome) => <li data-outcome={outcome} key={outcome}>{pacOutcomeLabels[outcome]}</li>)}
            </ul>
            <ul className="pac-chart-rows">
              {stagesWithResults.map(({ name, totals }) => totals && (
                <li key={name}>
                  <div className="pac-chart-label">
                    <strong>{name}</strong>
                    <span><AnimatedValue value={totals.correct} /> {totals.correct === 1 ? "acerto" : "acertos"} · <AnimatedValue value={totals.wrong} /> {totals.wrong === 1 ? "erro" : "erros"} · <AnimatedValue value={totals.blank} /> em branco</span>
                  </div>
                  <div className="pac-stacked-bar" aria-hidden="true">
                    {pacOutcomes.map((outcome) => (
                      <span key={outcome} data-outcome={outcome} style={{ width: `${100 * totals[outcome] / 20}%` }} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : <p>Esta tentativa não tem um registro de questões por etapa.</p>}
        <div className="pac-report-subgroups">
          <div>
            <h4>Aproveitamento</h4>
            <ul className="pac-chart-rows">
              {rates.map(({ label, value }) => (
                <li key={label}>
                  <div className="pac-chart-label"><span>{label}</span><strong><AnimatedValue value={value == null ? "—" : formatPercent(value)} /></strong></div>
                  {value != null && <div className="pac-stacked-bar" aria-hidden="true"><span data-outcome="correct" style={{ width: `${value}%` }} /></div>}
                </li>
              ))}
            </ul>
          </div>
          {timed.length > 0 && (
            <div>
              <h4>Tempo líquido por etapa</h4>
              <ul className="pac-chart-rows">
                {timed.map(({ name, elapsed = 0 }) => (
                  <li key={name}>
                    <div className="pac-chart-label"><span>{name}</span><strong>{formatTime(elapsed)}</strong></div>
                    <div className="pac-stacked-bar" aria-hidden="true"><span style={{ width: `${100 * elapsed / maxElapsed}%` }} /></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
      <section className="pac-report-panel" aria-label="Motivos por resultado">
        <h3>Motivos registrados</h3>
        {items.length > 0 ? (
          <div className="pac-reason-charts">
            {pacOutcomes.map((outcome) => {
              const reasons = pacReasonCounts(items, outcome);
              const total = items.filter((item) => item.outcome === outcome).length;
              return (
                <div key={outcome} data-outcome={outcome}>
                  <h4>{outcome === "correct" ? "Acertos" : outcome === "wrong" ? "Erros" : "Não respondidas"}</h4>
                  {reasons.length > 0 ? (
                    <ul className="pac-chart-rows">
                      {reasons.map(({ label, count }) => (
                        <li key={label}>
                          <div className="pac-chart-label"><span>{label}</span><strong><AnimatedValue value={count} /></strong></div>
                          <div className="pac-stacked-bar" aria-hidden="true"><span data-outcome={outcome} style={{ width: `${100 * count / total}%` }} /></div>
                        </li>
                      ))}
                    </ul>
                  ) : <p>Nenhum motivo registrado.</p>}
                </div>
              );
            })}
          </div>
        ) : <p>Esta tentativa não tem motivos registrados por questão.</p>}
      </section>
    </>}</ChartReveal>
  );
}
