import React, { useState } from "react";
import { Plus, Check, Lock, Trash2, Gift } from "lucide-react";
import type { Reward } from "../hooks/useStudyData";
import { PageHeader, Metric, Modal, EmptyState } from "./ui/WorkspaceUI";
export function RewardsView({
  mode,
  streakDays,
  completedSessions,
  masteredTopics,
  rewards,
  onUpdateRewards,
}: {
  mode: "achievements" | "rewards";
  streakDays: number;
  completedSessions: number;
  masteredTopics: number;
  rewards: Reward[];
  onUpdateRewards: (rewards: Reward[]) => void;
}) {
  const [form, setForm] = useState<Reward | null>(null);
  const [filter, setFilter] = useState("all");
  const visible = rewards.filter(
    (r) =>
      filter === "all" ||
      (filter === "claimed"
        ? r.isClaimed
        : !r.isClaimed && streakDays >= r.requiredLevel),
  );
  const milestones = [
    {
      name: "Primeira sessão",
      value: completedSessions,
      target: 1,
      detail: "Conclua uma sessão de estudo.",
    },
    {
      name: "Uma semana de constância",
      value: streakDays,
      target: 7,
      detail: "Registre sete dias seguidos de estudo.",
    },
    {
      name: "Dez conteúdos dominados",
      value: masteredTopics,
      target: 10,
      detail: "Marque dez assuntos como dominados.",
    },
  ];
  return (
    <div className="screen-stack">
      <PageHeader
        title={mode === "achievements" ? "Conquistas" : "Recompensas"}
        accent={mode === "achievements" ? "da subida" : "da jornada"}
        description={
          mode === "achievements"
            ? "Acompanhe os marcos da sua jornada e celebre cada avanço."
            : "Defina como você vai se presentear ao avançar na sua subida."
        }
        action={
          mode === "rewards" ? <button
            className="button-primary"
            onClick={() =>
              setForm({
                id: crypto.randomUUID(),
                title: "",
                description: "",
                requiredLevel: 7,
                isClaimed: false,
              })
            }
          >
            <Plus size={16} />
            Criar recompensa
          </button> : undefined
        }
      />
      {mode === "achievements" && <section className="metrics-grid three workbench-light">
        <Metric label="Dias de constância" value={streakDays} />
        <Metric label="Sessões concluídas" value={completedSessions} />
        <Metric
          label="Conteúdos dominados"
          value={masteredTopics}
        />
      </section>}
      {mode === "achievements" && <section className="milestones-grid">
        {milestones.map((m) => (
          <article
            className={`milestone ${m.value >= m.target ? "achieved" : ""}`}
            key={m.name}
          >
            <span className="milestone-symbol">
              {m.value >= m.target ? <Check size={22} /> : <Gift size={22} />}
            </span>
            <h2>{m.name}</h2>
            <p>{m.detail}</p>
            <div className="progress-track">
              <span
                style={{
                  width: `${Math.min(100, (m.value / m.target) * 100)}%`,
                }}
              />
            </div>
            <small>
              {Math.min(m.value, m.target)}/{m.target} ·{" "}
              {m.value >= m.target ? "Concluído" : "Em andamento"}
            </small>
          </article>
        ))}
      </section>}
      {mode === "rewards" && <>
      <section className="metrics-grid three workbench-light">
        <Metric label="Dias de constância" value={streakDays} />
        <Metric label="Disponíveis" value={rewards.filter((r) => !r.isClaimed && streakDays >= r.requiredLevel).length} />
        <Metric label="Resgatadas" value={rewards.filter((r) => r.isClaimed).length} />
      </section>
      <div className="section-heading rewards-heading">
        <div>
          <h2>Recompensas</h2>
          <p>Registre como você vai se presentear por cada conquista.</p>
        </div>
      </div>
      <div
        className="section-tabs"
        role="group"
        aria-label="Filtrar recompensas"
      >
        {[
          ["all", "Todas"],
          ["available", "Disponíveis"],
          ["claimed", "Resgatadas"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={filter === id ? "active" : ""}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="rewards-grid">
        {visible.map((r) => (
          <article className="surface-panel reward-card" key={r.id}>
            <header>
              <span>
                {r.isClaimed
                  ? "Resgatada"
                  : streakDays >= r.requiredLevel
                    ? "Disponível"
                    : `${r.requiredLevel} dias de constância`}
              </span>
              <button
                className="icon-button danger"
                aria-label={`Excluir recompensa ${r.title}`}
                onClick={() => {
                  if (confirm("Excluir esta recompensa?"))
                    onUpdateRewards(rewards.filter((v) => v.id !== r.id));
                }}
              >
                <Trash2 size={16} />
              </button>
            </header>
            <h2>{r.title}</h2>
            <p>{r.description}</p>
            <button
              className={
                streakDays >= r.requiredLevel && !r.isClaimed
                  ? "button-primary"
                  : "button-secondary"
              }
              disabled={r.isClaimed || streakDays < r.requiredLevel}
              onClick={() =>
                onUpdateRewards(
                  rewards.map((v) =>
                    v.id === r.id
                      ? {
                          ...v,
                          isClaimed: true,
                          claimedAt: new Date().toISOString(),
                        }
                      : v,
                  ),
                )
              }
            >
              {r.isClaimed ? (
                <>
                  <Check size={16} />
                  Resgatada
                </>
              ) : streakDays < r.requiredLevel ? (
                <>
                  <Lock size={16} />
                  Em andamento
                </>
              ) : (
                "Resgatar recompensa"
              )}
            </button>
          </article>
        ))}
      </div>
      {!visible.length && (
        <EmptyState
          title={
            rewards.length
              ? "Nenhuma recompensa neste filtro"
              : "Suas recompensas ficam aqui"
          }
        >
          Você pode criar uma recompensa para celebrar uma meta de constância.
        </EmptyState>
      )}
      {form && (
        <Modal title="Criar recompensa" onClose={() => setForm(null)}>
          <form
            className="app-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.title.trim()) return;
              onUpdateRewards([
                ...rewards,
                { ...form, title: form.title.trim() },
              ]);
              setForm(null);
            }}
          >
            <label>
              Recompensa
              <input
                required
                maxLength={100}
                placeholder="Ex.: Uma ida ao cinema"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              Descrição (opcional)
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label>
              Meta de dias seguidos de estudo
              <input
                required
                type="number"
                min="1"
                max="3650"
                step="1"
                value={form.requiredLevel}
                onChange={(e) =>
                  setForm({ ...form, requiredLevel: Number(e.target.value) })
                }
              />
            </label>
            <div className="form-actions">
              <button
                className="button-secondary"
                type="button"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>
              <button className="button-primary" type="submit">
                Criar recompensa
              </button>
            </div>
          </form>
        </Modal>
      )}
      </>}
    </div>
  );
}
