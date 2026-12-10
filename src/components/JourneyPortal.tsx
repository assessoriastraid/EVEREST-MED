import { Brand } from "./Brand";
import { AnimatedValue } from "./ui/AnimatedValue";
import { useState } from "react";
import { ArrowUpRight, FlaskConical, LogOut, Mountain, Plus, Trash2 } from "lucide-react";
import {
  capacity,
  indicators,
  newStudyPlan,
  weekdays,
  type Draft,
  type Plan,
} from "../utils/journey";
import { displayDate } from "../utils/dates";
import type { StudyData } from "../hooks/useStudyData";

type Props = {
  name?: string;
  draft?: Draft;
  setupExisting?: boolean;
  journeys: { id: string; objective: string; data: StudyData }[];
  onDraft: (d: Draft | undefined) => void;
  onSelect: (id: string) => void;
  onCreate: (objective: string, plan: Plan, name: string) => void;
  onCreateTest: (id: string) => void;
  onNewGoal: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onBackup: () => void;
  onSignOut: () => void;
};
export function JourneyPortal({
  name,
  draft,
  setupExisting = false,
  journeys,
  onDraft,
  onSelect,
  onCreate,
  onCreateTest,
  onNewGoal,
  onEdit,
  onDelete,
  onBackup,
  onSignOut,
}: Props) {
  const fresh = (): Draft => ({
    step: name ? 1 : 0,
    name: name || "",
    objective: "",
    plan: newStudyPlan(),
  });
  const [initial] = useState(fresh);
  const d = draft ?? initial,
    p = d.plan;
  const editing = !!draft || journeys.length === 0;
  const set = (patch: Partial<Draft>) => onDraft({ ...d, ...patch });
  const setPlan = (patch: Partial<Plan>) => set({ plan: { ...p, ...patch } });
  const [daily, setDaily] = useState(d.plan.minutes.find(Boolean) ?? 60);
  const time = capacity(p);
  const titles = [
    "Qual é o seu nome?",
    "O que você deseja alcançar ao chegar ao topo?",
    "Quais dias você vai dedicar à sua conquista?",
    "Quando você pretende chegar ao topo?",
    "Este é o seu tempo disponível para subir sua montanha.",
    d.name + ", sua montanha está diante de você.",
  ];
  return (
    <div className="everest-portal">
      <section className="everest-chooser">
        <header className="summit-hero">
          <div className="summit-frame">
            <div className="summit-top">
              <span className="summit-brand">
                <Brand />
              </span>
              <button className="summit-signout" type="button" onClick={onSignOut}>
                <LogOut size={15} aria-hidden="true" />
                Sair da conta
              </button>
            </div>
            <div className="summit-headline">
              <h1>
                {editing
                  ? titles[d.step]
                  : name
                    ? "Olá, " + name + "."
                    : (
                        <>
                          Suas <em>jornadas.</em>
                        </>
                      )}{" "}
              </h1>
              <p>
                {editing
                  ? setupExisting && d.step === 0
                    ? "Complete sua jornada atual. Seus pilares e conteúdos serão preservados."
                    : d.step === 5
                      ? "Seu objetivo é " + d.objective + "."
                      : ""
                  : "O que vamos estudar hoje?"}
              </p>
            </div>
          </div>
        </header>
        <section className="summit-surface">
          {editing ? (
            <form
              className="journey-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (d.step === 5) {
                  onCreate(d.objective.trim(), p, d.name.trim());
                  return;
                }
                set({ step: d.step + 1 });
              }}
            >
              {d.step === 0 && (
                <label>
                  Nome
                  <input
                    autoComplete="given-name"
                    required
                    maxLength={90}
                    pattern=".*\S.*"
                    value={d.name}
                    onChange={(e) => set({ name: e.target.value })}
                  />
                </label>
              )}
              {d.step === 1 && (
                <>
                  <label>
                    Objetivo
                    <input
                      required
                      maxLength={90}
                      pattern=".*\S.*"
                      placeholder="Medicina"
                      value={d.objective}
                      onChange={(e) => set({ objective: e.target.value })}
                    />
                  </label>
                  <label>
                    Modalidade
                    <select
                      value={p.mode}
                      onChange={(e) =>
                        setPlan({ mode: e.target.value as Plan["mode"] })
                      }
                    >
                      <option value="prova">Preparação para prova</option>
                      <option value="habilidade">
                        Dominar nova habilidade
                      </option>
                    </select>
                  </label>
                </>
              )}
              {d.step === 2 && (
                <>
                  <div className="day-buttons">
                    {[1, 2, 3, 4, 5, 6, 0].map((i) => (
                      <button
                        type="button"
                        aria-pressed={!!p.minutes[i]}
                        key={i}
                        onClick={() =>
                          setPlan({
                            minutes: p.minutes.map((m, j) =>
                              i === j ? (m ? 0 : daily) : m,
                            ),
                          })
                        }
                      >
                        {weekdays[i]}
                      </button>
                    ))}
                  </div>
                  <label>
                    Compromisso mínimo diário em horas e minutos
                    <input
                      required
                      type="time"
                      min="00:01"
                      value={
                        String(Math.floor(daily / 60)).padStart(2, "0") +
                        ":" +
                        String(daily % 60).padStart(2, "0")
                      }
                      onChange={(e) => {
                        const [h, m] = e.target.value.split(":").map(Number);
                        const n = h * 60 + m;
                        if (n > 0) {
                          setDaily(n);
                          setPlan({
                            minutes: p.minutes.map((v) => (v ? n : 0)),
                          });
                        }
                      }}
                    />
                  </label>
                </>
              )}
              {d.step === 3 && (
                <>
                  <label>
                    Data de início
                    <input
                      type="date"
                      required
                      value={p.start}
                      onChange={(e) => setPlan({ start: e.target.value })}
                    />
                  </label>
                  <label>
                    Data prevista para chegar ao topo
                    <input
                      type="date"
                      required
                      min={p.start}
                      value={p.end}
                      onChange={(e) => setPlan({ end: e.target.value })}
                    />
                  </label>
                </>
              )}
              {d.step === 4 && (
                <>
                  <div className="journey-numbers">
                    {[
                      [time.days, "dias no período"],
                      [time.studyDays, "dias de estudo"],
                      [time.week / 60, "horas semanais"],
                      [time.minutes / 60, "horas disponíveis"],
                    ].map(([n, label]) => (
                      <div key={label}>
                        <strong>
                          {Number(n).toLocaleString("pt-BR", {
                            maximumFractionDigits: 1,
                          })}
                        </strong>
                        {label}
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => set({ step: 2 })}>
                    Editar disponibilidade
                  </button>
                </>
              )}
              {d.step === 5 && (
                <p>
                  Como dizia Nietzsche, quem tem um porquê é capaz de suportar
                  quase qualquer como.
                  <br />E aí, está preparado para iniciar sua jornada?
                </p>
              )}
              <div className="day-buttons">
                {d.step > (name && !setupExisting ? 1 : 0) && (
                  <button
                    type="button"
                    onClick={() => set({ step: d.step - 1 })}
                  >
                    Voltar
                  </button>
                )}
                {journeys.length > 0 && !setupExisting && (
                  <button type="button" onClick={() => onDraft(undefined)}>
                    Voltar às jornadas
                  </button>
                )}
                <button
                  className="summit-primary"
                  disabled={d.step === 2 && !p.minutes.some(Boolean)}
                >
                  {d.step === 5 ? "Iniciar jornada" : "Próximo"}{" "}
                  <ArrowUpRight size={18} />
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="summit-list-heading">
                <h2>Jornadas</h2>
                <button
                  className="summit-primary"
                  onClick={onNewGoal}
                >
                  <Plus size={18} /> Novo objetivo de aprendizagem
                </button>
              </div>
              <ul className="summit-grid">
                {journeys.map((j) => {
                  const m = indicators(j.data);
                  const existingTest = journeys.some((entry) => entry.data.testSourceId === j.id);
                  return (
                    <li key={j.id}>
                      <button
                        className="summit-option"
                        onClick={() => onSelect(j.id)}
                      >
                        <span className="summit-option-top">
                          <strong>{j.objective}</strong>
                          <span className="summit-option-arrow" aria-hidden="true">
                            <ArrowUpRight size={20} strokeWidth={2.2} />
                          </span>
                        </span>
                        <span>
                          {j.data.plan?.end
                            ? displayDate(j.data.plan.end)
                            : "Prazo em aberto"}
                        </span>
                        <small>
                          <AnimatedValue value={m.mastered} /> de {m.total} conteúdos validados
                        </small>
                      </button>
                      <div className="summit-card-actions">
                        {!j.data.testSourceId && (
                          <button type="button" className="summit-test" onClick={() => onCreateTest(j.id)}>
                            <FlaskConical size={15} aria-hidden="true" /> {existingTest ? "Abrir teste de 40 dias" : "Criar teste de 40 dias"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="summit-edit"
                          onClick={() => onEdit(j.id)}
                        >
                          Editar plano da jornada
                        </button>
                        <button
                          type="button"
                          className="summit-delete"
                          aria-label={`Excluir jornada ${j.objective}`}
                          title="Excluir jornada"
                          onClick={() => onDelete(j.id)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <button onClick={onBackup} className="summit-backup">
                Backup da jornada ativa
              </button>
            </>
          )}
        </section>
      </section>
    </div>
  );
}
