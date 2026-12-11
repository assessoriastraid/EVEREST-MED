import React, { useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import type { QuestionEntry } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { Modal, Metric, EmptyState } from "./ui/WorkspaceUI";
export function QuestionsTrackerModule({
  label = "Questões",
  topics = [],
  entries,
  onChange,
}: {
  label?: string;
  topics?: import("../types").StudyTopic[];
  entries: QuestionEntry[];
  onChange: (entries: QuestionEntry[]) => void;
}) {
  const plural = label.toLocaleLowerCase("pt-BR");
  const [form, setForm] = useState<QuestionEntry | null>(null);
  const [showHistory, setHistory] = useState(false);
  const [error, setError] = useState("");
  const today = entries.find((e) => e.date === dateKey());
  const total = entries.reduce((n, e) => n + e.count, 0);
  const correct = entries.reduce((n, e) => n + (e.correct || 0), 0);
  const recentDays = Array.from({ length: 7 }, (_, index) => fromOrdinal(ordinal(dateKey()) - 6 + index));
  const dayCounts = recentDays.map((day) => entries.filter((entry) => entry.date === day).reduce((sum, entry) => sum + entry.count, 0));
  const dayPeak = Math.max(1, ...dayCounts);
  const accuracy = total ? Math.round(correct / total * 100) : 0;
  const open = (entry?: QuestionEntry) => {
    setError("");
    setForm(
      entry ?? {
        id: crypto.randomUUID(),
        date: dateKey(),
        count: 0,
        correct: 0,
        notes: "",
      },
    );
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (
      !Number.isInteger(form.count) ||
      !Number.isInteger(form.correct) ||
      form.count < 1 ||
      form.correct < 0 ||
      form.correct > form.count
    ) {
      setError(
        `Informe o total de ${plural} e um número de acertos entre zero e esse total.`,
      );
      return;
    }
    if (form.date > dateKey()) {
      setError("Escolha hoje ou uma data anterior.");
      return;
    }
    onChange(
      [form, ...entries.filter((e) => e.id !== form.id)].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    );
    setForm(null);
  };
  return (
    <section className="questions-panel surface-panel">
      <div className="panel-heading with-action">
        <div>
          <h2>{label} resolvidas</h2>
          <p>
            Registre as {plural} do dia para acompanhar seu ritmo e seus
            acertos.
          </p>
        </div>
        <div className="button-row">
          <button
            className="button-secondary"
            onClick={() => setHistory(!showHistory)}
            aria-expanded={showHistory}
          >
            {showHistory ? "Fechar histórico" : "Ver histórico"}
          </button>
          <button className="button-primary" onClick={() => open()}>
            <Plus size={16} />
            Registrar {plural}
          </button>
        </div>
      </div>
      <div className="metrics-grid three">
        <Metric
          label="Hoje"
          value={entries
            .filter((e) => e.date === dateKey())
            .reduce((n, e) => n + e.count, 0)}
          detail={`${plural} registradas`}
          visual={<div className="question-week-bars" role="img" aria-label={`${label} nos últimos sete dias: ${dayCounts.join(", ")}`}>
            {dayCounts.map((count, index) => <span key={recentDays[index]} title={`${displayDate(recentDays[index])}: ${count}`}><i style={{ height: `${Math.max(3, count / dayPeak * 100)}%` }} /><small>{recentDays[index].slice(-2)}</small></span>)}
          </div>}
        />
        <Metric
          label="Total registrado"
          value={total}
          detail="em todo o histórico"
          visual={<div className="question-composition"><div role="img" aria-label={`${correct} acertos e ${Math.max(0, total - correct)} outras ${plural}`}><i style={{ width: `${accuracy}%` }} /></div><small>{correct} acertos · {Math.max(0, total - correct)} outras</small></div>}
        />
        <Metric
          label="Aproveitamento"
          value={total ? `${Math.round((correct / total) * 100)}%` : "—"}
          detail={
            total
              ? `${correct} acertos em ${total} ${plural}`
              : `Adicione ${plural} para acompanhar`
          }
          visual={<div className="question-accuracy-track"><div role="img" aria-label={`${accuracy}% de aproveitamento`}><i style={{ width: `${accuracy}%` }} /></div><small>{total ? `Acertos / ${plural} registradas` : "Aguardando registros"}</small></div>}
        />
      </div>
      {showHistory && (
        <div className="question-history">
          {entries.length ? (
            [...entries]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((entry) => (
                <div className="history-row" key={entry.id}>
                  <div>
                    <strong>{displayDate(entry.date)}</strong>
                    <p>{entry.notes || `Registro de ${plural}`}</p>
                  </div>
                  <span>
                    {entry.correct ?? 0}/{entry.count} acertos
                  </span>
                  <div className="button-row">
                    <button
                      className="icon-button"
                      aria-label={`Editar ${plural} de ${displayDate(entry.date)}`}
                      disabled={entry.method}
                      onClick={() => open(entry)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-button danger"
                      disabled={entry.method}
                      aria-label={`Excluir ${plural} de ${displayDate(entry.date)}`}
                      onClick={() => {
                        if (confirm(`Excluir este registro de ${plural}?`))
                          onChange(entries.filter((e) => e.id !== entry.id));
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
          ) : (
            <EmptyState title={`Você ainda não registrou ${plural}`}>
              Adicione seu primeiro registro para acompanhar os resultados.
            </EmptyState>
          )}
        </div>
      )}
      {form && (
        <Modal
          title={
            entries.some((e) => e.id === form.id)
              ? `Editar registro de ${plural}`
              : `Registrar ${plural}`
          }
          onClose={() => setForm(null)}
        >
          <form className="app-form" onSubmit={submit}>
            <label>
              Data
              <input
                type="date"
                required
                max={dateKey()}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <div className="form-grid">
              <label>
                {label} resolvidas
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.count}
                  onChange={(e) =>
                    setForm({ ...form, count: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                Acertos
                <input
                  type="number"
                  min="0"
                  max={form.count}
                  step="1"
                  required
                  value={form.correct}
                  onChange={(e) =>
                    setForm({ ...form, correct: Number(e.target.value) })
                  }
                />
              </label>
            </div>
            <label>
              Conteúdo
              <select
                value={form.topicId ?? ""}
                onChange={(e) => setForm({ ...form, topicId: e.target.value })}
              >
                <option value="">Sem vínculo</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.subjectName} · {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Fonte
              <input
                value={form.source ?? ""}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              />
            </label>
            <label>
              Omissões
              <input
                type="number"
                min="0"
                value={form.omitted ?? 0}
                onChange={(e) => setForm({ ...form, omitted: +e.target.value })}
              />
            </label>
            <label>
              Minutos investidos
              <input
                min="0"
                type="number"
                value={form.minutes ?? 0}
                onChange={(e) => setForm({ ...form, minutes: +e.target.value })}
              />
            </label>
            <label>
              Anotações (opcional)
              <textarea
                rows={3}
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="O que você estudou?"
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>
              <button className="button-primary" type="submit">
                Salvar registro
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
