import type { StudyData } from "../hooks/useStudyData";
import type { LearningGoalConfig } from "./learningGoals";
import { curriculum } from "./journey";
import { masteryEvidence } from "./retention";
import type { StudyRange } from "./studyRange";

/** The universal radar uses PAC content validation, never unverified exam scores. */
export function universalRadarAxes(data: StudyData, config: LearningGoalConfig, range?: StudyRange) {
  const evidence = masteryEvidence(data, range);
  const subjects = new Map(data.pillarsData.map((subject) => [subject.name, subject.area]));
  const items = curriculum(data);
  const topicAreas = new Map(data.topics.map((topic) => [topic.id, topic.area]));
  return config.areas.map((area) => {
    const matching = items.filter((item) => {
      const contentArea = item.id ? topicAreas.get(item.id) : subjects.get(item.subjectName);
      return contentArea === area.label || contentArea === area.id;
    });
    const weight = matching.reduce((sum, item) => sum + item.weight, 0);
    const validated = matching.reduce((sum, item) => sum + (item.id && evidence.get(item.id) ? item.weight : 0), 0);
    return {
      key: area.id, label: area.label, unit: "%", ceiling: 100,
      current: weight > 0 ? Math.round(1000 * validated / weight) / 10 : null,
      goal: weight > 0 ? 100 : null,
    };
  });
}

/** A second radar follows the subjects the learner actually added to the mountain. */
export function subjectRadarAxes(data: StudyData, range?: StudyRange) {
  const evidence = masteryEvidence(data, range);
  const items = curriculum(data);
  const names = new Map<string, string>();
  for (const subject of data.pillarsData) names.set(subject.name.trim().toLocaleLowerCase("pt-BR"), subject.name.trim());
  for (const item of items) {
    const name = item.subjectName.trim();
    names.set(name.toLocaleLowerCase("pt-BR"), names.get(name.toLocaleLowerCase("pt-BR")) ?? name);
  }
  return [...names].map(([key, label]) => {
    const matching = items.filter((item) => item.subjectName.trim().toLocaleLowerCase("pt-BR") === key);
    const total = matching.reduce((sum, item) => sum + item.weight, 0);
    const validated = matching.reduce((sum, item) => sum + (item.id && evidence.get(item.id) ? item.weight : 0), 0);
    return {
      key, label, unit: "%", ceiling: 100,
      current: total > 0 ? Math.round(1000 * validated / total) / 10 : null,
      goal: total > 0 ? 100 : null,
    };
  });
}
