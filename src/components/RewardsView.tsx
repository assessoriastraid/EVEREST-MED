import { useEffect, useState } from "react";
import { Award, Check, LockKeyhole, Medal, Pencil, Plus, Trophy, Trash2 } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import {
  achievementMetrics, achievementProgress, claimAchievement, deleteAchievement, listAchievements, updateAchievement,
  type AchievementMetric,
} from "../utils/achievements";
import { claimReward, deleteReward, listRewards, updateReward } from "../utils/rewards";
import type { Update } from "./Protocol";
import { PageHeader, Metric, Modal, EmptyState } from "./ui/WorkspaceUI";
import { AnimatedValue } from "./ui/AnimatedValue";
import "./rewards.css";

const icons = { sessions: Trophy, streak: Medal, mastery: Award };

type MilestoneForm = {
  id?: string;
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
  const [filter, setFilter] = useState<"all" | "pending" | "ready" | "claimed">("all");
  useEffect(() => { setFilter("all"); setForm(null); }, [mode]);
  const achievements = mode === "achievements";
  const noun = achievements ? "conquista" : "recompensa";
  const createLabel = achievements ? "Criar nova conquista" : "Criar recompensa";
  const { streak, sessions, mastery } = achievementProgress(data);
  const progress = { streak, sessions, mastery };
  const cards = achievements
    ? listAchievements(data).map((item) => ({
        ...item,
        value: item.isClaimed ? item.target : progress[item.metric],
        done: !!item.isClaimed,
        available: !item.isClaimed && progress[item.metric] >= item.target,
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
  const readyCount = cards.filter((card) => card.available).length;
  const pendingCount = cards.length - doneCount - readyCount;
  const visible = cards.filter((card) => filter === "all" ||
    filter === "pending" && !card.done && !card.available ||
    filter === "ready" && card.available ||
    filter === "claimed" && card.done).sort((a, b) => {
      const rank = (card: typeof a) => card.available ? 0 : card.done ? 2 : 1;
      const difference = rank(a) - rank(b);
      if (difference) return difference;
      if (!a.done && !a.available) {
        const proximity = b.value / b.target - a.value / a.target;
        if (proximity) return proximity;
        const remaining = (a.target - a.value) - (b.target - b.value);
        if (remaining) return remaining;
      }
      return a.title.localeCompare(b.title, "pt-BR");
    });
  const filters = [
    ["all", "Todas"],
    ["pending", "Em andamento"],
    ["ready", achievements ? "Conquistadas" : "Concluídas"],
    ["claimed", "Resgatadas"],
  ] as const;

  function saveForm() {
    if (!form) return;
    const title = form.title.trim();
    if (!title || !Number.isInteger(form.target) || form.target < 1 || form.target > 3650) return;
    const description = form.description.trim();
    update((current) => {
      if (form.id) return achievements
        ? updateAchievement(current, form.id, { title, description, metric: form.metric, target: form.target })
        : updateReward(current, form.id, { title, description, metric: form.metric, requiredLevel: form.target });
      const id = crypto.randomUUID();
      return achievements
        ? { ...current, achievements: [...(current.achievements ?? []), { id, title, description, metric: form.metric, target: form.target }] }
        : { ...current, rewards: [...current.rewards, { id, title, description, metric: form.metric, requiredLevel: form.target, isClaimed: false }] };
    });
    setFilter("all");
    setForm(null);
  }

  function claim(id: string) {
    update((current) => achievements ? claimAchievement(current, id) : claimReward(current, id));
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
      <section className="metrics-grid four workbench-light awards-summary" aria-label="Resumo">
        <div className="awards-summary-featured" data-active={readyCount > 0}><Metric label={achievements ? "Conquistadas" : "Concluídas"} value={readyCount} detail="Prontas para resgatar" /></div>
        <Metric label={achievements ? "Total de conquistas" : "Total de recompensas"} value={cards.length} />
        <Metric label="Em andamento" value={pendingCount} />
        <Metric label="Resgatadas" value={doneCount} />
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
              ? "Resgatada"
              : (card.available ? achievements ? "Conquistada" : "Concluída" : "Em andamento");
            const Icon = card.icon;
            return (
              <article className="surface-panel award-card" data-reached={card.done || card.available} data-ready={card.available} data-claimed={card.done} data-locked={!card.done && !card.available} key={card.id}>
                <header>
                  <span className="award-symbol"><Icon size={24} strokeWidth={1.7} aria-hidden="true" /></span>
                  {!card.done && !card.available && <span className="award-lock" title="Ainda não desbloqueada"><LockKeyhole size={16} aria-hidden="true" /><span>Bloqueada</span></span>}
                  <button type="button" className="icon-button award-edit" aria-label={`Editar ${noun} ${card.title}`} onClick={() => setForm({ id: card.id, title: card.title, description: card.description, metric: card.metric ?? "streak", target: card.target })}><Pencil size={16} aria-hidden="true" /></button>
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
                      {card.done && <Check size={14} aria-hidden="true" />}<AnimatedValue value={`${current}/${card.target}`} /> · {status}
                    </span>
                    <small>{achievementMetrics[card.metric ?? "streak"]}</small>
                  </div>
                </div>
                {card.available && (
                  <button type="button" className="button-primary awards-primary award-claim" onClick={() => claim(card.id)}>
                    {achievements ? "Resgatar conquista" : "Resgatar recompensa"}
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
        <Modal title={form.id ? `Editar ${noun}` : createLabel} onClose={() => setForm(null)}>
          <form className="app-form" onSubmit={(event) => { event.preventDefault(); saveForm(); }}>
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
              <button type="submit" className="button-primary awards-primary">{form.id ? "Salvar alterações" : createLabel}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
