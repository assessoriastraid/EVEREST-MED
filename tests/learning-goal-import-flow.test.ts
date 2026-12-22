import assert from "node:assert/strict";
import { test } from "node:test";
import { initialLearningGoalData, normalizeStudyData } from "../src/hooks/useStudyData";
import { parseKnowledgeImport } from "../src/utils/knowledgeImport";
import { createGoalConfig } from "../src/utils/learningGoals";
import { newStudyPlan } from "../src/utils/journey";
import { restoreMedicine } from "../src/utils/restoreMedicine";
import type { SubjectInfo } from "../src/data/subjectPillarsData";
import type { StudyArea } from "../src/types";

test("jornada ENEM mantém a estrutura importada após criação e recarga", () => {
  const rows = ["Pilar\tSubpilar"];
  for (let area = 1; area <= 8; area++) for (let level = 1; level <= 10; level++) for (let content = 1; content <= 5; content++)
    rows.push(`Área ${area} > Matéria ${area} ${String(level).padStart(2, "0")} - Pilar ${level}\tSubpilar ${content}`);
  const parsed = parseKnowledgeImport(rows.join("\n"));
  const pillars: SubjectInfo[] = parsed.subjects.map((subject, index) => ({
    id: `imported-${index}`, name: subject.name, area: subject.area as StudyArea, iconName: "BookOpen",
    levels: subject.levels.map((level) => ({ ...level, desc: "" })),
  }));
  const created = initialLearningGoalData(createGoalConfig("prova", "enem", "new-enem", "Medicina"), newStudyPlan(), pillars, []);
  assert.equal(created.pillarsData.length, 8);
  assert.equal(created.topics.length, 0);
  assert.equal(created.pillarsData.reduce((sum, subject) => sum + subject.levels.length, 0), 80);
  assert.equal(created.pillarsData.reduce((sum, subject) => sum + subject.levels.reduce((count, level) => count + level.sublevels.length, 0), 0), 400);
  const reloaded = restoreMedicine("enem", normalizeStudyData(JSON.parse(JSON.stringify(created))));
  assert.deepEqual(reloaded.pillarsData, created.pillarsData);
  assert.equal(reloaded.topics.length, 0);
});

test("jornada ENEM criada para organizar depois continua vazia ao recarregar", () => {
  const created = initialLearningGoalData(createGoalConfig("prova", "enem", "empty-enem", "Medicina"), newStudyPlan(), [], []);
  const reloaded = restoreMedicine("enem", normalizeStudyData(JSON.parse(JSON.stringify(created))));
  assert.equal(reloaded.pillarsData.length, 0);
  assert.equal(reloaded.topics.length, 0);
});
