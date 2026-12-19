import type { ActiveTab, StudyTopic } from "../types";
import type { SubjectInfo } from "../data/subjectPillarsData";

export type ModuleId = ActiveTab | "projects" | "evaluations" | "flashcards" | "hours";
type GoalMode = "prova" | "habilidade";
type GoalStatus = "planned" | "active" | "paused" | "completed" | "archived";
type MetricSource = { kind: "manual" } | { kind: "module"; moduleId: ModuleId; field: string };
type MetricUpdate = { kind: "manual" } | { kind: "automatic"; aggregation: "latest" | "sum" | "count" | "average" };

export type LearningMetric = {
  id: string;
  label: string;
  source: MetricSource;
  update: MetricUpdate;
  deadline?: string;
  completedAt?: string;
} & (
  | { kind: "quantitative"; unit: string; initial?: number; current?: number; target?: number; direction: "at-least" | "at-most" | "exact"; completion?: { kind: "threshold"; target: number; direction: "at-least" | "at-most" | "exact" } }
  | { kind: "qualitative"; initial?: string; current?: string; evidence?: string; completion: { kind: "evidence"; criterion: string } }
);

export type LearningGoalConfig = {
  version: 1;
  id: string;
  templateId: string;
  mode: GoalMode;
  identification: { name: string; description: string };
  icon: string;
  color: string;
  start: string;
  deadline: string;
  priority: number; // 1 (lowest) through 5 (highest)
  status: GoalStatus;
  areas: { id: string; label: string; weight: number }[]; // Relative weights, not mandated percentages.
  modules: Record<ModuleId, { enabled: boolean; manuallyDisabled?: boolean; label: string; description: string; icon: string; order: number; dependencies: ModuleId[] }>;
  terms: { goal: string; area: string; topic: string; session: string; assessment: string; completion: string };
  metrics: LearningMetric[];
  knowledge?: { pillars: { id: string; label: string; topics: { id: string; label: string }[] }[] };
  pillars?: SubjectInfo[];
  topics?: StudyTopic[];
  settings:
    | { kind: "exam"; examType: "enem" | "concurso" | "vestibular" | "certificacao" | "personalizada"; date?: string; scoringUnit?: string; passingScore?: number; maximumScore?: number; questionCount?: number; attemptsAllowed?: number; durationMinutes?: number; institution?: string; board?: string; format?: string; syllabus?: string; scoringSystem?: string; correctionCriteria?: string; preparationGoals?: string }
    | { kind: "skill"; skillType: "idiomas" | "tecnologia" | "musica" | "profissional" | "teorico" | "pratico" | "personalizada"; proficiencyLevels: string[]; initialLevel?: string; desiredLevel?: string; assessmentMethod?: string; practiceSessionsPerWeek?: number; evidenceCriteria?: string; theoreticalFoundations?: string; practicalCompetencies?: string; projects?: string; learningGoals?: string };
};

export type LearningTemplate = {
  id: string;
  mode: GoalMode;
  label: string;
  icon?: string;
  color?: string;
  areas: readonly { id: string; label: string; weight: number }[];
  modules?: Partial<Record<ModuleId, Partial<LearningGoalConfig["modules"][ModuleId]>>>;
  terms?: Partial<LearningGoalConfig["terms"]>;
  metrics?: readonly LearningMetric[];
  knowledge?: LearningGoalConfig["knowledge"];
  pillars?: SubjectInfo[];
  topics?: StudyTopic[];
  settings: LearningGoalConfig["settings"];
};

const legacyModuleIds: readonly ModuleId[] = [
  "dashboard", "analytics", "method", "pillars", "subjects", "errors",
  "achievements", "rewards", "calendar", "questions", "essays", "mocks",
  "reviews", "user", "projects", "evaluations", "flashcards", "hours",
];
const moduleIds: readonly ModuleId[] = [
  "dashboard", "analytics", "calendar", "pillars", "method", "essays", "mocks",
  "errors", "reviews", "questions", "achievements", "rewards",
  "subjects", "projects", "evaluations", "flashcards", "hours", "user",
];

export function updateLegacyModuleOrder(config: LearningGoalConfig): LearningGoalConfig {
  if (!legacyModuleIds.every((id, order) => config.modules[id]?.order === order)) return config;
  const modules = { ...config.modules };
  moduleIds.forEach((id, order) => {
    modules[id] = { ...modules[id], order };
  });
  return { ...config, modules };
}

