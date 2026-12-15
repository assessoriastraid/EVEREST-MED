import type { StudyData } from "../hooks/useStudyData";
import type { FiveStepSession } from "../types";
import { dateKey, parseStudyDate } from "./dates";

export const pacHistoryOutcomes = {
  passed: "Validação alcançada",
  failed: "Validação não alcançada",
  interrupted: "Ciclo interrompido",
} as const;

export function pacHistoryEntries(data: Pick<StudyData, "fiveStepSessions" | "topics" | "pillarsData">) {
  const topics = new Map(data.topics.map((topic) => [topic.id, topic]));
  const subjects = new Map(data.pillarsData.map((subject) => [subject.name, subject]));
  return data.fiveStepSessions.map((session) => {
    const topic = topics.get(session.topicId);
    const subject = session.pac?.subjectName ?? topic?.subjectName ?? "";
    const level = session.pac?.pillar ?? (topic?.subjectName === subject ? topic.level : undefined);
    const pillarTitle = subjects.get(subject)?.levels.find((pillar) => pillar.level === level)?.title;
    const recordedDate = parseStudyDate(session.date);
    const outcome = session.interrupted ? "interrupted" : session.passedValidation ? "passed" : "failed";
    return {
      session, subject, level, outcome,
      pillarTitle: pillarTitle ?? (level == null ? "" : `Pilar ${level}`),
      pillarKey: level == null ? "" : JSON.stringify([subject, level]),
      day: Number.isNaN(recordedDate.getTime()) ? "" : dateKey(recordedDate),
    } as const;
  }).sort((a, b) => b.day.localeCompare(a.day) || (b.session.recordedAt ?? 0) - (a.session.recordedAt ?? 0));
}

export type PacHistoryFilters = {
  query?: string;
  from: string;
  to: string;
  subject: string;
  pillar: string;
  outcome: "" | keyof typeof pacHistoryOutcomes;
};

export function filterPacHistory(entries: ReturnType<typeof pacHistoryEntries>, filters: PacHistoryFilters) {
  const query = filters.query?.trim().toLocaleLowerCase("pt-BR");
  return entries.filter((entry) =>
    (!query || `${entry.session.topicName} ${entry.subject} ${entry.pillarTitle}`.toLocaleLowerCase("pt-BR").includes(query)) &&
    (!filters.from || entry.day >= filters.from) &&
    (!filters.to || (entry.day !== "" && entry.day <= filters.to)) &&
    (!filters.subject || entry.subject === filters.subject) &&
    (!filters.pillar || entry.pillarKey === filters.pillar) &&
    (!filters.outcome || entry.outcome === filters.outcome),
  );
}
