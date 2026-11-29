import React, { useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import type { QuestionEntry } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { Modal, Metric, EmptyState } from "./ui/WorkspaceUI";
export function QuestionsTrackerModule({
  topics = [],
  entries,
  onChange,
}: {
  topics?: import("../types").StudyTopic[];
  entries: QuestionEntry[];
  onChange: (entries: QuestionEntry[]) => void;
}) {
  const [form, setForm] = useState<QuestionEntry | null>(null);
  const [showHistory, setHistory] = useState(false);
  const [error, setError] = useState("");
  const today = entries.find((e) => e.date === dateKey());
  const total = entries.reduce((n, e) => n + e.count, 0);
  const correct = entries.reduce((n, e) => n + (e.correct || 0), 0);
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
        "Informe o total de questões e um número de acertos entre zero e esse total.",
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
          <h2>Questões resolvidas</h2>
          <p>
            Registre as questões do dia para acompanhar seu ritmo e seus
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
            Registrar questões
          </button>
        </div>
      </div>
      <div className="metrics-grid three">
        <Metric
          label="Hoje"
          value={entries
            .filter((e) => e.date === dateKey())
            .reduce((n, e) => n + e.count, 0)}
          detail="questões registradas"
        />
        <Metric
          label="Total registrado"
          value={total}
          detail="em todo o histórico"
        />
        <Metric
          label="Aproveitamento"
          value={total ? `${Math.round((correct / total) * 100)}%` : "—"}
          detail={
            total
              ? `${correct} acertos em ${total} questões`
              : "Adicione questões para acompanhar"
          }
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
                    <p>{entry.notes || "Registro de questões"}</p>
                  </div>
                  <span>
                    {entry.correct ?? 0}/{entry.count} acertos
                  </span>
                  <div className="button-row">
                    <button
                      className="icon-button"
                      aria-label={`Editar questões de ${displayDate(entry.date)}`}
                      disabled={entry.method}
                      onClick={() => open(entry)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-button danger"
                      disabled={entry.method}
                      aria-label={`Excluir questões de ${displayDate(entry.date)}`}
                      onClick={() => {
                        if (confirm("Excluir este registro de questões?"))
                          onChange(entries.filter((e) => e.id !== entry.id));
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
          ) : (
            <EmptyState title="Você ainda não registrou questões">
              Adicione seu primeiro registro para acompanhar os resultados.
            </EmptyState>
          )}
        </div>
      )}
      {form && (
        <Modal
          title={
            entries.some((e) => e.id === form.id)
              ? "Editar registro de questões"
              : "Registrar questões"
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
                Questões resolvidas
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
