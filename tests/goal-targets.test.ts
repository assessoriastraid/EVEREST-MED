import assert from "node:assert/strict";
import { test } from "node:test";
import { essayCompetencyTargets, estimatedAreaCorrect, examAreaTarget } from "../src/utils/goalTargets";

test("meta ENEM distribui a média entre áreas depois da redação", () => {
  assert.equal(examAreaTarget(800, 920), 770);
  assert.equal(examAreaTarget(800), 800);
  assert.equal(examAreaTarget(undefined, 920), null);
  assert.equal(estimatedAreaCorrect(770), 35);
});

test("competências somam uma nota alcançável em passos de 40", () => {
  const targets = essayCompetencyTargets(920);
  assert.deepEqual(targets, [200, 200, 200, 160, 160]);
  assert.equal(targets?.reduce((total, value) => total + value, 0), 920);
  assert.equal(essayCompetencyTargets(undefined), null);
});
