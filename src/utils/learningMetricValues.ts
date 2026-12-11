import type { StudyData } from "../hooks/useStudyData";
import type { LearningGoalConfig, LearningMetric } from "./learningGoals";
import { moduleEnabled } from "./learningGoals";
import { learningRecords, validatedContent } from "./learningEvidence";
import { dateKey } from "./dates";

export type MetricValue = { metric: LearningMetric; value: number | string; maximum?: number; targetComparable: boolean };
const usable = (value: number | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/** Only supported sources yield values. Unrecorded and incompatible evidence stays blank. */
export function resolveMetric(metric: LearningMetric, config: LearningGoalConfig, data: StudyData, today = dateKey()): MetricValue | null {
  if (metric.source.kind === "manual") {
    if (metric.update.kind !== "manual") return null;
    if (metric.kind === "quantitative") return usable(metric.current) ? { metric, value: metric.current, targetComparable: true } : null;
    return metric.current?.trim() ? { metric, value: metric.current.trim(), targetComparable: false } : null;
  }
  if (metric.kind !== "quantitative" || metric.update.kind !== "automatic" || !moduleEnabled(config, metric.source.moduleId)) return null;
  const { moduleId, field } = metric.source;
  const history = data.questionHistory.filter((row) => row.date <= today);
  if (moduleId === "questions") {
    if (!history.length) return null;
    const count = history.reduce((sum, row) => sum + row.count, 0);
    const correct = history.reduce((sum, row) => sum + row.correct, 0);
    const value = field === "count" ? count : field === "correct" ? correct : field === "accuracy" && count > 0 ? 100 * correct / count : null;
    return value === null ? null : { metric, value, targetComparable: true };
  }
  if (moduleId === "method" && (field === "validated" || field === "ipc")) {
    const progress = validatedContent(data);
    if (!progress.total) return null;
    return { metric, value: field === "validated" ? progress.validated : progress.ipc ?? 0, targetComparable: true };
  }
  if (moduleId === "hours" && field === "hours") {
    const manual = (data.activities ?? []).filter((row) => row.kind === "hours" && row.date <= today).reduce((sum, row) => sum + (row.minutes ?? 0), 0);
    const pac = data.fiveStepSessions.filter((row) => row.date <= today).reduce((sum, row) => sum + (row.elapsedSeconds ?? 0) / 60, 0);
    const evidence = learningRecords(data).filter((row) => row.date <= today).reduce((sum, row) => sum + (row.minutes ?? 0), 0);
    return manual + pac + evidence > 0 ? { metric, value: (manual + pac + evidence) / 60, targetComparable: true } : null;
  }
  const types = moduleId === "mocks" ? ["test"] : moduleId === "projects" ? ["project"] : moduleId === "essays" ? ["essay"] : moduleId === "evaluations" ? ["test", "theory", "practical"] : [];
  if (!types.length) return null;
  const rows = learningRecords(data).filter((row) => row.date <= today && types.includes(row.type));
  if (!rows.length) return null;
  if (field === "count" || field === "weeklyCount" || field === "monthlyCount") {
    const since = field === "weeklyCount" ? new Date(Date.parse(`${today}T00:00:00Z`) - 6 * 86400000).toISOString().slice(0,10) : `${today.slice(0,7)}-01`;
    return { metric, value: field === "count" ? rows.length : rows.filter((row) => row.date >= since).length, targetComparable: true };
  }
  if (field !== "score" && !["score:test", "score:theory", "score:practical", "score:project"].includes(field)) return null;
  const scoreType = field.startsWith("score:") ? field.slice(6) : moduleId === "essays" ? "essay" : moduleId === "mocks" || config.mode === "prova" ? "test" : null;
  if (!scoreType) return null;
  const scored = rows.filter((row) => row.type === scoreType && usable(row.score) && usable(row.maxScore) && row.maxScore > 0).sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (!scored.length) return null;
  const latest = scored[0];
  // A sum or average of different score scales or assessment types is misleading.
  const comparable = scored.filter((row) => row.type === latest.type && row.areaId === latest.areaId && row.maxScore === latest.maxScore);
  const value = metric.update.aggregation === "count" ? comparable.length :
    metric.update.aggregation === "sum" ? comparable.reduce((sum,row) => sum + row.score!, 0) :
      metric.update.aggregation === "average" ? comparable.reduce((sum,row) => sum + row.score!, 0) / comparable.length : latest.score!;
  const max = metric.update.aggregation === "sum" || metric.update.aggregation === "count" ? undefined : latest.maxScore;
  const targetComparable = config.settings.kind === "exam" && max !== undefined && config.settings.maximumScore === max;
  return { metric, value, maximum: max, targetComparable };
}

export function resolvedMetrics(config: LearningGoalConfig, data: StudyData, today = dateKey()) {
  return config.metrics.map((metric) => resolveMetric(metric, config, data, today)).filter((item): item is MetricValue => item !== null);
}