const moduleLabels: Record<ModuleId, string> = {
  dashboard: "Visão geral", analytics: "Análises", method: "Método",
  pillars: "Pilares", subjects: "Conteúdos", errors: "Banco de erros",
  achievements: "Conquistas", rewards: "Recompensas", calendar: "Calendário",
  questions: "Questões", essays: "Redações", mocks: "Simulados",
  reviews: "Revisões", user: "Usuário", projects: "Projetos",
  evaluations: "Avaliações", flashcards: "Flashcards", hours: "Horas",
};

const genericAreas = [{ id: "geral", label: "Área principal", weight: 1 }] as const;
const languageAreas = ["Gramática", "Vocabulário", "Conversação", "Compreensão auditiva", "Leitura", "Escrita"].map((label) => ({ id: label.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, "-"), label, weight: 1 }));
const musicAreas = ["Teoria musical", "Harmonia", "Ritmo", "Técnica", "Repertório"].map((label) => ({ id: label.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, "-"), label, weight: 1 }));
const technologyAreas = ["Fundamentos", "Programação", "Projetos", "Testes"].map((label) => ({ id: label.toLowerCase(), label, weight: 1 }));
const enemAreas = [
  { id: "linguagens", label: "Linguagens", weight: 1 },
  { id: "humanas", label: "Ciências Humanas", weight: 1 },
  { id: "natureza", label: "Ciências da Natureza", weight: 1 },
  { id: "matematica", label: "Matemática", weight: 1 },
  { id: "redacao", label: "Redação", weight: 1 },
] as const;

export const templateCatalog: readonly LearningTemplate[] = [
  { id: "enem", mode: "prova", label: "ENEM", areas: enemAreas, settings: { kind: "exam", examType: "enem", scoringUnit: "Pontos ENEM" } },
  { id: "concurso", mode: "prova", label: "Concurso", areas: genericAreas, settings: { kind: "exam", examType: "concurso" } },
  { id: "vestibular", mode: "prova", label: "Vestibular", areas: genericAreas, settings: { kind: "exam", examType: "vestibular" } },
  { id: "certificacao", mode: "prova", label: "Certificação", areas: genericAreas, settings: { kind: "exam", examType: "certificacao" } },
  { id: "prova-personalizada", mode: "prova", label: "Prova personalizada", areas: genericAreas, settings: { kind: "exam", examType: "personalizada" } },
  { id: "idiomas", mode: "habilidade", label: "Idiomas", areas: languageAreas, settings: { kind: "skill", skillType: "idiomas", proficiencyLevels: [] } },
  { id: "tecnologia", mode: "habilidade", label: "Tecnologia", areas: technologyAreas, settings: { kind: "skill", skillType: "tecnologia", proficiencyLevels: [] } },
  { id: "musica", mode: "habilidade", label: "Música", areas: musicAreas, settings: { kind: "skill", skillType: "musica", proficiencyLevels: [] } },
  { id: "profissional", mode: "habilidade", label: "Profissional", areas: genericAreas, settings: { kind: "skill", skillType: "profissional", proficiencyLevels: [] } },
  { id: "teorico", mode: "habilidade", label: "Teórico", areas: genericAreas, settings: { kind: "skill", skillType: "teorico", proficiencyLevels: [] } },
  { id: "pratico", mode: "habilidade", label: "Prático", areas: genericAreas, settings: { kind: "skill", skillType: "pratico", proficiencyLevels: [] } },
  { id: "habilidade-personalizada", mode: "habilidade", label: "Habilidade personalizada", areas: genericAreas, settings: { kind: "skill", skillType: "personalizada", proficiencyLevels: [] } },
];

function makeModules(mode: GoalMode, templateId: string): LearningGoalConfig["modules"] {
  const modules = {} as LearningGoalConfig["modules"];
  for (const [order, id] of moduleIds.entries()) {
    modules[id] = {
      enabled: id === "essays" ? mode === "prova" : id === "projects" ? mode === "habilidade" : true,
      label: mode === "habilidade" && id === "questions" ? "Exercícios"
        : moduleLabels[id],
      description: "",
      icon: id,
      order,
      dependencies: id === "flashcards" ? ["errors"] : [],
    };
  }
  // This is a display preference. Server-side module permissions remain authoritative.
  return modules;
}

