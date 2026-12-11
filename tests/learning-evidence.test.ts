import assert from "node:assert/strict";
import { test } from "node:test";
import type { StudyData } from "../src/hooks/useStudyData";
import {
  areaPerformance, comparableProgress, deleteLearningRecord, isLearningRecord,
  learningRecords, recordTrend, saveLearningRecord, validatedContent,
  type LearningRecord,
} from "../src/utils/learningEvidence";

const base = {
  topics: [{ id: "topic-1", name: "Escalas", subjectName: "Música", area: "Geral", level: 1, weight: 2, incidence: "Média", status: "Pendente" }],
  pillarsData: [], fiveStepSessions: [], reviewLog: [], learningRecords: [],
} as unknown as StudyData;
const record = (id: string, patch: Partial<LearningRecord> = {}): LearningRecord => ({
  id, date: "2026-12-01", type: "practical", title: "Execução", areaId: "tecnica", criteria: "Tempo e precisão", ...patch,
});

test("evidência distingue tipos, aceita critério e nota zero, e exige escala válida", () => {
  assert(isLearningRecord(record("p", { score: 0, maxScore: 10, minutes: 0 })));
  assert(isLearningRecord(record("theory", { type: "theory", criteria: "Explicação correta" })));
  assert(isLearningRecord(record("project", { type: "project", criteria: "Entrega verificável" })));
  assert(!isLearningRecord(record("bad", { score: 4 })));
  assert(!isLearningRecord(record("bad", { score: 11, maxScore: 10 })));
  assert(!isLearningRecord(record("bad", { date: "2026-02-30" })));
});

test("progresso nunca compara tipos, áreas ou máximos diferentes", () => {
  const rows = [
    record("first", { date: "2026-12-01", score: 6, maxScore: 10 }),
    record("prior", { date: "2026-12-02", score: 7, maxScore: 10 }),
    record("current", { date: "2026-12-03", score: 8, maxScore: 10 }),
    record("other-scale", { date: "2026-12-04", score: 90, maxScore: 100 }),
    record("other-type", { date: "2026-12-05", type: "theory", score: 9, maxScore: 10 }),
    record("other-area", { date: "2026-12-06", areaId: "repertorio", score: 10, maxScore: 10 }),
  ];
  const progress = comparableProgress(rows, { type: "practical", areaId: "tecnica", maxScore: 10, targetScore: 9, targetMaxScore: 10 });
  assert.equal(progress.latest?.id, "current");
  assert.equal(progress.previous?.id, "prior");
  assert.equal(progress.delta, 1);
  assert.equal(progress.targetProgress, 800 / 9);
  assert.equal(comparableProgress(rows, { type: "practical", areaId: "tecnica", maxScore: 10, targetScore: 9, targetMaxScore: 100 }).targetProgress, null);
  assert.equal(areaPerformance(rows).find((area) => area.areaId === "tecnica")?.latest?.id, "other-type");
});

test("create, edit and delete preserve stable id and PAC data", () => {
  const session = { id: "pac-1", topicId: "topic-1", topicName: "Escalas", date: "2026-12-01", step3Correct: 10, step4Correct: 10, step5Correct: 16, passedValidation: true };
  const original = { ...base, fiveStepSessions: [session] } as StudyData;
  const created = saveLearningRecord(original, record("same-id", { type: "project", notes: "Primeira versão" }));
  const edited = saveLearningRecord(created, record("same-id", { type: "project", notes: "Revisado", score: 0, maxScore: 5 }));
  assert.equal(learningRecords(edited).length, 1);
  assert.equal(learningRecords(edited)[0].notes, "Revisado");
  assert.equal(learningRecords(edited)[0].score, 0);
  assert.strictEqual(edited.fiveStepSessions, original.fiveStepSessions);
  const deleted = deleteLearningRecord(edited, "same-id");
  assert.deepEqual(learningRecords(deleted), []);
  assert.strictEqual(deleted.fiveStepSessions, original.fiveStepSessions);
});

test("practical or project criteria never grant PAC mastery or IPC", () => {
  const withEvidence = saveLearningRecord(base, record("practical", { score: 10, maxScore: 10, criteria: "Demonstrado" }));
  assert.deepEqual(validatedContent(withEvidence), { total: 1, validated: 0, ipc: 0 });
  const passed = {
    ...withEvidence,
    fiveStepSessions: [{ id: "pac-1", topicId: "topic-1", topicName: "Escalas", date: "2026-12-02", step3Correct: 10, step4Correct: 10, step5Correct: 16, passedValidation: true }],
  } as StudyData;
  assert.deepEqual(validatedContent(passed), { total: 1, validated: 1, ipc: 200 });
});

test("trends count valid records and time without combining scores", () => {
  const rows = [record("a", { type: "theory", minutes: 20 }), record("b", { type: "project", date: "2027-01-01", minutes: 35 })];
  assert.deepEqual(recordTrend(rows, "2026-12-31"), [{ month: "2026-12", count: 1, minutes: 20 }]);
});
