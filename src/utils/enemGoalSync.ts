import type { StudyData } from "../hooks/useStudyData";
import { legacyGoalConfig, type LearningGoalConfig, type LearningMetric } from "./learningGoals";
import { plannedEssayCount } from "./essays";

const controlled = (id: string) => id === "overall-score" || id === "essay-score" ||
  id === "mocks-weekly" || id === "mocks-monthly" ||
  id.startsWith("area-score:") || id.startsWith("area-correct:");

/** Keep the existing ENEM forms and their calculations as the source of truth when they are saved. */
export function enemConfigFromLegacy(data: StudyData): StudyData {
  const config = data.learningGoal;
  if (!config || config.templateId !== "enem") return data;
  const derived = legacyGoalConfig(config.id, config.identification.name, data);
  const original = new Map(config.metrics.map((metric) => [metric.id, metric]));
  const metrics: LearningMetric[] = derived.metrics.map((metric) => {
    const existing = original.get(metric.id);
    return existing?.kind === "quantitative" && metric.kind === "quantitative"
      ? { ...existing, target: metric.target, completion: metric.completion } : metric;
  });
  for (const metric of config.metrics) if (!controlled(metric.id)) metrics.push(metric);
  return { ...data, learningGoal: { ...config, metrics } };
}

/** Editing the universal configuration updates the established ENEM dashboard inputs. */
export function enemLegacyFromConfig(data: StudyData, config: LearningGoalConfig): StudyData {
  if (config.templateId !== "enem") return data;
  const target = (id: string) => {
    const metric = config.metrics.find((item) => item.id === id);
    return metric?.kind === "quantitative" ? metric.target : undefined;
  };
  const weekly = target("mocks-weekly") ?? data.examGoals?.mockWeekly;
  const monthly = target("mocks-monthly") ?? data.examGoals?.mockMonthly;
  const areaScores = { ...data.examGoals?.areaScores };
  const areaCorrect = { ...data.examGoals?.areaCorrect };
  for (const area of config.areas) {
    const score = target(`area-score:${area.id}`);
    const correct = target(`area-correct:${area.id}`);
    if (score !== undefined) areaScores[area.label] = score;
    if (correct !== undefined) areaCorrect[area.label] = correct;
  }
  return {
    ...data,
    targetScore: target("overall-score") ?? data.targetScore,
    examGoals: { ...data.examGoals, mockWeekly: weekly, mockMonthly: monthly,
      mockCount: data.plan ? plannedEssayCount(data.plan, { weekly, monthly }) ?? undefined : data.examGoals?.mockCount,
      areaScores, areaCorrect },
    essaySettings: { ...data.essaySettings, target: target("essay-score") ?? data.essaySettings?.target },
  };
}
