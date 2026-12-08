import type { Reward, StudyData } from "../hooks/useStudyData";
import { achievementProgress } from "./achievements";

const defaults: Reward[] = [
  { id: "reward-streak-2", title: "Pausa com café", description: "Reserve um intervalo tranquilo para seu café favorito.", metric: "streak", requiredLevel: 2, isClaimed: false },
  { id: "reward-streak-5", title: "Noite de filme", description: "Escolha um filme para aproveitar sem culpa.", metric: "streak", requiredLevel: 5, isClaimed: false },
  { id: "reward-streak-8", title: "Caminhada especial", description: "Separe um tempo para caminhar em um lugar de que gosta.", metric: "streak", requiredLevel: 8, isClaimed: false },
  { id: "reward-streak-11", title: "Refeição favorita", description: "Celebre com uma refeição que você aprecia.", metric: "streak", requiredLevel: 11, isClaimed: false },
  { id: "reward-streak-14", title: "Tarde livre", description: "Planeje uma tarde de descanso na agenda.", metric: "streak", requiredLevel: 14, isClaimed: false },
  { id: "reward-streak-18", title: "Passeio diferente", description: "Conheça um lugar novo perto de você.", metric: "streak", requiredLevel: 18, isClaimed: false },
  { id: "reward-streak-22", title: "Dia de autocuidado", description: "Faça uma atividade que ajude a recuperar as energias.", metric: "streak", requiredLevel: 22, isClaimed: false },
  { id: "reward-streak-28", title: "Programa com quem importa", description: "Reserve um momento para celebrar com alguém querido.", metric: "streak", requiredLevel: 28, isClaimed: false },
  { id: "reward-streak-33", title: "Celebração da chama", description: "Comemore o ciclo completo de 33 dias.", metric: "streak", requiredLevel: 33, isClaimed: false },
  { id: "reward-sessions-3", title: "Playlist nova", description: "Monte uma playlist para acompanhar seu descanso.", metric: "sessions", requiredLevel: 3, isClaimed: false },
  { id: "reward-sessions-8", title: "Episódio favorito", description: "Assista a um episódio da série que gosta.", metric: "sessions", requiredLevel: 8, isClaimed: false },
  { id: "reward-sessions-15", title: "Lanche especial", description: "Escolha um lanche para marcar o progresso.", metric: "sessions", requiredLevel: 15, isClaimed: false },
  { id: "reward-sessions-25", title: "Pausa criativa", description: "Dedique um tempo a um hobby fora dos estudos.", metric: "sessions", requiredLevel: 25, isClaimed: false },
  { id: "reward-sessions-40", title: "Cinema ou teatro", description: "Planeje uma saída cultural quando puder.", metric: "sessions", requiredLevel: 40, isClaimed: false },
  { id: "reward-sessions-60", title: "Dia de aventura", description: "Faça um passeio que esteja querendo experimentar.", metric: "sessions", requiredLevel: 60, isClaimed: false },
  { id: "reward-sessions-80", title: "Fim de semana leve", description: "Reserve um período maior para descansar.", metric: "sessions", requiredLevel: 80, isClaimed: false },
  { id: "reward-sessions-120", title: "Grande comemoração", description: "Celebre o caminho percorrido do seu jeito.", metric: "sessions", requiredLevel: 120, isClaimed: false },
  { id: "reward-mastery-3", title: "Tempo ao ar livre", description: "Faça uma pausa em um espaço aberto.", metric: "mastery", requiredLevel: 3, isClaimed: false },
  { id: "reward-mastery-8", title: "Jogo sem pressa", description: "Aproveite um jogo ou passatempo favorito.", metric: "mastery", requiredLevel: 8, isClaimed: false },
  { id: "reward-mastery-15", title: "Livro por prazer", description: "Leia algo escolhido só por vontade.", metric: "mastery", requiredLevel: 15, isClaimed: false },
  { id: "reward-mastery-25", title: "Encontro especial", description: "Marque um encontro ou conversa com alguém querido.", metric: "mastery", requiredLevel: 25, isClaimed: false },
  { id: "reward-mastery-40", title: "Experiência nova", description: "Experimente uma atividade diferente dos estudos.", metric: "mastery", requiredLevel: 40, isClaimed: false },
  { id: "reward-mastery-60", title: "Dia de celebração", description: "Planeje um dia para reconhecer sua evolução.", metric: "mastery", requiredLevel: 60, isClaimed: false },
  { id: "reward-mastery-90", title: "Viagem curta", description: "Organize uma saída ou viagem curta, se fizer sentido.", metric: "mastery", requiredLevel: 90, isClaimed: false },
  { id: "reward-mastery-130", title: "Marco pessoal", description: "Escolha uma comemoração à altura do seu esforço.", metric: "mastery", requiredLevel: 130, isClaimed: false },
];

export function listRewards(data: StudyData): Reward[] {
  const saved = new Map(data.rewards.map((reward) => [reward.id, reward]));
  const defaultIds = new Set(defaults.map((reward) => reward.id));
  return [
    ...defaults.filter((reward) => !data.hiddenRewardIds?.includes(reward.id))
      .map((reward) => ({ ...reward, ...saved.get(reward.id) })),
    ...data.rewards.filter((reward) => !defaultIds.has(reward.id)),
  ];
}

export function updateReward(data: StudyData, id: string, patch: Pick<Reward, "title" | "description" | "metric" | "requiredLevel">): StudyData {
  const original = listRewards(data).find((item) => item.id === id);
  if (!original) return data;
  const goalChanged = (original.metric ?? "streak") !== (patch.metric ?? "streak") || original.requiredLevel !== patch.requiredLevel;
  const updated = { ...original, ...patch, isClaimed: goalChanged ? false : original.isClaimed, claimedAt: goalChanged ? undefined : original.claimedAt };
  return { ...data, rewards: data.rewards.some((item) => item.id === id)
    ? data.rewards.map((item) => item.id === id ? updated : item)
    : [...data.rewards, updated] };
}

export function claimReward(data: StudyData, id: string, claimedAt = new Date().toISOString()): StudyData {
  const reward = listRewards(data).find((item) => item.id === id);
  if (!reward || reward.isClaimed || achievementProgress(data)[reward.metric ?? "streak"] < reward.requiredLevel) return data;
  const claimed = { ...reward, isClaimed: true, claimedAt };
  return { ...data, rewards: data.rewards.some((item) => item.id === id)
    ? data.rewards.map((item) => item.id === id ? claimed : item)
    : [...data.rewards, claimed] };
}

export function deleteReward(data: StudyData, id: string): StudyData {
  if (defaults.some((reward) => reward.id === id)) {
    if (data.hiddenRewardIds?.includes(id)) return data;
    return { ...data, hiddenRewardIds: [...(data.hiddenRewardIds ?? []), id], rewards: data.rewards.filter((reward) => reward.id !== id) };
  }
  return { ...data, rewards: data.rewards.filter((reward) => reward.id !== id) };
}
