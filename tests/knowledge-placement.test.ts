import assert from "node:assert/strict";
import { test } from "node:test";
import { SUBJECTS_PILLARS_DATA } from "../src/data/subjectPillarsData";
import { initialStudyTopics } from "../src/utils/initialStudyData";
import { createGoalConfig } from "../src/utils/learningGoals";
import { validKnowledgePlacement } from "../src/utils/knowledgePlacement";

test("configuração ENEM salva módulos sem remover áreas históricas", () => {
  const config = createGoalConfig("prova", "enem", "medicina", "Medicina");
  config.modules.hours.label = "Horas registradas";
  assert(validKnowledgePlacement(config, SUBJECTS_PILLARS_DATA, initialStudyTopics, SUBJECTS_PILLARS_DATA, initialStudyTopics));
  assert(!config.areas.some((area) => area.label === "Inglês" || area.label === "Macetes & Estratégia"));
});

test("área antiga só é permitida para o mesmo conteúdo existente", () => {
  const config = createGoalConfig("prova", "enem", "medicina", "Medicina");
  const topic = initialStudyTopics.find((item) => item.area === "Inglês")!;
  const altered = initialStudyTopics.map((item) => item.id === topic.id ? { ...item, area: "Área inexistente" } : item);
  assert(!validKnowledgePlacement(config, SUBJECTS_PILLARS_DATA, altered, SUBJECTS_PILLARS_DATA, initialStudyTopics));
  assert(!validKnowledgePlacement(config, SUBJECTS_PILLARS_DATA, [...initialStudyTopics, { ...topic, id: "new-topic" }], SUBJECTS_PILLARS_DATA, initialStudyTopics));
  assert(!validKnowledgePlacement(config, SUBJECTS_PILLARS_DATA, [{ ...topic, area: "" }], SUBJECTS_PILLARS_DATA, [{ ...topic, area: "" }]));
});
