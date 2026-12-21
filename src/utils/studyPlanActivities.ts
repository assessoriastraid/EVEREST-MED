import type { StudyData } from "../hooks/useStudyData";
import { studyContentKey } from "./pac";

export type StudyActivity = NonNullable<StudyData["activities"]>[number];

export function formatStudyTime(value: number) {
  const total = Math.max(0, Math.round(value));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return `${minutes}min`;
  return `${hours.toLocaleString("pt-BR")}h${minutes ? `${String(minutes).padStart(2, "0")}min` : ""}`;
}

export function activityContentKey(activity: StudyActivity, topics: StudyData["topics"]) {
  if (activity.contentKey) return activity.contentKey;
  const topic = topics.find((item) => item.id === activity.topicId);
  return topic ? studyContentKey(topic.subjectName, topic.name) : "";
}
