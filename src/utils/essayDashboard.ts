import { fromOrdinal, ordinal } from "./journey";
import type { EssayRange } from "./essays";

export type EssayChartPeriod = 1 | 7 | 14 | 30 | "dates" | "all";

export function essayChartRange(period: EssayChartPeriod, today: string, from: string, to: string): EssayRange {
  if (period === "all") return {};
  if (period === "dates") return { from, to };
  return { from: fromOrdinal(ordinal(today) - period + 1), to: today };
}

export function essayGoalProgress(completed: number, planned: number | null | undefined) {
  return planned != null && planned > 0 ? Math.round(completed / planned * 100) : null;
}

export function essayAverageGap(average: number | null, target: number | null | undefined) {
  return average != null && target != null ? Math.max(0, target - average) : null;
}
