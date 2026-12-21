import { fromOrdinal, ordinal } from "./journey";

export type TrackingPeriod = 1 | 7 | 30 | "journey" | "dates";

export function trackingRange(
  period: TrackingPeriod,
  today: string,
  journeyStart: string,
  journeyEnd: string,
  customFrom: string,
  customTo: string,
) {
  if (typeof period === "number") {
    return { from: fromOrdinal(ordinal(today) - period + 1), to: today };
  }
  if (period === "journey") return { from: journeyStart, to: journeyEnd };
  return customFrom <= customTo
    ? { from: customFrom, to: customTo }
    : { from: customTo, to: customFrom };
}

export function datesInRange(from: string, to: string) {
  const first = ordinal(from);
  const last = ordinal(to);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => fromOrdinal(first + index));
}
