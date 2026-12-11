import type { StudyData } from "../hooks/useStudyData";
import type { LearningGoalConfig } from "./learningGoals";
import { curriculum } from "./journey";
import { masteryEvidence } from "./retention";

/** The universal radar uses PAC content validation, never unverified exam scores. */
export function universalRadarAxes(data: StudyData, config: LearningGoalConfig) {
  const evidence = masteryEvidence(data);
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
