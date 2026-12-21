import type { SubjectInfo } from "../data/subjectPillarsData";
import type { StudyData } from "../hooks/useStudyData";
import { pillarContentKey, studyContentKey } from "./pac";
import { activityContentKey } from "./studyPlanActivities";

/** A completed plan counts as viewed, including activities saved before this rule existed. */
export function viewedPillarKeys(
  subjects: SubjectInfo[],
  seen: Record<string, boolean>,
  activities: StudyData["activities"],
  topics: StudyData["topics"],
) {
  const completed = new Set((activities ?? [])
    .filter((activity) => activity.done)
    .map((activity) => activityContentKey(activity, topics))
    .filter(Boolean));
  const viewed = new Set<string>();
  for (const subject of subjects) {
    for (const level of subject.levels) {
      for (const name of level.sublevels) {
        const key = pillarContentKey(subject, level.level, name);
        if (seen[key] || completed.has(studyContentKey(subject.name, name))) viewed.add(key);
      }
    }
  }
  return viewed;
}
