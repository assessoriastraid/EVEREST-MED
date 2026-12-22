import { CalendarDays } from "lucide-react";
import "../dashboard.css";

export type ChartPeriod = 1 | 7 | 14 | 30 | "dates";

export function ChartPeriodPicker({ value, onChange, label }: {
  value: ChartPeriod | "all";
  onChange: (value: ChartPeriod) => void;
  label: string;
}) {
  return <div className="dashboard-period" role="group" aria-label={label}>
    {([1, 7, 14, 30] as const).map((days) =>
      <button type="button" key={days} aria-pressed={value === days} onClick={() => onChange(days)}>
        {days === 1 ? "Hoje" : `${days} dias`}
      </button>
    )}
    <button type="button" aria-pressed={value === "dates"} onClick={() => onChange("dates")}><CalendarDays size={15} aria-hidden="true" /> Datas</button>
  </div>;
}
