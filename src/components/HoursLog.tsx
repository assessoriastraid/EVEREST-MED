import { useState, type FormEvent } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { PageHeader } from "./ui/WorkspaceUI";

export function HoursLog({ data, update }: { data: StudyData; update: Update }) {
  const rows = (data.activities ?? []).filter((item) => item.kind === "hours")
    .sort((a, b) => b.date.localeCompare(a.date));
  const [date, setDate] = useState(dateKey());
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const total = rows.reduce((sum, item) => sum + (item.minutes ?? 0), 0);
  const reset = () => { setDate(dateKey()); setTitle(""); setMinutes(60); setEditing(null); setError(""); };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !date || date > dateKey() || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      setError("Informe atividade, data válida e tempo entre 1 e 1.440 minutos.");
      return;
    }
    const id = editing ?? crypto.randomUUID();
    update((current) => ({ ...current, activities: [
      ...(current.activities ?? []).filter((item) => item.id !== id),
      { id, date, title: title.trim(), topicId: "", kind: "hours", minutes, done: true },
    ] }));
    reset();
  };
  return <div className="screen-stack">
    <PageHeader eyebrow="EVERESTY · TEMPO" title="Registro" accent="de horas" description="Registre tempo dedicado a este objetivo." />
    <section className="surface-panel" style={{ padding: 24 }}>
      <h2>{(total / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h registradas</h2>
      <form onSubmit={submit} className="user-journey-fields">
        <label>Atividade<input required value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} /></label>
        <label>Data<input type="date" required max={dateKey()} value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label>Minutos<input type="number" required min={1} max={1440} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} /></label>
        {error && <p role="alert">{error}</p>}
        <div className="button-row"><button className="button-primary" type="submit">{editing ? "Salvar edição" : "Adicionar tempo"}</button>{editing && <button type="button" className="button-secondary" onClick={reset}>Cancelar</button>}</div>
      </form>
    </section>
    <section className="surface-panel" style={{ padding: 24 }}><h2>Histórico</h2>
      {rows.length ? rows.map((row) => <article key={row.id} className="universal-panel" style={{ marginTop: 14 }}>
        <strong>{row.title}</strong><p>{displayDate(row.date)} · {row.minutes} min</p>
        <div className="button-row"><button type="button" className="button-secondary" onClick={() => { setEditing(row.id); setDate(row.date); setTitle(row.title); setMinutes(row.minutes ?? 60); }}>Editar</button><button type="button" className="button-secondary" onClick={() => { if (window.confirm(`Excluir “${row.title}”?`)) update((current) => ({ ...current, activities: current.activities?.filter((item) => item.id !== row.id) })); }}>Excluir</button></div>
      </article>) : <p>Nenhum tempo registrado manualmente.</p>}
    </section>
  </div>;
}
