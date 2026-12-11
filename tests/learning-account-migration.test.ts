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