/** Validate an untrusted template before storing it or using it to create goals. */
export function validTemplate(value: unknown): value is LearningTemplate {
  const item = record(value);
  if (typeof item.id !== "string" || !item.id.trim() ||
      (item.mode !== "prova" && item.mode !== "habilidade") ||
      typeof item.label !== "string" || !item.label.trim() ||
      !Array.isArray(item.areas) ||
      item.modules !== undefined && (item.modules === null || typeof item.modules !== "object" || Array.isArray(item.modules)) ||
      item.terms !== undefined && (item.terms === null || typeof item.terms !== "object" || Array.isArray(item.terms)) ||
      item.metrics !== undefined && !Array.isArray(item.metrics) ||
      item.pillars !== undefined && !Array.isArray(item.pillars) ||
      item.topics !== undefined && !Array.isArray(item.topics) ||
      item.icon !== undefined && (typeof item.icon !== "string" || !item.icon.trim()) ||
      item.color !== undefined && (typeof item.color !== "string" || !item.color.trim())) return false;
  const mode = item.mode as GoalMode;
  const modules = makeModules(mode, item.id as string);
  const overrides = record(item.modules);
  for (const id of moduleIds) {
    if (overrides[id] !== undefined) {
      if (overrides[id] === null || typeof overrides[id] !== "object" || Array.isArray(overrides[id])) return false;
      const override = record(overrides[id]);
      modules[id] = { ...modules[id], ...override } as LearningGoalConfig["modules"][ModuleId];
    }
  }
  const terms = {
    goal: "Meta", area: "Área", topic: "Conteúdo", session: "Sessão",
    assessment: "Avaliação", completion: "Conclusão", ...record(item.terms),
  } as LearningGoalConfig["terms"];
  const example: LearningGoalConfig = {
    version: 1, id: "template-check", templateId: item.id as string, mode,
    identification: { name: item.label as string, description: "" },
    icon: (item.icon as string | undefined) ?? "target",
    color: (item.color as string | undefined) ?? "#ed1c2e", start: "", deadline: "",
    priority: 3, status: "planned", areas: item.areas,
    modules, terms, metrics: item.metrics ? [...item.metrics as LearningMetric[]] : [],
    settings: item.settings as LearningGoalConfig["settings"],
    knowledge: item.knowledge as LearningGoalConfig["knowledge"],
    pillars: item.pillars as SubjectInfo[] | undefined,
    topics: item.topics as StudyTopic[] | undefined,
  };
  return validateGoalConfig(example, [item as LearningTemplate]);
}

