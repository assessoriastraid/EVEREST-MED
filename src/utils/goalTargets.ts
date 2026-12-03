/** ENEM overall target is the mean of four area scores and the essay score. */
export function examAreaTarget(overall?: number, essay?: number): number | null {
  if (overall == null || !Number.isFinite(overall)) return null;
  return Math.max(0, Math.min(1000, Math.ceil((5 * overall - (essay ?? overall)) / 4)));
}

/** A planning estimate only: TRI cannot guarantee a score from a number of correct answers. */
export function estimatedAreaCorrect(score: number | null): number | null {
  return score == null ? null : Math.max(0, Math.min(45, Math.ceil(score * 45 / 1000)));
}

/** ENEM competencies are scored in steps of 40. Round the total target up to a reachable score. */
export function essayCompetencyTargets(score?: number): number[] | null {
  if (score == null || !Number.isFinite(score)) return null;
  const steps = Math.max(0, Math.min(25, Math.ceil(score / 40)));
  return Array.from({ length: 5 }, (_, index) => 40 * (Math.floor(steps / 5) + (index < steps % 5 ? 1 : 0)));
}
