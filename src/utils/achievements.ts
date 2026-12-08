import type { StudyData } from "../hooks/useStudyData";
import { attendance } from "./journey";
import { masteryEvidence } from "./retention";

export const achievementMetrics = {
  streak: "Dias seguidos de estudo",
  sessions: "Sessões concluídas",
  mastery: "Conteúdos dominados",
} as const;

export type AchievementMetric = keyof typeof achievementMetrics;
export type Achievement = {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  target: number;
  isClaimed?: boolean;
  claimedAt?: string;
};

const defaults: Achievement[] = [
  { id: "first-session", title: "Primeiro passo", description: "Conclua sua primeira sessão de estudo.", metric: "sessions", target: 1 },
  { id: "five-sessions", title: "Ritmo inicial", description: "Conclua 5 sessões de estudo.", metric: "sessions", target: 5 },
  { id: "ten-sessions", title: "Foco em construção", description: "Conclua 10 sessões de estudo.", metric: "sessions", target: 10 },
  { id: "twenty-sessions", title: "Estudo consistente", description: "Conclua 20 sessões de estudo.", metric: "sessions", target: 20 },
  { id: "thirty-sessions", title: "Trinta ciclos", description: "Conclua 30 sessões de estudo.", metric: "sessions", target: 30 },
  { id: "fifty-sessions", title: "Meio século de foco", description: "Conclua 50 sessões de estudo.", metric: "sessions", target: 50 },
  { id: "seventy-five-sessions", title: "Ritmo de elite", description: "Conclua 75 sessões de estudo.", metric: "sessions", target: 75 },
  { id: "hundred-sessions", title: "Cem passos acima", description: "Conclua 100 sessões de estudo.", metric: "sessions", target: 100 },
  { id: "first-day", title: "Chama acesa", description: "Registre 1 dia de estudo.", metric: "streak", target: 1 },
  { id: "three-days", title: "Três dias firmes", description: "Registre 3 dias seguidos de estudo.", metric: "streak", target: 3 },
  { id: "one-week", title: "Uma semana de constância", description: "Registre 7 dias seguidos de estudo.", metric: "streak", target: 7 },
  { id: "ten-days", title: "Dez dias no caminho", description: "Registre 10 dias seguidos de estudo.", metric: "streak", target: 10 },
  { id: "two-weeks", title: "Duas semanas de força", description: "Registre 14 dias seguidos de estudo.", metric: "streak", target: 14 },
  { id: "three-weeks", title: "Três semanas de foco", description: "Registre 21 dias seguidos de estudo.", metric: "streak", target: 21 },
  { id: "four-weeks", title: "Quatro semanas de disciplina", description: "Registre 28 dias seguidos de estudo.", metric: "streak", target: 28 },
  { id: "thirty-three-days", title: "Chama lendária", description: "Complete o ciclo de 33 dias seguidos.", metric: "streak", target: 33 },
  { id: "sixty-days", title: "Constância inabalável", description: "Registre 60 dias seguidos de estudo.", metric: "streak", target: 60 },
  { id: "first-mastered", title: "Primeiro domínio", description: "Domine 1 conteúdo da jornada.", metric: "mastery", target: 1 },
  { id: "five-mastered", title: "Base sólida", description: "Domine 5 conteúdos da jornada.", metric: "mastery", target: 5 },
  { id: "ten-mastered", title: "Dez conteúdos dominados", description: "Domine 10 conteúdos da jornada.", metric: "mastery", target: 10 },
  { id: "twenty-mastered", title: "Conhecimento em expansão", description: "Domine 20 conteúdos da jornada.", metric: "mastery", target: 20 },
  { id: "thirty-five-mastered", title: "Trilha dominada", description: "Domine 35 conteúdos da jornada.", metric: "mastery", target: 35 },
  { id: "fifty-mastered", title: "Cinquenta vitórias", description: "Domine 50 conteúdos da jornada.", metric: "mastery", target: 50 },
  { id: "seventy-five-mastered", title: "Mente afiada", description: "Domine 75 conteúdos da jornada.", metric: "mastery", target: 75 },
  { id: "hundred-mastered", title: "Cem conteúdos dominados", description: "Domine 100 conteúdos da jornada.", metric: "mastery", target: 100 },
];

export function achievementProgress(data: StudyData) {
  const evidence = masteryEvidence(data);
  return {
    streak: Object.keys(data.attendanceHistory).length ? attendance(data).best : data.streakDays,
    sessions: data.fiveStepSessions.filter((session) => !session.interrupted).length,
    mastery: data.topics.filter((topic) => evidence.get(topic.id)).length,
  };
}

export function listAchievements(data: StudyData) {
  const saved = new Map((data.achievements ?? []).map((item) => [item.id, item]));
  const defaultIds = new Set(defaults.map((item) => item.id));
  return [
    ...defaults.filter((item) => !data.hiddenAchievementIds?.includes(item.id))
      .map((item) => ({ ...item, ...saved.get(item.id) })),
    ...(data.achievements ?? []).filter((item) => !defaultIds.has(item.id)),
  ];
}

export function updateAchievement(data: StudyData, id: string, patch: Pick<Achievement, "title" | "description" | "metric" | "target">): StudyData {
  const original = listAchievements(data).find((item) => item.id === id);
  if (!original) return data;
  const goalChanged = original.metric !== patch.metric || original.target !== patch.target;
  const updated = { ...original, ...patch, isClaimed: goalChanged ? false : original.isClaimed, claimedAt: goalChanged ? undefined : original.claimedAt };
  const stored = data.achievements ?? [];
  return { ...data, achievements: stored.some((item) => item.id === id)
    ? stored.map((item) => item.id === id ? updated : item)
    : [...stored, updated] };
}

export function claimAchievement(data: StudyData, id: string, claimedAt = new Date().toISOString()): StudyData {
  const item = listAchievements(data).find((entry) => entry.id === id);
  if (!item || item.isClaimed || achievementProgress(data)[item.metric] < item.target) return data;
  const claimed = { ...item, isClaimed: true, claimedAt };
  const stored = data.achievements ?? [];
  return { ...data, achievements: stored.some((entry) => entry.id === id)
    ? stored.map((entry) => entry.id === id ? claimed : entry)
    : [...stored, claimed] };
}

export function deleteAchievement(data: StudyData, id: string): StudyData {
  if (defaults.some((item) => item.id === id)) {
    if (data.hiddenAchievementIds?.includes(id)) return data;
    return { ...data, hiddenAchievementIds: [...(data.hiddenAchievementIds ?? []), id], achievements: data.achievements?.filter((item) => item.id !== id) };
  }
  return { ...data, achievements: data.achievements?.filter((item) => item.id !== id) };
}
