import type { StudyData } from "../hooks/useStudyData";
import { studyContentKey } from "./pac";

export type StudyActivity = NonNullable<StudyData["activities"]>[number];

export function activityContentKey(activity: StudyActivity, topics: StudyData["topics"]) {
  if (activity.contentKey) return activity.contentKey;
  const topic = topics.find((item) => item.id === activity.topicId);
  return topic ? studyContentKey(topic.subjectName, topic.name) : "";
}
