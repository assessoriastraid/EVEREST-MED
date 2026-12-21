import type { StudyData } from "../hooks/useStudyData";
import { curriculum } from "./journey";
import { masteryEvidence } from "./retention";
import type { ErrorEntry } from "../types";
import { pacQuestionTotals, pacOutcomeLabels, validatePacItems, blankPacQuestions, type PacQuestionItem } from "./pacQuestions";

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
export function resizeMockItems(items: readonly PacQuestionItem[], count: number): PacQuestionItem[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_MOCK_QUESTIONS) return [...items];
  return blankPacQuestions(count).map((item, index) => items[index] ?? item);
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
  questionResults?: MockQuestionResult[]; // Legacy binary records.
  questionItems?: PacQuestionItem[];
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
    )) &&
    (row.questionItems === undefined || (
      row.type === "test" && Array.isArray(row.questionItems) && row.questionItems.length > 0 &&
      row.questionItems.length <= MAX_MOCK_QUESTIONS &&
      !!validatePacItems(row.questionItems, row.questionItems.length) &&
      row.questionResults === undefined && row.maxScore === row.questionItems.length &&
      row.score === pacQuestionTotals(row.questionItems).correct
    ));
}

/** Evidence lives alongside assessments and PAC sessions; it never changes either. */
export function learningRecords(data: Pick<StudyData, "topics"> & { learningRecords?: unknown }): LearningRecord[] {
  return Array.isArray(data.learningRecords) ? data.learningRecords.filter(isLearningRecord) : [];
}

export function saveLearningRecord(data: StudyData, record: LearningRecord, areaLabel = "Geral"): StudyData {
  if (!isLearningRecord(record)) return data;
  const items = record.questionItems && validatePacItems(record.questionItems, record.questionItems.length);
  const saved = items ? { ...record, questionItems: items } : record;
  const records = [saved, ...learningRecords(data).filter((item) => item.id !== record.id)];
  if (!items) return { ...data, learningRecords: records };

  const bank = data.errorBank ?? [];
  const oldById = new Map(bank.filter((entry) => entry.assessmentId === record.id).map((entry) => [entry.id, entry]));
  const priorItems = learningRecords(data).find((item) => item.id === record.id)?.questionItems;
  const entries: ErrorEntry[] = items.flatMap((question, index) => {
    if (question.outcome === "correct" && !question.saveToBank) return [];
    if (question.outcome === "blank" && !question.reason && !question.observation) return [];
    const id = `${record.id}:questao:${index + 1}`;
    const prior = oldById.get(id);
    const priorItem = priorItems?.[index];
    const sameOutcome = prior?.pacQuestion?.outcome === question.outcome;
    // A later bank edit is kept unless the mock explicitly changes the corresponding field.
    const reason = sameOutcome && priorItem?.reason === question.reason ? prior?.pacQuestion?.reason ?? question.reason : question.reason;
    const observation = sameOutcome && priorItem?.observation === question.observation ? prior?.causeAnalysis ?? "" : question.observation ?? "";
    return [{
      id, assessmentId: record.id, date: record.date, topicName: record.title, subjectName: areaLabel,
      area: areaLabel as ErrorEntry["area"], source: `Simulado · ${record.title}`, category: prior && sameOutcome ? prior.category : "A classificar",
      questionContext: `Questão ${index + 1} · ${pacOutcomeLabels[question.outcome]}`, causeAnalysis: observation,
      correctionAction: prior && sameOutcome ? prior.correctionAction : "", resolved: !!(prior && sameOutcome && prior.resolved),
      flashcard: prior && sameOutcome ? prior.flashcard : undefined,
      pacQuestion: { number: index + 1, outcome: question.outcome, reason },
    }];
  });
  return { ...data, learningRecords: records, errorBank: [...entries, ...bank.filter((entry) => entry.assessmentId !== record.id)] };
}

export function deleteLearningRecord(data: StudyData, id: string): StudyData {
  if (!learningRecords(data).some((item) => item.id === id)) return data;
  return { ...data, learningRecords: learningRecords(data).filter((item) => item.id !== id),
    errorBank: (data.errorBank ?? []).filter((entry) => entry.assessmentId !== id) };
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