export function createGoalConfig(mode: GoalMode, templateId: string, id: string, name: string, templates: readonly LearningTemplate[] = templateCatalog): LearningGoalConfig {
  const template = templates.find((item) => item.id === templateId && item.mode === mode);
  if (!template || !validTemplate(template)) throw new Error(`Unknown or invalid ${mode} template: ${templateId}`);
  if (!id.trim() || !name.trim()) throw new Error("Goal id and name are required");
  const modules = makeModules(mode, templateId);
  for (const moduleId of moduleIds) {
    const override = template.modules?.[moduleId];
    if (override) modules[moduleId] = {
      ...modules[moduleId], ...override,
      dependencies: override.dependencies ? [...override.dependencies] : [...modules[moduleId].dependencies],
    };
  }
  const terms: LearningGoalConfig["terms"] = {
    goal: mode === "prova" ? "Meta da prova" : "Meta da habilidade",
    area: "Área", topic: "Conteúdo", session: "Sessão",
    assessment: "Avaliação", completion: mode === "prova" ? "Aprovação" : "Domínio",
    ...template.terms,
  };
  return {
    version: 1, id, templateId, mode,
    identification: { name: name.trim(), description: "" },
    icon: template.icon ?? (mode === "prova" ? "target" : "sparkles"),
    color: template.color ?? "#ed1c2e", start: "", deadline: "",
    priority: 3, status: "planned",
    areas: template.areas.map((area) => ({ ...area })),
    modules,
    terms,
    metrics: template.metrics ? template.metrics.map((metric) => {
      const fresh = structuredClone(metric);
      delete fresh.completedAt;
      if (fresh.kind === "quantitative") {
        delete fresh.initial;
        delete fresh.current;
      } else {
        delete fresh.initial;
        delete fresh.current;
        delete fresh.evidence;
      }
      return fresh;
    }) : mode === "prova"
      ? [{ id: "overall-score", label: "Resultado geral", kind: "quantitative", unit: template.settings.kind === "exam" ? template.settings.scoringUnit ?? "Pontos" : "Pontos", direction: "at-least", source: { kind: "module", moduleId: "evaluations", field: "score" }, update: { kind: "automatic", aggregation: "latest" } }]
      : [],
    knowledge: template.knowledge ? structuredClone(template.knowledge) : undefined,
    pillars: template.pillars ? structuredClone(template.pillars) : undefined,
    topics: template.topics ? structuredClone(template.topics) : undefined,
    settings: template.settings.kind === "skill"
      ? { ...template.settings, proficiencyLevels: [...template.settings.proficiencyLevels] }
      : { ...template.settings },
  };
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}
function addTarget(config: LearningGoalConfig, id: string, label: string, target: unknown, unit: string, moduleId: ModuleId, field: string): void {
  const value = number(target);
  if (value === undefined) return;
  const existing = config.metrics.find((metric) => metric.id === id);
  if (existing?.kind === "quantitative") {
    existing.target = value;
    existing.unit = unit;
    existing.completion = { kind: "threshold", target: value, direction: existing.direction };
  } else config.metrics.push({
    id, label, kind: "quantitative", unit, target: value, direction: "at-least",
    completion: { kind: "threshold", target: value, direction: "at-least" },
    source: { kind: "module", moduleId, field }, update: { kind: "automatic", aggregation: "latest" },
  });
}

export function legacyGoalConfig(id: string, objective: string, data: Record<string, unknown>): LearningGoalConfig {
  const plan = record(data.plan);
  const examGoals = record(data.examGoals);
  const essaySettings = record(data.essaySettings);
  const legacyMocks = Array.isArray(data.mockTests) ? data.mockTests : [];
  const hasEnemEvidence = id === "medicina" || data.medicinaCatalogVersion === 1 ||
    ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"].some((area) => area in record(examGoals.areaScores) || area in record(examGoals.areaCorrect)) ||
    legacyMocks.some((item) => "correctLinguagens" in record(item));
  const mode: GoalMode = hasEnemEvidence ? "prova" : plan.mode === "habilidade" ? "habilidade" : "prova";
  const config = createGoalConfig(mode, hasEnemEvidence ? "enem" : mode === "prova" ? "prova-personalizada" : "habilidade-personalizada", id, objective.trim() || "Minha jornada");
  config.status = "active";
  if (typeof plan.start === "string") config.start = plan.start;
  if (typeof plan.end === "string") config.deadline = plan.end;
  if (config.settings.kind === "exam" && config.deadline) config.settings.date = config.deadline;
  if (mode === "prova") {
    const legacyUnit = typeof data.targetUnit === "string" && data.targetUnit.trim() ? data.targetUnit : "Pontos";
    addTarget(config, "overall-score", "Resultado geral", data.targetScore, !hasEnemEvidence && legacyUnit === "Pontos ENEM" ? "Pontos" : legacyUnit, "evaluations", "score");
    if (hasEnemEvidence) {
      addTarget(config, "essay-score", "Nota da redação", essaySettings.target, "Pontos", "essays", "score");
      addTarget(config, "mocks-weekly", "Simulados por semana", examGoals.mockWeekly, "simulados/semana", "mocks", "weeklyCount");
      addTarget(config, "mocks-monthly", "Simulados por mês", examGoals.mockMonthly, "simulados/mês", "mocks", "monthlyCount");
      for (const area of config.areas) {
        const score = record(examGoals.areaScores)[area.label];
        const correct = record(examGoals.areaCorrect)[area.label];
        addTarget(config, `area-score:${area.id}`, `Nota em ${area.label}`, score, "Pontos", "evaluations", `areas.${area.id}.score`);
        addTarget(config, `area-correct:${area.id}`, `Acertos em ${area.label}`, correct, "acertos", "evaluations", `areas.${area.id}.correct`);
      }
    }
  } else {
    addTarget(config, "target-score", "Meta quantitativa", data.targetScore, typeof data.targetUnit === "string" && data.targetUnit.trim() ? data.targetUnit : "unidades", "evaluations", "score");
  }
  return config;
}

