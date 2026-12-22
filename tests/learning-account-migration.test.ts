import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeAccount, normalizeStudyData } from "../src/hooks/useStudyData";
import { createGoalConfig } from "../src/utils/learningGoals";
import { restoreMedicine } from "../src/utils/restoreMedicine";

test("migração preserva a jornada original e associa o ENEM a um identificador estável", () => {
  const old = { topics: [], questionHistory: [{ id: "q1", date: "2026-12-01", count: 20, correct: 13 }],
    rewards: [{ id: "r1", title: "Histórico", description: "", requiredLevel: 1, isClaimed: true }],
    plan: { start: "2026-12-01", end: "2027-10-01", mode: "prova", minutes: [0,60,60,60,60,60,0] } };
  const migrated = normalizeAccount(old);
  assert.equal(migrated.activeId, "medicina");
  assert.equal(migrated.everests[0].data.learningGoal?.templateId, "enem");
  assert.deepEqual(migrated.everests[0].data.questionHistory, old.questionHistory);
  assert.deepEqual(migrated.everests[0].data.rewards, old.rewards);
  assert.deepEqual(migrated.everests[0].data.plan, old.plan);
});

test("novo objetivo chamado Medicina não recebe catálogo ENEM pelo nome", () => {
  const id = "other-goal";
  const config = createGoalConfig("habilidade", "habilidade-personalizada", id, "Medicina");
  const data = normalizeStudyData({ topics: [], learningGoal: config });
  const account = normalizeAccount({ everestyVersion: 1, activeId: id, everests: [{ id, objective: "Medicina", data }] });
  assert.equal(account.everests[0].data.learningGoal?.mode, "habilidade");
  assert.equal(restoreMedicine(account.everests[0].data.learningGoal!.templateId, account.everests[0].data).topics.length, 0);
});

test("jornada antiga de teste ativa Redações sem alterar a configuração da origem", () => {
  const original = createGoalConfig("prova", "enem", "medicina", "Medicina");
  original.modules.essays.manuallyDisabled = true;
  original.modules.essays.enabled = false;
  const testConfig = structuredClone(original);
  testConfig.id = "teste-40";
  testConfig.identification.name = "Medicina · TESTE (40 DIAS)";
  const account = normalizeAccount({ everestyVersion: 1, activeId: "teste-40", everests: [
    { id: "medicina", objective: "Medicina", data: { topics: [], learningGoal: original } },
    { id: "teste-40", objective: "Medicina · TESTE (40 DIAS)", data: { topics: [], testSourceId: "medicina", learningGoal: testConfig } },
  ] });
  assert.equal(account.everests[0].data.learningGoal?.modules.essays.manuallyDisabled, true);
  assert.equal(account.everests[1].data.learningGoal?.modules.essays.enabled, true);
  assert.equal(account.everests[1].data.learningGoal?.modules.essays.manuallyDisabled, false);
  assert.equal(account.everests[1].data.testEssayModuleInitialized, true);
  assert.equal(account.everests[1].objective, "Medicina · Z40");
  assert.equal(account.everests[1].data.learningGoal?.identification.name, "Medicina · Z40");
});

test("teste criado com o nome Z40 recupera o nome da jornada de origem", () => {
  const source = createGoalConfig("prova", "prova-personalizada", "pmdf", "PMDF");
  const testConfig = createGoalConfig("prova", "prova-personalizada", "test-pmdf", "Z40");
  const account = normalizeAccount({ everestyVersion: 1, activeId: "test-pmdf", everests: [
    { id: "pmdf", objective: "PMDF", data: { topics: [], learningGoal: source } },
    { id: "test-pmdf", objective: "Z40", data: { topics: [], testSourceId: "pmdf", learningGoal: testConfig } },
  ] });
  assert.equal(account.everests[1].objective, "PMDF · Z40");
  assert.equal(account.everests[1].data.learningGoal?.identification.name, "PMDF · Z40");
});

test("nome personalizado de jornada de teste continua preservado", () => {
  const config = createGoalConfig("prova", "enem", "teste", "Meu treino");
  const account = normalizeAccount({ everestyVersion: 1, activeId: "teste", everests: [{
    id: "teste", objective: "Meu treino", data: { topics: [], testSourceId: "medicina", learningGoal: config },
  }] });
  assert.equal(account.everests[0].objective, "Meu treino");
  assert.equal(account.everests[0].data.learningGoal?.identification.name, "Meu treino");
});

test("rótulo antigo de pontuação não transforma outra prova em ENEM", () => {
  const account = normalizeAccount({ everestyVersion: 1, activeId: "concurso-a", everests: [{
    id: "concurso-a", objective: "PMDF", data: { topics: [], targetUnit: "Pontos ENEM", examGoals: { mockWeekly: 1 }, plan: { mode: "prova", start: "2026-12-01", end: "2027-10-01", minutes: [0,60,60,60,60,60,0] } },
  }] });
  assert.equal(account.everests[0].data.learningGoal?.templateId, "prova-personalizada");
});

test("configuração e registros de uma jornada não vazam para outra", () => {
  const first = normalizeStudyData({ topics: [], learningGoal: createGoalConfig("prova", "concurso", "a", "PMDF"), questionHistory: [{ id: "a", date: "2026-12-01", count: 5, correct: 2 }] });
  const second = normalizeStudyData({ topics: [], learningGoal: createGoalConfig("habilidade", "idiomas", "b", "Inglês") });
  const account = normalizeAccount({ everestyVersion: 1, activeId: "a", everests: [{ id: "a", objective: "PMDF", data: first }, { id: "b", objective: "Inglês", data: second }] });
  assert.equal(account.everests[0].data.questionHistory.length, 1);
  assert.equal(account.everests[1].data.questionHistory.length, 0);
  assert.notEqual(account.everests[0].data.learningGoal?.modules, account.everests[1].data.learningGoal?.modules);
});

test("jornada existente recebe a nova sequência de abas sem perder a configuração", () => {
  const oldOrder = ["dashboard", "analytics", "method", "pillars", "subjects", "errors",
    "achievements", "rewards", "calendar", "questions", "essays", "mocks", "reviews",
    "user", "projects", "evaluations", "flashcards", "hours"] as const;
  const config = createGoalConfig("prova", "enem", "medicina", "Medicina");
  oldOrder.forEach((id, order) => { config.modules[id].order = order; });
  const account = normalizeAccount({ everestyVersion: 1, activeId: "medicina", everests: [{
    id: "medicina", objective: "Medicina", data: { topics: [], learningGoal: config },
  }] });
  const modules = account.everests[0].data.learningGoal!.modules;
  const visible = ["dashboard", "analytics", "calendar", "pillars", "method", "essays", "mocks",
    "errors", "reviews", "questions", "achievements", "rewards", "user"] as const;
  assert.deepEqual([...visible].sort((a, b) => modules[a].order - modules[b].order), visible);
  assert.equal(modules.essays.enabled, true);
  assert.equal(modules.projects.enabled, false);
});

test("ordem escolhida manualmente na jornada continua preservada", () => {
  const config = createGoalConfig("prova", "enem", "medicina", "Medicina");
  config.modules.calendar.order = 90;
  const account = normalizeAccount({ everestyVersion: 1, activeId: "medicina", everests: [{
    id: "medicina", objective: "Medicina", data: { topics: [], learningGoal: config },
  }] });
  assert.equal(account.everests[0].data.learningGoal?.modules.calendar.order, 90);
});
