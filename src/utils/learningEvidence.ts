import type { StudyData } from "../hooks/useStudyData";
import { curriculum } from "./journey";
import { masteryEvidence } from "./retention";

export type LearningRecordType = "test" | "theory" | "practical" | "project" | "essay";
export type MockQuestionResult = "correct" | "wrong";
export const DEFAULT_MOCK_QUESTIONS = 30;
export const MAX_MOCK_QUESTIONS = 1000;
export function mockQuestionSummary(questions: readonly (MockQuestionResult | null)[]) {
  const correct = questions.filter((result) => result === "correct").length;
  const wrong = questions.filter((result) => result === "wrong").length;
  return { total: questions.length, correct, wrong, pending: questions.length - correct - wrong };
}
export function resizeMockQuestions(questions: readonly (MockQuestionResult | null)[], count: number): (MockQuestionResult | null)[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_MOCK_QUESTIONS) return [...questions];
  return Array.from({ length: count }, (_, index) => questions[index] ?? null);
}
export type LearningRecord = {
  id: string;
  date: string;
  type: LearningRecordType;
  title: string;
  areaId?: string;
  score?: number;
  maxScore?: number;
  criteria?: string;
  notes?: string;
  minutes?: number;
  questionResults?: MockQuestionResult[];
};

const recordTypes: readonly LearningRecordType[] = ["test", "theory", "practical", "project", "essay"];
const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
  new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
const validScore = (record: LearningRecord) =>
  record.score !== undefined && record.maxScore !== undefined &&
  Number.isFinite(record.score) && Number.isFinite(record.maxScore) &&
  record.maxScore > 0 && record.score >= 0 && record.score <= record.maxScore;

export function isLearningRecord(value: unknown): value is LearningRecord {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<LearningRecord>;
  return typeof row.id === "string" && !!row.id.trim() &&
    typeof row.date === "string" && validDate(row.date) &&
    recordTypes.includes(row.type as LearningRecordType) &&
    typeof row.title === "string" && !!row.title.trim() &&
    (row.areaId === undefined || typeof row.areaId === "string") &&
    (row.criteria === undefined || typeof row.criteria === "string") &&
    (row.notes === undefined || typeof row.notes === "string") &&
    (row.minutes === undefined || Number.isFinite(row.minutes) && row.minutes >= 0) &&
    ((row.score === undefined && row.maxScore === undefined) || validScore(row as LearningRecord)) &&
    (row.questionResults === undefined || (
      row.type === "test" && Array.isArray(row.questionResults) &&
      row.questionResults.length > 0 && row.questionResults.length <= MAX_MOCK_QUESTIONS &&
      row.questionResults.every((result) => result === "correct" || result === "wrong") &&
      row.maxScore === row.questionResults.length &&
      row.score === mockQuestionSummary(row.questionResults).correct &&
      mockQuestionSummary(row.questionResults).pending === 0
    ));
}

/** Evidence lives alongside assessments and PAC sessions; it never changes either. */
export function learningRecords(data: Pick<StudyData, "topics"> & { learningRecords?: unknown }): LearningRecord[] {
  return Array.isArray(data.learningRecords) ? data.learningRecords.filter(isLearningRecord) : [];
}

export function saveLearningRecord(data: StudyData, record: LearningRecord): StudyData {
  if (!isLearningRecord(record)) return data;
  return { ...data, learningRecords: [record, ...learningRecords(data).filter((item) => item.id !== record.id)] };
}

export function deleteLearningRecord(data: StudyData, id: string): StudyData {
  if (!learningRecords(data).some((item) => item.id === id)) return data;
  return { ...data, learningRecords: learningRecords(data).filter((item) => item.id !== id) };
}

export type ProgressScope = {
  type?: LearningRecordType;
  areaId?: string;
  maxScore?: number;
  targetScore?: number;
  targetMaxScore?: number;
  today?: string;
};

/** A score is compared only with the same type, area and maximum. */
export function comparableProgress(records: readonly LearningRecord[], scope: ProgressScope = {}) {
  const eligible = records.filter((row) => validScore(row) &&
    (scope.type === undefined || row.type === scope.type) &&
    (scope.areaId === undefined || row.areaId === scope.areaId) &&
    (scope.maxScore === undefined || row.maxScore === scope.maxScore) &&
    (scope.today === undefined || row.date <= scope.today))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const latest = eligible[0] ?? null;
  const previous = latest ? eligible.find((row) => row.id !== latest.id && row.type === latest.type &&
    row.areaId === latest.areaId && row.maxScore === latest.maxScore) ?? null : null;
  const targetComparable = latest !== null && scope.targetScore !== undefined &&
    scope.targetMaxScore === latest.maxScore && Number.isFinite(scope.targetScore) &&
    scope.targetScore > 0 && scope.targetScore <= latest.maxScore!;
  return {
    latest,
    previous,
    delta: latest && previous ? latest.score! - previous.score! : null,
    percent: latest ? 100 * latest.score! / latest.maxScore! : null,
    targetProgress: targetComparable ? 100 * latest!.score! / scope.targetScore! : null,
  };
}

export function areaPerformance(records: readonly LearningRecord[], today?: string) {
  const ids = [...new Set(records.map((row) => row.areaId).filter((id): id is string => !!id))];
  return ids.map((areaId) => ({ areaId, ...comparableProgress(records, { areaId, today }) }))
    .filter((row) => row.latest !== null);
}

export function recordTrend(records: readonly LearningRecord[], today?: string) {
  const months = new Map<string, { month: string; count: number; minutes: number }>();
  for (const record of records) {
    if (!isLearningRecord(record) || today && record.date > today) continue;
    const month = record.date.slice(0, 7);
    const row = months.get(month) ?? { month, count: 0, minutes: 0 };
    row.count += 1;
    row.minutes += record.minutes ?? 0;
    months.set(month, row);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

/** PAC validation remains the sole source of content mastery and IPC. */
export function validatedContent(data: StudyData) {
  const items = curriculum(data);
  const evidence = masteryEvidence(data);
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  const validated = items.filter((item) => item.id && evidence.get(item.id));
  const validatedWeight = validated.reduce((sum, item) => sum + item.weight, 0);
  return {
    total: items.length,
    validated: validated.length,
    ipc: totalWeight > 0 ? 200 * validatedWeight / totalWeight : null,
  };
}
