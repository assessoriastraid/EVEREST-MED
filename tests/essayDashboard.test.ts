import assert from "node:assert/strict";
import { test } from "node:test";
import { essayAverageGap, essayChartRange, essayGoalProgress } from "../src/utils/essayDashboard";

test("períodos dos gráficos de redação incluem hoje e respeitam as datas escolhidas", () => {
  const today = "2026-12-21";
  assert.deepEqual(essayChartRange("all", today, "", ""), {});
  assert.deepEqual(essayChartRange(1, today, "", ""), { from: today, to: today });
  assert.deepEqual(essayChartRange(7, today, "", ""), { from: "2026-12-15", to: today });
  assert.deepEqual(essayChartRange(30, today, "", ""), { from: "2026-11-22", to: today });
  assert.deepEqual(essayChartRange("dates", today, "2026-11-10", "2026-12-10"), { from: "2026-11-10", to: "2026-12-10" });
});

test("meta de redações exibe porcentagem e compara a meta de pontos à média", () => {
  assert.equal(essayGoalProgress(15, 102), 15);
  assert.equal(essayGoalProgress(110, 102), 108);
  assert.equal(essayGoalProgress(15, null), null);
  assert.ok(Math.abs(essayAverageGap(871.4, 920)! - 48.6) < 0.001);
  assert.equal(essayAverageGap(950, 920), 0);
});
