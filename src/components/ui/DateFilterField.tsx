import { useId, useRef } from "react";
import { CalendarDays } from "lucide-react";
import "./date-filter-field.css";

export function DateFilterField({ label, value, onChange, min, max, hint }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  hint?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const showCalendar = () => {
    input.current?.focus();
    try { input.current?.showPicker?.(); } catch { input.current?.click(); }
  };
  return <div className="filter-date-field">
    <div className="filter-date-heading"><label htmlFor={id}>{label}</label>{hint && <small>Ex.: {hint}</small>}</div>
    <div className="filter-date-control"><input ref={input} id={id} type="date" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} />
      <button type="button" aria-label={`Abrir calendário de ${label.toLocaleLowerCase("pt-BR")}`} onClick={showCalendar}><CalendarDays size={18} aria-hidden="true" /></button>
    </div>
  </div>;
}