export function moduleEnabled(config: LearningGoalConfig, id: ModuleId): boolean {
  const enabled = (moduleId: ModuleId, seen: Set<ModuleId>): boolean => {
    if (seen.has(moduleId)) return false;
    const module = config.modules[moduleId];
    if (!module || (moduleId === "essays" && config.mode === "prova" ? module.manuallyDisabled : !module.enabled)) return false;
    const next = new Set(seen);
    next.add(moduleId);
    return module.dependencies.every((dependency) => enabled(dependency, next));
  };
  return enabled(id, new Set());
}

export function moduleLabel(config: LearningGoalConfig, id: ModuleId): string {
  return config.modules[id]?.label || moduleLabels[id];
}

export function validateGoalConfig(value: unknown, templates: readonly LearningTemplate[] = templateCatalog): value is LearningGoalConfig {
  const item = record(value);
  const identification = record(item.identification);
  const terms = record(item.terms);
  const settings = record(item.settings);
  const modules = record(item.modules);
  const template = templates.find((entry) => entry.id === item.templateId);
  const nonempty = (candidate: unknown) => typeof candidate === "string" && candidate.trim().length > 0;
  const date = (candidate: unknown) => typeof candidate === "string" && (candidate === "" || /^\d{4}-\d{2}-\d{2}$/.test(candidate));
  if (item.version !== 1 || !nonempty(item.id) || !template || item.mode !== template.mode ||
      !nonempty(identification.name) || typeof identification.description !== "string" ||
      !nonempty(item.icon) || !nonempty(item.color) || !date(item.start) || !date(item.deadline) ||
      !Number.isInteger(item.priority) || (item.priority as number) < 1 || (item.priority as number) > 5 ||
      !["planned", "active", "paused", "completed", "archived"].includes(String(item.status))) return false;
  if (!Array.isArray(item.areas) || item.areas.length === 0) return false;
  const areaIds = new Set<string>();
  let totalWeight = 0;
  for (const value of item.areas) {
    const area = record(value);
    if (!nonempty(area.id) || areaIds.has(area.id as string) || !nonempty(area.label) ||
        typeof area.weight !== "number" || !Number.isFinite(area.weight) || area.weight < 0) return false;
    areaIds.add(area.id as string);
    totalWeight += area.weight;
  }
  if (totalWeight <= 0 || !moduleIds.every((id) => {
    const module = record(modules[id]);
    return typeof module.enabled === "boolean" && nonempty(module.label) &&
      typeof module.description === "string" && nonempty(module.icon) &&
      Number.isInteger(module.order) && (module.order as number) >= 0 &&
      Array.isArray(module.dependencies) && module.dependencies.every((dep) => moduleIds.includes(dep));
  }) || !["goal", "area", "topic", "session", "assessment", "completion"].every((key) => nonempty(terms[key]))) return false;
  if (moduleIds.some((id) => {
    const module = record(modules[id]);
    const dependencies = module.dependencies as ModuleId[];
    return new Set(dependencies).size !== dependencies.length || dependencies.includes(id);
  })) return false;
  if (item.knowledge !== undefined) {
    const knowledge = record(item.knowledge);
    if (!Array.isArray(knowledge.pillars)) return false;
    const pillarIds = new Set<string>();
    for (const value of knowledge.pillars) {
      const pillar = record(value);
      if (!nonempty(pillar.id) || pillarIds.has(pillar.id as string) || !nonempty(pillar.label) || !Array.isArray(pillar.topics)) return false;
      pillarIds.add(pillar.id as string);
      const topicIds = new Set<string>();
      for (const value of pillar.topics) {
        const topic = record(value);
        if (!nonempty(topic.id) || topicIds.has(topic.id as string) || !nonempty(topic.label)) return false;
        topicIds.add(topic.id as string);
      }
    }
  }
  if (item.pillars !== undefined && (!Array.isArray(item.pillars) || !item.pillars.every((value) => {
    const pillar = record(value);
    return nonempty(pillar.id) && nonempty(pillar.name) && nonempty(pillar.area) &&
      nonempty(pillar.iconName) && Array.isArray(pillar.levels) && pillar.levels.every((value) => {
        const level = record(value);
        return Number.isInteger(level.level) && (level.level as number) > 0 &&
          nonempty(level.title) && typeof level.desc === "string" &&
          Array.isArray(level.sublevels) && level.sublevels.every((text) => typeof text === "string");
      });
  }))) return false;
  if (item.topics !== undefined && (!Array.isArray(item.topics) || !item.topics.every((value) => {
    const topic = record(value);
    return nonempty(topic.id) && nonempty(topic.name) && nonempty(topic.subjectName) &&
      nonempty(topic.area) && ["Alta", "Média", "Baixa"].includes(String(topic.incidence)) &&
      ["Pendente", "Estudando", "Revisado", "Dominado"].includes(String(topic.status)) &&
      typeof topic.level === "number" && Number.isFinite(topic.level);
  }))) return false;
  if (!Array.isArray(item.metrics)) return false;
  const metricIds = new Set<string>();
  for (const value of item.metrics) {
    const metric = record(value);
    const source = record(metric.source);
    const update = record(metric.update);
    const completion = record(metric.completion);
    if (!nonempty(metric.id) || metricIds.has(metric.id as string) || !nonempty(metric.label)) return false;
    metricIds.add(metric.id as string);
    if (metric.deadline !== undefined && !date(metric.deadline) || metric.completedAt !== undefined && typeof metric.completedAt !== "string") return false;
    if (!(source.kind === "manual" || source.kind === "module" && moduleIds.includes(source.moduleId as ModuleId) && nonempty(source.field))) return false;
    if (!(update.kind === "manual" || update.kind === "automatic" && ["latest", "sum", "count", "average"].includes(String(update.aggregation)))) return false;
    if (metric.kind === "quantitative") {
      if (!nonempty(metric.unit) || !["at-least", "at-most", "exact"].includes(String(metric.direction)) ||
          [metric.initial, metric.current, metric.target].some((n) => n !== undefined && (typeof n !== "number" || !Number.isFinite(n) || n < 0)) ||
          metric.completion !== undefined && (completion.kind !== "threshold" || typeof completion.target !== "number" || !Number.isFinite(completion.target) || completion.target < 0 || !["at-least", "at-most", "exact"].includes(String(completion.direction)))) return false;
    } else if (metric.kind === "qualitative") {
      if (completion.kind !== "evidence" || !nonempty(completion.criterion) ||
          [metric.initial, metric.current, metric.evidence].some((text) => text !== undefined && typeof text !== "string")) return false;
    } else return false;
  }
  if (item.mode === "prova") return settings.kind === "exam" &&
    ["enem", "concurso", "vestibular", "certificacao", "personalizada"].includes(String(settings.examType)) &&
    (settings.date === undefined || date(settings.date)) &&
    (settings.scoringUnit === undefined || nonempty(settings.scoringUnit)) &&
    [settings.passingScore, settings.maximumScore].every((n) => n === undefined || typeof n === "number" && Number.isFinite(n) && n >= 0) &&
    [settings.attemptsAllowed, settings.durationMinutes, settings.questionCount].every((n) => n === undefined || Number.isInteger(n) && (n as number) > 0) &&
    [settings.institution, settings.board, settings.format, settings.syllabus, settings.scoringSystem, settings.correctionCriteria, settings.preparationGoals].every((text) => text === undefined || typeof text === "string");
  return settings.kind === "skill" &&
    ["idiomas", "tecnologia", "musica", "profissional", "teorico", "pratico", "personalizada"].includes(String(settings.skillType)) &&
    Array.isArray(settings.proficiencyLevels) && settings.proficiencyLevels.every(nonempty) &&
    (settings.desiredLevel === undefined || nonempty(settings.desiredLevel)) &&
    [settings.initialLevel, settings.assessmentMethod, settings.evidenceCriteria, settings.theoreticalFoundations, settings.practicalCompetencies, settings.projects, settings.learningGoals].every((text) => text === undefined || typeof text === "string") &&
    (settings.practiceSessionsPerWeek === undefined || Number.isInteger(settings.practiceSessionsPerWeek) && (settings.practiceSessionsPerWeek as number) >= 0);
}
