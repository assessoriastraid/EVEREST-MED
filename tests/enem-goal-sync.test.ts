import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeStudyData } from "../src/hooks/useStudyData";
import { createGoalConfig } from "../src/utils/learningGoals";
import { enemConfigFromLegacy, enemLegacyFromConfig } from "../src/utils/enemGoalSync";

test("metas ENEM editadas nas duas interfaces mantêm os indicadores e o histórico", () => {
  const config = createGoalConfig("prova", "enem", "medicina", "Medicina");
  const original = normalizeStudyData({ learningGoal: config, topics: [], questionHistory: [{ id: "q1", date: "2026-12-01", count: 20, correct: 16 }],
    plan: { mode: "prova", start: "2026-12-01", end: "2027-12-01", minutes: [0,60,60,60,60,60,0] } });
  const overall = config.metrics.find((metric) => metric.id === "overall-score");
  assert.ok(overall?.kind === "quantitative");
  overall.target = 920;
  overall.completion = { kind: "threshold", target: 920, direction: "at-least" };
  const configured = enemLegacyFromConfig(original, config);
  assert.equal(configured.targetScore, 920);
  assert.deepEqual(configured.questionHistory, original.questionHistory);
  const legacy = { ...configured, learningGoal: config, targetScore: 900,
    essaySettings: { ...configured.essaySettings, target: 880 }, examGoals: { ...configured.examGoals, mockWeekly: 2 } };
  const synchronized = enemConfigFromLegacy(legacy);
  const target = (id: string) => {
    const metric = synchronized.learningGoal?.metrics.find((item) => item.id === id);
    return metric?.kind === "quantitative" ? metric.target : undefined;
  };
  assert.equal(target("overall-score"), 900);
  assert.equal(target("essay-score"), 880);
  assert.equal(target("mocks-weekly"), 2);
  assert.deepEqual(synchronized.questionHistory, original.questionHistory);
});
