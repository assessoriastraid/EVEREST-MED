import assert from "node:assert/strict";
import { test } from "node:test";
import type { StudyData } from "../src/hooks/useStudyData";
import { createGoalConfig } from "../src/utils/learningGoals";
import { subjectRadarAxes, universalRadarAxes } from "../src/utils/universalRadar";

test("radar universal respeita áreas e validação PAC sem inventar domínio", () => {
  const config = createGoalConfig("habilidade", "idiomas", "ingles", "Inglês");
  const data = {
    pillarsData: [], reviewLog: [], learningRecords: [{ id: "practice", date: "2026-12-01", type: "practical", title: "Conversação", areaId: "conversacao", score: 10, maxScore: 10 }],
    topics: [
      { id: "g1", name: "Tempos", subjectName: "Gramática", area: "Gramática", weight: 1, level: 1 },
      { id: "g2", name: "Frases", subjectName: "Gramática", area: "Gramática", weight: 3, level: 1 },
      { id: "c1", name: "Diálogo", subjectName: "Conversação", area: "Conversação", weight: 1, level: 1 },
    ],
    fiveStepSessions: [{ id: "pass", topicId: "g1", topicName: "Tempos", date: "2026-12-01", passedValidation: true }],
  } as unknown as StudyData;
  const axes = universalRadarAxes(data, config);
  assert.equal(axes.length, 6);
  assert.deepEqual(axes.find((axis) => axis.label === "Gramática"), { key: "gramatica", label: "Gramática", unit: "%", ceiling: 100, current: 25, goal: 100 });
  assert.equal(axes.find((axis) => axis.label === "Conversação")?.current, 0);
  assert.equal(axes.find((axis) => axis.label === "Vocabulário")?.current, null);
  assert.equal(axes.find((axis) => axis.label === "Vocabulário")?.goal, null);
});

test("radar das matérias acompanha todas as matérias cadastradas", () => {
  const data = {
    pillarsData: [
      { name: "Violino", area: "Música", levels: [] },
      { name: "Solfejo", area: "Música", levels: [] },
      { name: "Composição", area: "Música", levels: [] },
    ],
    topics: [
      { id: "v1", subjectName: "Violino", name: "Arco", level: 1 },
      { id: "s1", subjectName: "Solfejo", name: "Notas", level: 1 },
    ],
    fiveStepSessions: [{ id: "pass", topicId: "v1", topicName: "Arco", date: "2026-12-01", passedValidation: true }],
    reviewLog: [],
  } as unknown as StudyData;
  const axes = subjectRadarAxes(data);
  assert.deepEqual(axes.map((axis) => axis.label), ["Violino", "Solfejo", "Composição"]);
  assert.equal(axes[0].current, 100);
  assert.equal(axes[1].current, 0);
  assert.equal(axes[2].current, null);
});
