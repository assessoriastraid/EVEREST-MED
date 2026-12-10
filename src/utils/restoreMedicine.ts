import type { StudyData } from "../hooks/useStudyData";
import { SUBJECTS_PILLARS_DATA } from "../data/subjectPillarsData";
import { initialStudyTopics } from "./initialStudyData";

const key = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

export function restoreMedicine(templateId: string, data: StudyData): StudyData {
  // The caller identifies the ENEM template by stable id. The legacy spelling is
  // retained for old callers and backups, never inferred from a new goal's name.
  if (!["enem", "medicina"].includes(key(templateId)) || data.medicinaCatalogVersion === 1)
    return data;
  const topicIds = new Set(data.topics.map(({ id }) => id));
  const topicNames = new Set(
    data.topics.map((topic) => `${key(topic.subjectName)}:${key(topic.name)}`),
  );
  const restoredTopics = initialStudyTopics
    .filter(
      (topic) =>
        !topicIds.has(topic.id) &&
        !topicNames.has(`${key(topic.subjectName)}:${key(topic.name)}`),
    )
    .map(({ id, name, subjectName, area, incidence, notes, sublevels }) => ({
      id,
      name,
      subjectName,
      area,
      incidence,
      notes,
      sublevels: sublevels ? [...sublevels] : undefined,
      status: "Pendente" as const,
      level: 1,
    }));

  const pillarsData = [...data.pillarsData];
  for (const original of SUBJECTS_PILLARS_DATA) {
    const index = pillarsData.findIndex(
      (subject) =>
        subject.id === original.id || key(subject.name) === key(original.name),
    );
    if (index < 0) {
      pillarsData.push(original);
      continue;
    }
    const subject = pillarsData[index];
    const levels = [...subject.levels];
    for (const originalLevel of original.levels) {
      const levelIndex = levels.findIndex(
        ({ level }) => level === originalLevel.level,
      );
      if (levelIndex < 0) {
        levels.push(originalLevel);
        continue;
      }
      const existing = levels[levelIndex];
      const known = new Set(existing.sublevels.map(key));
      levels[levelIndex] = {
        ...existing,
        sublevels: [
          ...existing.sublevels,
          ...originalLevel.sublevels.filter((name) => !known.has(key(name))),
        ],
      };
    }
    pillarsData[index] = { ...subject, levels };
  }

  return {
    ...data,
    topics: [...data.topics, ...restoredTopics],
    pillarsData,
    medicinaCatalogVersion: 1,
  };
}
