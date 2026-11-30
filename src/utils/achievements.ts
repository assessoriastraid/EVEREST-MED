import type { StudyData } from "../hooks/useStudyData";
import { attendance } from "./journey";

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
};

const defaults: Achievement[] = [
  { id: "first-session", title: "Primeira sessão", description: "Conclua uma sessão de estudo.", metric: "sessions", target: 1 },
  { id: "one-week", title: "Uma semana de constância", description: "Registre sete dias seguidos de estudo.", metric: "streak", target: 7 },
  { id: "ten-mastered", title: "Dez conteúdos dominados", description: "Domine dez conteúdos da jornada.", metric: "mastery", target: 10 },
];

export function achievementProgress(data: StudyData) {
  return {
    streak: Object.keys(data.attendanceHistory).length ? attendance(data).current : data.streakDays,
    sessions: data.fiveStepSessions.filter((session) => !session.interrupted).length,
    mastery: data.topics.filter((topic) => topic.status === "Dominado").length,
  };
}

export function listAchievements(data: StudyData) {
  return [
    ...defaults.filter((item) => !data.hiddenAchievementIds?.includes(item.id)),
    ...(data.achievements ?? []),
  ];
}

export function deleteAchievement(data: StudyData, id: string): StudyData {
  if (defaults.some((item) => item.id === id)) {
    if (data.hiddenAchievementIds?.includes(id)) return data;
    return { ...data, hiddenAchievementIds: [...(data.hiddenAchievementIds ?? []), id] };
  }
  return { ...data, achievements: data.achievements?.filter((item) => item.id !== id) };
}
