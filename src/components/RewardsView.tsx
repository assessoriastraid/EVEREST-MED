import { useState } from "react";
import { Award, Check, LockKeyhole, Medal, Plus, Trophy, Trash2 } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import {
  achievementMetrics, achievementProgress, deleteAchievement, listAchievements,
  type AchievementMetric,
} from "../utils/achievements";
import { claimReward, deleteReward, listRewards } from "../utils/rewards";
import type { Update } from "./Protocol";
import { PageHeader, Metric, Modal, EmptyState } from "./ui/WorkspaceUI";
import "./rewards.css";

const icons = { sessions: Trophy, streak: Medal, mastery: Award };

type MilestoneForm = {
  title: string;
  description: string;
  metric: AchievementMetric;
  target: number;
};

export function RewardsView({ mode, objective, data, update }: {
  mode: "achievements" | "rewards";
  objective: string;
  data: StudyData;
  update: Update;
}) {
  const [form, setForm] = useState<MilestoneForm | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const achievements = mode === "achievements";
  const noun = achievements ? "conquista" : "recompensa";
  const createLabel = achievements ? "Criar nova conquista" : "Criar recompensa";
  const { streak, sessions, mastery } = achievementProgress(data);
  const progress = { streak, sessions, mastery };
  const cards = achievements
    ? listAchievements(data).map((item) => ({
        ...item,
        value: progress[item.metric],
        done: progress[item.metric] >= item.target,
        available: false,
        icon: icons[item.metric],
      }))
    : listRewards(data).map((reward) => ({
        ...reward,
        target: reward.requiredLevel,
        value: reward.isClaimed ? reward.requiredLevel : progress[reward.metric ?? "streak"],
        done: reward.isClaimed,
        available: !reward.isClaimed && progress[reward.metric ?? "streak"] >= reward.requiredLevel,
        icon: icons[reward.metric ?? "streak"],
      }));
  const doneCount = cards.filter((card) => card.done).length;
  const pendingCount = cards.length - doneCount;
  const visible = filter === "all" ? cards : cards.filter((card) => card.done === (filter === "done"));
  const filters = [
    ["all", "Todas"],
    ["pending", achievements ? "Em andamento" : "Pendentes"],
    ["done", achievements ? "Concluídas" : "Resgatadas"],
  ] as const;

  function create() {
    if (!form) return;
    const title = form.title.trim();
    if (!title || !Number.isInteger(form.target) || form.target < 1 || form.target > 3650) return;
    const id = crypto.randomUUID();
    const description = form.description.trim();
    update((current) => achievements
      ? { ...current, achievements: [...(current.achievements ?? []), { ...form, id, title, description }] }
      : { ...current, rewards: [...current.rewards, { id, title, description, metric: form.metric, requiredLevel: form.target, isClaimed: false }] },
    );
    setFilter("all");
    setForm(null);
  }

  function claim(id: string) {
    update((current) => claimReward(current, id));
  }

  return (
    <div className="screen-stack awards-page">
      <PageHeader
        eyebrow={`EVERESTY · ${objective}`}
        title={achievements ? "Conquistas" : "Recompensas"}
        accent={achievements ? "da subida" : "da jornada"}
        description={achievements
          ? "Acompanhe os marcos da sua jornada e celebre cada avanço."
          : "Acompanhe as recompensas sugeridas e crie as suas ao avançar."}
        action={(
          <button type="button" className="button-primary awards-primary" onClick={() =>
            setForm({ title: "", description: "", metric: achievements ? "sessions" : "streak", target: achievements ? 1 : 7 })
          }>
            <Plus size={17} aria-hidden="true" />{createLabel}
          </button>
        )}
      />
      <section className={`metrics-grid ${achievements ? "four" : "three"} workbench-light`} aria-label="Resumo">
        {achievements ? (
          <>
            <Metric label="Maior sequência" value={streak} />
            <Metric label="Sessões concluídas" value={sessions} />
            <Metric label="Conteúdos dominados" value={mastery} />
            <Metric
              label="Total de conquistas"
              value={cards.length}
              detail={`${doneCount} ${doneCount === 1 ? "concluída" : "concluídas"} · ${pendingCount} em andamento`}
            />
          </>
        ) : (
          <>
            <Metric label="Total de recompensas" value={cards.length} />
            <Metric label="Pendentes" value={pendingCount} />
            <Metric label="Resgatadas" value={doneCount} />
          </>
        )}
      </section>
      <div className="section-tabs awards-filters" role="group" aria-label={`Filtrar ${noun}s`}>
        {filters.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      {visible.length > 0 ? (
        <section className="awards-grid" aria-label={achievements ? "Conquistas" : "Recompensas"}>
          {visible.map((card) => {
            const current = Math.max(0, Math.min(card.value, card.target));
            const status = card.done
              ? (achievements ? "Concluído" : "Resgatada")
              : (card.available ? "Pronta para resgatar" : "Bloqueada");
            const Icon = card.icon;
            return (
              <article className="surface-panel award-card" data-reached={card.done || card.available} data-locked={!card.done && !card.available} key={card.id}>
                <header>
                  <span className="award-symbol"><Icon size={24} strokeWidth={1.7} aria-hidden="true" /></span>
                  {!card.done && !card.available && <span className="award-lock" title="Ainda não desbloqueada"><LockKeyhole size={16} aria-hidden="true" /><span>Bloqueada</span></span>}
                  <button type="button" className="icon-button award-delete" aria-label={`Excluir ${noun} ${card.title}`} onClick={() => {
                    if (window.confirm(`Excluir ${noun} “${card.title}”?`)) {
                      update((current) => achievements
                        ? deleteAchievement(current, card.id)
                        : deleteReward(current, card.id),
                      );
                    }
                  }}><Trash2 size={16} aria-hidden="true" /></button>
                </header>
                <div className="award-copy">
                  <h2>{card.title}</h2>
                  {card.description && <p>{card.description}</p>}
                </div>
                <div className="award-progress">
                  <progress max={card.target} value={current} aria-label={`Progresso de ${card.title}`} />
                  <div className="award-progress-details">
                    <span className="award-status" data-reached={card.done || card.available}>
                      {card.done && <Check size={14} aria-hidden="true" />}{current}/{card.target} · {status}
                    </span>
                    <small>{achievementMetrics[card.metric ?? "streak"]}</small>
                  </div>
                </div>
                {card.available && (
                  <button type="button" className="button-primary awards-primary" onClick={() => claim(card.id)}>
                    Resgatar recompensa
                  </button>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        <EmptyState title={cards.length ? `Nenhuma ${noun} neste filtro` : `Suas ${noun}s ficam aqui`} />
      )}
      {form && (
        <Modal title={createLabel} onClose={() => setForm(null)}>
          <form className="app-form" onSubmit={(event) => { event.preventDefault(); create(); }}>
            <label>
              {achievements ? "Nome da conquista" : "Nome da recompensa"}
              <input required maxLength={100} value={form.title}
                placeholder={achievements ? "Ex.: Dez sessões de foco" : "Ex.: Uma ida ao cinema"}
                onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </label>
            <label>
              Descrição (opcional)
              <textarea rows={3} value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </label>
            <label>
              Acompanhar
              <select value={form.metric} onChange={(event) => setForm({ ...form, metric: event.target.value as AchievementMetric })}>
                {Object.entries(achievementMetrics).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label>
              Quantidade da meta
              <input required type="number" min={1} max={3650} step={1} value={form.target}
                onChange={(event) => setForm({ ...form, target: Number(event.target.value) })} />
            </label>
            <div className="form-actions">
              <button type="button" className="button-secondary" onClick={() => setForm(null)}>Cancelar</button>
              <button type="submit" className="button-primary awards-primary">{createLabel}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
