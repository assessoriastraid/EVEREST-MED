import React, { useRef, useState } from "react";
import { Plus, Trash2, Download, Upload } from "lucide-react";
import { validateBackup } from "../hooks/useStudyData";
import type { StudyData } from "../hooks/useStudyData";
import type { StudyArea, ScheduleTask } from "../types";
import { PageHeader, Modal, EmptyState } from "./ui/WorkspaceUI";
import { dateKey } from "../utils/dates";
const week = [
  ["seg", "Segunda"],
  ["ter", "Terça"],
  ["qua", "Quarta"],
  ["qui", "Quinta"],
  ["sex", "Sexta"],
  ["sab", "Sábado"],
  ["dom", "Domingo"],
] as const;
const areas: StudyArea[] = [
  "Ciências da Natureza",
  "Matemática",
  "Ciências Humanas",
  "Linguagens",
  "Inglês",
  "Macetes & Estratégia",
];
export function ControlPanel({
  initialSection = "schedule",
  data,
  onUpdate,
  onImport,
}: {
  initialSection?: "schedule" | "preferences" | "backup";
  data: StudyData;
  onUpdate: (change: (data: StudyData) => StudyData) => void;
  onImport: (raw: Record<string, unknown>) => void;
}) {
  const [section, setSection] = useState(initialSection);
  const [day, setDay] = useState("seg");
  const [task, setTask] = useState<ScheduleTask | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [streak, setStreak] = useState(data.streakDays);
  const upload = useRef<HTMLInputElement>(null);
  const dayTasks =
    data.weeklySchedule.find((d) => d.dayId === day)?.tasks ?? [];
  const changeTasks = (fn: (tasks: ScheduleTask[]) => ScheduleTask[]) =>
    onUpdate((c) => {
      const exists = c.weeklySchedule.some((d) => d.dayId === day);
      return {
        ...c,
        weeklySchedule: exists
          ? c.weeklySchedule.map((d) =>
              d.dayId === day ? { ...d, tasks: fn(d.tasks) } : d,
            )
          : [
              ...c.weeklySchedule,
              {
                dayId: day as any,
                dayName: week.find((d) => d[0] === day)![1],
                shortName: week
                  .find((d) => d[0] === day)![1]
                  .slice(0, 3)
                  .toUpperCase(),
                tasks: fn([]),
              },
            ],
      };
    });
  const exportBackup = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { ...data, backupVersion: 2, exportedAt: new Date().toISOString() },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `everest-med-${dateKey()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setError("");
    setFeedback("Backup baixado. Guarde o arquivo em um lugar seguro.");
  };
  const importBackup = async (file?: File) => {
    if (!file) return;
    setError("");
    setFeedback("");
    try {
      if (file.size > 50 * 1024 * 1024)
        throw Error("O arquivo ultrapassa 50 MB.");
      const raw = JSON.parse(await file.text());
      validateBackup(raw);
      if (
        !confirm(
          "Importar este backup vai substituir os dados atuais. Deseja continuar?",
        )
      )
        return;
      onImport(raw);
      setFeedback("Backup carregado. Confira o status de salvamento no topo.");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível importar o arquivo.",
      );
    } finally {
      if (upload.current) upload.current.value = "";
    }
  };
  return (
    <div className="screen-stack">
      <PageHeader
        eyebrow="PLANEJAMENTO"
        title="Organize sua semana"
        description="Ajuste os horários, personalize suas sessões e mantenha uma cópia dos seus estudos."
      />
      <div
        className="section-tabs"
        role="group"
        aria-label="Opções de planejamento"
      >
        {(
          [
            ["schedule", "Plano semanal"],
            ["preferences", "Preferências"],
            ["backup", "Backup dos estudos"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={section === id}
            className={section === id ? "active" : ""}
            onClick={() => {
              setSection(id);
              setFeedback("");
              setError("");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {section === "schedule" && (
        <>
          <div
            className="week-selector"
            role="group"
            aria-label="Dia da semana"
          >
            {week.map(([id, label]) => (
              <button
                key={id}
                className={day === id ? "active" : ""}
                aria-pressed={day === id}
                onClick={() => setDay(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <section className="surface-panel">
            <div className="panel-heading with-action">
              <div>
                <h2>
                  {week.find((d) => d[0] === day)?.[1]} · {dayTasks.length}{" "}
                  {dayTasks.length === 1 ? "tarefa" : "tarefas"}
                </h2>
                <p>As tarefas deste dia também aparecem na tela inicial.</p>
              </div>
              <button
                className="button-primary"
                onClick={() =>
                  setTask({
                    id: crypto.randomUUID(),
                    time: "08:00 - 09:00",
                    subject: "",
                    topic: "",
                    area: "Ciências da Natureza",
                    completed: false,
                  })
                }
              >
                <Plus size={16} />
                Adicionar tarefa
              </button>
            </div>
            {dayTasks.length ? (
              <div className="schedule-list">
                {dayTasks.map((t) => (
                  <article key={t.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={t.completed}
                        onChange={() =>
                          changeTasks((list) =>
                            list.map((v) =>
                              v.id === t.id
                                ? { ...v, completed: !v.completed }
                                : v,
                            ),
                          )
                        }
                      />
                      <span>
                        <small>
                          {t.time} · {t.subject}
                        </small>
                        <strong>{t.topic}</strong>
                      </span>
                    </label>
                    <div className="button-row">
                      <button
                        className="button-secondary compact"
                        onClick={() => setTask({ ...t })}
                      >
                        Editar
                      </button>
                      <button
                        className="icon-button danger"
                        aria-label={`Excluir tarefa ${t.topic}`}
                        onClick={() => {
                          if (confirm("Excluir esta tarefa?"))
                            changeTasks((list) =>
                              list.filter((v) => v.id !== t.id),
                            );
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="Esse dia ainda está livre">
                Adicione uma tarefa para começar a organizar a semana.
              </EmptyState>
            )}
          </section>
        </>
      )}
      {section === "preferences" && (
        <div className="settings-grid">
          <section className="surface-panel">
            <div className="panel-heading">
              <h2>Duração das etapas</h2>
              <p>Os tempos são usados no cronômetro da sessão de foco.</p>
            </div>
            <div className="app-form">
              {[
                "Teoria",
                "Explicar com suas palavras",
                "Aplicação",
                "Correção",
                "Validação",
              ].map((label, i) => (
                <label key={label}>
                  {i + 1}. {label} (minutos)
                  <input
                    type="number"
                    min="1"
                    max="180"
                    step="1"
                    value={Math.round(data.stepDurations[i + 1] / 60) || 1}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isInteger(n) && n >= 1 && n <= 180)
                        onUpdate((c) => ({
                          ...c,
                          stepDurations: {
                            ...c.stepDurations,
                            [i + 1]: n * 60,
                          },
                        }));
                    }}
                  />
                </label>
              ))}
            </div>
          </section>
          <section className="surface-panel">
            <div className="panel-heading">
              <h2>Dias de constância</h2>
              <p>
                Se você já estudava antes de usar o aplicativo, pode ajustar seu
                contador aqui.
              </p>
            </div>
            <form
              className="app-form"
              onSubmit={(e) => {
                e.preventDefault();
                onUpdate((c) => ({
                  ...c,
                  streakDays: Math.max(0, Math.floor(streak)),
                }));
                setFeedback("Contador atualizado.");
              }}
            >
              <label>
                Dias seguidos
                <input
                  required
                  type="number"
                  min="0"
                  max="36500"
                  step="1"
                  value={streak}
                  onChange={(e) => setStreak(Number(e.target.value))}
                />
              </label>
              <button className="button-secondary" type="submit">
                Atualizar contador
              </button>
            </form>
            <p className="settings-note">
              A presença diária é registrada na tela inicial.
            </p>
          </section>
        </div>
      )}
      {section === "backup" && (
        <section className="surface-panel">
          <div className="panel-heading">
            <h2>Uma cópia dos seus estudos</h2>
            <p>
              O backup reúne conteúdos, registros, planejamento e preferências.
              Dados de páginas removidas são mantidos no arquivo.
            </p>
          </div>
          <div className="backup-grid">
            <button
              className="backup-action"
              aria-label="Baixar backup"
              onClick={exportBackup}
            >
              <Download size={24} />
              <strong>Baixar backup</strong>
              <span>Salve uma cópia completa em JSON.</span>
            </button>
            <button
              className="backup-action"
              aria-label="Importar backup"
              onClick={() => upload.current?.click()}
            >
              <Upload size={24} />
              <strong>Importar backup</strong>
              <span>Recupere os dados de um arquivo anterior.</span>
            </button>
            <input
              ref={upload}
              hidden
              type="file"
              accept=".json,application/json"
              aria-label="Arquivo de backup"
              onChange={(e) => void importBackup(e.target.files?.[0])}
            />
          </div>
        </section>
      )}
      {feedback && (
        <p className="inline-feedback" role="status">
          {feedback}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {task && (
        <Modal
          title={
            dayTasks.some((t) => t.id === task.id)
              ? "Editar tarefa"
              : "Adicionar tarefa"
          }
          onClose={() => setTask(null)}
        >
          <form
            className="app-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!task.subject.trim() || !task.topic.trim()) return;
              changeTasks((list) =>
                list.some((t) => t.id === task.id)
                  ? list.map((t) => (t.id === task.id ? task : t))
                  : [...list, task],
              );
              setTask(null);
            }}
          >
            <label>
              Matéria
              <input
                required
                value={task.subject}
                onChange={(e) => setTask({ ...task, subject: e.target.value })}
                placeholder="Ex.: Biologia"
              />
            </label>
            <label>
              Conteúdo
              <input
                required
                value={task.topic}
                onChange={(e) => setTask({ ...task, topic: e.target.value })}
                placeholder="Ex.: Genética"
              />
            </label>
            <label>
              Horário
              <input
                required
                value={task.time}
                onChange={(e) => setTask({ ...task, time: e.target.value })}
                placeholder="Ex.: 08:00 - 09:00"
              />
            </label>
            <label>
              Área
              <select
                value={task.area}
                onChange={(e) =>
                  setTask({ ...task, area: e.target.value as StudyArea })
                }
              >
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setTask(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="button-primary">
                Salvar tarefa
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
