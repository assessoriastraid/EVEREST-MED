import assert from "node:assert/strict";
import { test } from "node:test";
import { createGoalConfig } from "../src/utils/learningGoals";
import { normalizeStudyData } from "../src/hooks/useStudyData";
import { resolveMetric } from "../src/utils/learningMetricValues";

test("indicadores manuais são isolados por objetivo e não inventam domínio", () => {
  const one = createGoalConfig("habilidade", "idiomas", "ingles", "Inglês");
  const two = createGoalConfig("habilidade", "musica", "violao", "Violão");
  one.metrics.push({ id: "vocab", label: "Vocabulário", kind: "quantitative", unit: "palavras", current: 100, target: 500, direction: "at-least", source: { kind: "manual" }, update: { kind: "manual" } });
  const data = normalizeStudyData({ topics: [] });
  assert.equal(resolveMetric(one.metrics[0], one, data)?.value, 100);
  assert.equal(two.metrics.length, 0);
  one.metrics.push({ id: "fluencia", label: "Fluência", kind: "qualitative", completion: { kind: "evidence", criterion: "Conversação avaliada" }, source: { kind: "manual" }, update: { kind: "manual" } });
  assert.equal(resolveMetric(one.metrics[1], one, data), null);
});

test("notas automáticas preservam escala e não incluem avaliações de outro objetivo", () => {
  const goal = createGoalConfig("prova", "concurso", "pmdf", "PMDF");
  if (goal.settings.kind !== "exam") throw Error("exam expected");
  goal.settings.maximumScore = 100;
  const metric = goal.metrics[0];
  const data = normalizeStudyData({ topics: [], learningRecords: [
    { id: "a", date: "2026-12-01", type: "test", title: "Primeira", score: 60, maxScore: 100 },
    { id: "b", date: "2026-12-02", type: "test", title: "Segunda", score: 70, maxScore: 100 },
    { id: "c", date: "2026-12-03", type: "practical", title: "Outra escala", score: 9, maxScore: 10 },
  ] });
  // The practical record cannot replace the exam result or be compared with /100.
  assert.equal(resolveMetric(metric, goal, data, "2026-12-04")?.value, 70);
  assert.equal(resolveMetric(metric, goal, data, "2026-12-04")?.targetComparable, true);
  assert.equal(resolveMetric(metric, goal, normalizeStudyData({ topics: [] })), null);
});
