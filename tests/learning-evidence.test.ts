import assert from "node:assert/strict";
import { test } from "node:test";
import type { StudyData } from "../src/hooks/useStudyData";
import {
  areaPerformance, comparableProgress, deleteLearningRecord, isLearningRecord,
  learningRecords, recordTrend, saveLearningRecord, validatedContent,
  type LearningRecord, DEFAULT_MOCK_QUESTIONS, mockQuestionSummary, resizeMockQuestions, resizeMockItems,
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


test("simulado geral inicia com 30 questões pendentes e ajusta quantidade sem perder resultados mantidos", () => {
  const questions = resizeMockQuestions([], DEFAULT_MOCK_QUESTIONS);
  assert.deepEqual(mockQuestionSummary(questions), { total: 30, correct: 0, wrong: 0, pending: 30 });
  questions[0] = "correct";
  questions[1] = "wrong";
  assert.deepEqual(mockQuestionSummary(resizeMockQuestions(questions, 35)), { total: 35, correct: 1, wrong: 1, pending: 33 });
  assert.deepEqual(resizeMockQuestions(questions, 2), ["correct", "wrong"]);
});

test("resultado por questão é persistido e impõe score e total coerentes", () => {
  const answers = Array.from({ length: 30 }, (_, index) => index < 24 ? "correct" as const : "wrong" as const);
  const completed = record("mock-30", { type: "test", score: 24, maxScore: 30, questionResults: answers, minutes: 42 });
  assert(isLearningRecord(completed));
  assert(!isLearningRecord({ ...completed, score: 25 }));
  assert(!isLearningRecord({ ...completed, maxScore: 29 }));
  assert(!isLearningRecord({ ...completed, questionResults: [...answers.slice(0, 29), null] }));
  assert.deepEqual(learningRecords(saveLearningRecord(base, completed))[0].questionResults, answers);
});

test("simulado PAC aceita questões em branco e conserva motivos e observações", () => {
  const items = resizeMockItems([], 30);
  items[0] = { outcome: "wrong", reason: "Faltou atenção", observation: "Revisar" };
  items[1] = { outcome: "blank", reason: "Não deu tempo" };
  items[2] = { outcome: "correct", reason: "Foi chute", saveToBank: true };
  items[3] = { outcome: "correct", reason: "Dominei o conteúdo" };
  const completed = record("pac-mock", { type: "test", score: 2, maxScore: 30, questionItems: items });
  assert(isLearningRecord(completed));
  assert(!isLearningRecord({ ...completed, score: 30 }));
  const saved = saveLearningRecord(base, completed, "Gramática");
  assert.equal(learningRecords(saved)[0].questionItems?.length, 30);
  assert.equal(learningRecords(saved)[0].questionItems?.[1].reason, "Não deu tempo");
  assert.equal(saved.errorBank.length, 3);
  assert.deepEqual(saved.errorBank.map((entry) => entry.pacQuestion?.outcome), ["wrong", "blank", "correct"]);
  assert.equal(saved.errorBank[0].causeAnalysis, "Revisar");
  assert.equal(saved.errorBank[0].area, "Gramática");
  assert.equal(saveLearningRecord(saved, completed, "Gramática").errorBank.length, 3);
  assert.equal(deleteLearningRecord(saved, completed.id).errorBank.length, 0);
});

test("editar simulado PAC preserva observação posterior do Banco de Erros e remove entradas desmarcadas", () => {
  const items = resizeMockItems([], 30);
  items[0] = { outcome: "wrong", reason: "Faltou atenção" };
  const completed = record("pac-edit", { type: "test", score: 0, maxScore: 30, questionItems: items });
  const saved = saveLearningRecord(base, completed);
  saved.errorBank[0].causeAnalysis = "Observação posterior";
  const edited = saveLearningRecord(saved, completed);
  assert.equal(edited.errorBank[0].causeAnalysis, "Observação posterior");
  const changed = [...items];
  changed[0] = { outcome: "correct" };
  assert.equal(saveLearningRecord(edited, { ...completed, questionItems: changed, score: 1 }).errorBank.length, 0);
});
