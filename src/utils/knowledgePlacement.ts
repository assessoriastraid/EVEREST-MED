import type { SubjectInfo } from "../data/subjectPillarsData";
import type { StudyTopic } from "../types";
import type { LearningGoalConfig } from "./learningGoals";

/** Legacy ENEM content can keep its original area without expanding the goal's score areas. */
export function validKnowledgePlacement(
  config: LearningGoalConfig,
  pillars: readonly SubjectInfo[],
  topics: readonly StudyTopic[],
  previousPillars: readonly SubjectInfo[],
  previousTopics: readonly StudyTopic[],
): boolean {
  const areaNames = new Set(config.areas.map((area) => area.label));
  const oldPillars = new Map(previousPillars.map((subject) => [subject.id, subject.area]));
  const oldTopics = new Map(previousTopics.map((topic) => [topic.id, topic.area]));
  const allowedArea = (area: string, previous?: string) =>
    typeof area === "string" && !!area.trim() && (areaNames.has(area) || previous === area);
  return pillars.every((subject) => subject.name.trim() &&
    allowedArea(subject.area, oldPillars.get(subject.id)) &&
    subject.levels.every((level) => level.title.trim() && level.sublevels.every((name) => name.trim()))) &&
    topics.every((topic) => topic.name.trim() && allowedArea(topic.area, oldTopics.get(topic.id)));
}
