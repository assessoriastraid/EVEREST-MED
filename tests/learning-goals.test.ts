import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGoalConfig, legacyGoalConfig, moduleEnabled, moduleLabel,
  templateCatalog, validTemplate, validateGoalConfig,
  type LearningTemplate,
} from "../src/utils/learningGoals";

test("catalog covers all exam and skill templates with editable, stable areas", () => {
  assert.deepEqual(templateCatalog.filter((entry) => entry.mode === "prova").map((entry) => entry.id),
    ["enem", "concurso", "vestibular", "certificacao", "prova-personalizada"]);
  assert.deepEqual(templateCatalog.filter((entry) => entry.mode === "habilidade").map((entry) => entry.id),
    ["idiomas", "tecnologia", "musica", "profissional", "teorico", "pratico", "habilidade-personalizada"]);
  const enem = createGoalConfig("prova", "enem", "goal-1", "Medicina");
  assert.deepEqual(enem.areas.map((area) => area.id), ["linguagens", "humanas", "natureza", "matematica", "redacao"]);
  assert.equal(enem.settings.kind, "exam");
  assert.equal(enem.icon, "target");
  assert.equal(enem.start, "");
  assert.equal(moduleLabel(enem, "user"), "Usuário");
  assert.equal(moduleLabel(enem, "questions"), "Questões");
  assert.equal(moduleLabel(enem, "mocks"), "Simulados");
  assert.equal(moduleEnabled(enem, "essays"), true);
  assert.ok(validateGoalConfig(enem));

  const generic = createGoalConfig("prova", "concurso", "goal-2", "Concurso local");
  assert.equal(moduleEnabled(generic, "essays"), true);
  generic.modules.essays.manuallyDisabled = true;
  assert.equal(moduleEnabled(generic, "essays"), false);
  assert.equal(moduleEnabled(generic, "questions"), true);
  assert.equal(moduleEnabled(generic, "mocks"), true);
  assert.deepEqual(generic.areas, [{ id: "geral", label: "Área principal", weight: 1 }]);
  generic.areas.push({ id: "area-custom", label: "Área definida pelo usuário", weight: 2 });
  assert.ok(validateGoalConfig(generic));
  assert.throws(() => createGoalConfig("habilidade", "enem", "x", "X"));
});

test("instances do not share nested template, module, or metric state", () => {
  const first = createGoalConfig("habilidade", "idiomas", "a", "Francês");
  const second = createGoalConfig("habilidade", "idiomas", "b", "Italiano");
  assert.equal(moduleEnabled(second, "questions"), true);
  assert.equal(moduleEnabled(second, "mocks"), true);
  assert.equal(moduleEnabled(second, "essays"), false);
  assert.equal(moduleLabel(second, "questions"), "Exercícios");
  assert.equal(moduleLabel(second, "mocks"), "Simulados");
  assert.equal(moduleLabel(second, "user"), "Usuário");
  first.areas[0].label = "Escuta";
  first.modules.projects.label = "Entregas";
  first.modules.projects.dependencies.push("hours");
  first.settings.kind === "skill" && first.settings.proficiencyLevels.push("Definido pelo usuário");
  assert.equal(second.areas[0].label, "Gramática");
  assert.equal(second.modules.projects.label, "Projetos");
  assert.deepEqual(second.modules.projects.dependencies, []);
  assert.deepEqual(second.settings.kind === "skill" && second.settings.proficiencyLevels, []);
  assert.deepEqual(templateCatalog.find((entry) => entry.id === "idiomas")?.areas.map((area) => area.label),
    ["Gramática", "Vocabulário", "Conversação", "Compreensão auditiva", "Leitura", "Escrita"]);
  assert.deepEqual(second.metrics, []); // No fabricated mastery criterion.
  assert.ok(validateGoalConfig(first));
  assert.ok(validateGoalConfig(second));
});

test("legacy ENEM markers are stable while other old plans stay generic", () => {
  const medicine = legacyGoalConfig("medicina", "Renamed journey", { plan: { mode: "habilidade", start: "2026-01-01", end: "2026-12-31" }, targetScore: 800, targetUnit: "Pontos ENEM" });
  assert.equal(medicine.templateId, "enem");
  assert.equal(medicine.mode, "prova");
  assert.equal(medicine.identification.name, "Renamed journey");
  assert.equal(medicine.deadline, "2026-12-31");
  assert.deepEqual(medicine.metrics.find((metric) => metric.id === "overall-score")?.completion,
    { kind: "threshold", target: 800, direction: "at-least" });
  assert.ok(validateGoalConfig(medicine));

  const catalogMarker = legacyGoalConfig("other", "Any", { medicinaCatalogVersion: 1 });
  assert.equal(catalogMarker.templateId, "enem");
  const dataMarker = legacyGoalConfig("other", "Any", { examGoals: { areaScores: { Linguagens: 700 }, mockWeekly: 2 }, essaySettings: { target: 920 } });
  assert.equal(dataMarker.templateId, "enem");
  assert.equal(dataMarker.metrics.find((metric) => metric.id === "area-score:linguagens")?.kind, "quantitative");
  assert.ok(validateGoalConfig(dataMarker));

  assert.equal(legacyGoalConfig("x", "Medicina", { plan: { mode: "habilidade" } }).templateId, "habilidade-personalizada");
  assert.equal(legacyGoalConfig("x", "Any", { plan: { mode: "prova" }, targetScore: 75 }).templateId, "prova-personalizada");
});

