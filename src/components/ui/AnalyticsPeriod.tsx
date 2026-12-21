import { useState } from "react";
import { fromOrdinal, ordinal } from "../../utils/journey";
import type { StudyRange } from "../../utils/studyRange";
import { ChartPeriodPicker, type ChartPeriod } from "./ChartPeriodPicker";
import { DateFilterField } from "./DateFilterField";

export function useAnalyticsPeriod(today: string) {
  const [period, setPeriod] = useState<ChartPeriod>(30);
  const [from, setFrom] = useState(fromOrdinal(ordinal(today) - 29));
  const [to, setTo] = useState(today);
  const range: StudyRange = period === "dates"
    ? { from: from || to || today, to: to || today }
    : { from: fromOrdinal(ordinal(today) - period + 1), to: today };
  return { period, setPeriod, from, setFrom, to, setTo, range, today };
}

type PeriodState = ReturnType<typeof useAnalyticsPeriod>;

export function AnalyticsPeriodPicker({ state, label }: { state: PeriodState; label: string }) {
  return <ChartPeriodPicker value={state.period} onChange={state.setPeriod} label={label} />;
}

export function AnalyticsDateFields({ state }: { state: PeriodState }) {
  return state.period === "dates" && <div className="dashboard-custom-dates">
    <DateFilterField label="Data inicial" max={state.to || state.today} value={state.from} onChange={state.setFrom} />
    <DateFilterField label="Data final" min={state.from || undefined} max={state.today} value={state.to} onChange={state.setTo} />
  </div>;
}