test("module metadata, dependencies, and typed completion validate", () => {
  const config = createGoalConfig("habilidade", "tecnologia", "skill-1", "Build an app");
  assert.equal(moduleEnabled(config, "projects"), true);
  config.modules.projects.dependencies = ["hours"];
  config.modules.hours.enabled = false;
  assert.equal(moduleEnabled(config, "projects"), false);
  config.modules.hours.enabled = true;
  config.modules.projects.label = "Portfólio";
  assert.equal(moduleLabel(config, "projects"), "Portfólio");
  config.status = "archived";
  config.metrics.push({
    id: "deliverable", label: "Projeto entregue", kind: "qualitative",
    initial: "Não iniciado", current: "Em revisão", deadline: "2027-01-01",
    completion: { kind: "evidence", criterion: "Projeto publicado e revisado" },
    source: { kind: "module", moduleId: "projects", field: "published" }, update: { kind: "manual" },
  });
  assert.ok(validateGoalConfig(config));
  config.modules.projects.dependencies = ["projects"];
  assert.equal(moduleEnabled(config, "projects"), false);
  assert.equal(validateGoalConfig(config), false);
});

test("custom templates can be created and validated with an explicit catalog", () => {
  const custom: LearningTemplate = {
    id: "local-exam", mode: "prova", label: "Local exam", icon: "book", color: "#123456",
    areas: [{ id: "written", label: "Written", weight: 1 }],
    settings: { kind: "exam", examType: "personalizada", scoringUnit: "points" },
    modules: { evaluations: { label: "Exam results", order: 2, description: "Scores from local exams", icon: "clipboard", dependencies: ["hours"] } },
    terms: { assessment: "Practice exam" },
    metrics: [{ id: "score", label: "Score", kind: "quantitative", unit: "points", direction: "at-least", target: 80,
      completion: { kind: "threshold", target: 80, direction: "at-least" },
      source: { kind: "module", moduleId: "evaluations", field: "score" }, update: { kind: "automatic", aggregation: "latest" } }],
    knowledge: { pillars: [{ id: "pillar-a", label: "User-defined pillar", topics: [{ id: "topic-a", label: "User-defined topic" }] }] },
    pillars: [{ id: "subject-a", name: "Subject", area: "Geral", iconName: "BookOpen", levels: [{ level: 1, title: "Pillar", desc: "", sublevels: ["Topic"] }] }],
    topics: [{ id: "topic-a", name: "Topic", subjectName: "Subject", area: "Geral", incidence: "Média", status: "Pendente", level: 1 }],
  };
  assert.equal(validTemplate(custom), true);
  const config = createGoalConfig("prova", custom.id, "custom-1", "Local exam", [...templateCatalog, custom]);
  assert.equal(config.icon, "book");
  assert.equal(config.modules.evaluations.label, "Exam results");
  assert.deepEqual(config.modules.evaluations.dependencies, ["hours"]);
  assert.equal(config.terms.assessment, "Practice exam");
  assert.equal(config.metrics[0].id, "score");
  assert.deepEqual(config.knowledge, custom.knowledge);
  assert.deepEqual(config.pillars, custom.pillars);
  assert.deepEqual(config.topics, custom.topics);
  config.knowledge?.pillars[0].topics.push({ id: "topic-b", label: "Extra" });
  config.pillars?.[0].levels[0].sublevels.push("Extra");
  if (config.topics) config.topics[0].name = "Changed";
  config.metrics[0].label = "Changed";
  config.modules.evaluations.dependencies.push("projects");
  assert.equal(custom.knowledge?.pillars[0].topics.length, 1);
  assert.deepEqual(custom.pillars?.[0].levels[0].sublevels, ["Topic"]);
  assert.equal(custom.topics?.[0].name, "Topic");
  assert.equal(custom.metrics?.[0].label, "Score");
  assert.deepEqual(custom.modules?.evaluations?.dependencies, ["hours"]);
  assert.equal(validateGoalConfig(config), false);
  assert.equal(validateGoalConfig(config, [...templateCatalog, custom]), true);
  assert.equal(validTemplate({ ...custom, knowledge: { pillars: [{ id: "x", label: "X", topics: [{ id: "t", label: "" }] }] } }), false);
  assert.equal(validTemplate({ ...custom, metrics: [{ id: "invalid", kind: "qualitative" }] }), false);
  assert.equal(validTemplate({ ...custom, pillars: [{ id: "broken" }] }), false);
});

test("reusable templates never copy progress into a new objective", () => {
  const custom: LearningTemplate = {
    id: "custom-progress", mode: "habilidade", label: "Idioma pessoal",
    areas: [{ id: "fala", label: "Fala", weight: 1 }],
    settings: { kind: "skill", skillType: "idiomas", proficiencyLevels: [] },
    metrics: [
      { id: "words", label: "Palavras", kind: "quantitative", unit: "palavras", direction: "at-least",
        initial: 100, current: 250, target: 1000, completedAt: "2026-12-01", source: { kind: "manual" }, update: { kind: "manual" } },
      { id: "fluency", label: "Fluência", kind: "qualitative", initial: "Básico", current: "Avançado",
        evidence: "Teste anterior", completion: { kind: "evidence", criterion: "Conversar por 30 minutos" },
        source: { kind: "manual" }, update: { kind: "manual" } },
    ],
  };
  assert.ok(validTemplate(custom));
  const created = createGoalConfig("habilidade", custom.id, "new-goal", "Espanhol", [...templateCatalog, custom]);
  assert.equal(created.metrics[0].kind === "quantitative" && created.metrics[0].current, undefined);
  assert.equal(created.metrics[0].kind === "quantitative" && created.metrics[0].target, 1000);
  assert.equal(created.metrics[1].kind === "qualitative" && created.metrics[1].current, undefined);
  assert.equal(created.metrics[1].completedAt, undefined);
  assert.equal(custom.metrics?.[0].kind === "quantitative" && custom.metrics[0].current, 250);
});
