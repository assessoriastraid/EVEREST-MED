import { useEffect, useRef, useState } from "react";
import type {
  StudyTopic,
  MockTest,
  ErrorEntry,
  FiveStepSession,
  WeeklySchedule,
} from "../types";
import type { SubjectInfo } from "../data/subjectPillarsData";
import { SUBJECTS_PILLARS_DATA } from "../data/subjectPillarsData";
import { defaultWeeklySchedule } from "../utils/initialStudyData";
import { restoreMedicine } from "../utils/restoreMedicine";
import { createTestJourneyData } from "../utils/testJourney";
import { applyStudyPlan, newStudyPlan, type Plan } from "../utils/journey";
import { applyPacAction, type PacAction, type ProtocolDraft } from "../utils/pac";
import type { Achievement } from "../utils/achievements";
import { supabase } from "../lib/supabase";
import { isEverestAccount, isRecord } from "../../shared/everests";
import type { EverestAccount } from "../../shared/everests";
import { createGoalConfig, legacyGoalConfig, templateCatalog, updateLegacyModuleOrder, validTemplate, validateGoalConfig, type LearningGoalConfig, type LearningTemplate } from "../utils/learningGoals";
import { enemLegacyFromConfig } from "../utils/enemGoalSync";
import type { LearningRecord } from "../utils/learningEvidence";
export type { EssayRecord } from "../utils/essays";
import type { EssayRecord, EssaySettings } from "../utils/essays";
export type QuestionEntry = {
  id: string;
  date: string;
  count: number;
  source?: string;
  topicId?: string;
  omitted?: number;
  minutes?: number;
  method?: boolean;
  correct: number;
  notes?: string;
};
export type Reward = {
  id: string;
  title: string;
  description: string;
  metric?: import("../utils/achievements").AchievementMetric;
  requiredLevel: number;
  isClaimed: boolean;
  claimedAt?: string;
};
export type StudyData = {
  learningGoal?: LearningGoalConfig;
  learningRecords?: LearningRecord[];
  testSourceId?: string;
  testGeneratedAt?: string;
  testEssayModuleInitialized?: boolean;
  plan?: import("../utils/journey").Plan;
  planHistory?: { until: string; plan: import("../utils/journey").Plan }[];
  moods?: Record<string, number>;
  calendarDaysRequired?: boolean;
  expectedCycles?: number;
  portraits?: string[];
  threshold?: number;
  reviewIntervals?: number[];
  reviewMinutes?: number;
  targetScore?: number;
  targetUnit?: string;
  examGoals?: { mockCount?: number; mockWeekly?: number; mockMonthly?: number; areaScores?: Record<string, number>; areaCorrect?: Record<string, number> };
  assessments?: import("../components/AssessmentForm").Assessment[];
  activities?: {
    id: string;
    date: string;
    title: string;
    topicId: string;
    contentKey?: string;
    kind?: string;
    minutes?: number;
    done: boolean;
  }[];
  reviewLog?: {
    topicName?: string;
    outcome?: "practice" | "retained" | "revalidate";
    checkpoint?: string;
    recordedAt?: number;
    id: string;
    topicId: string;
    date: string;
    due: string;
    count: number;
    notes: string;
  }[];
  reviewUrl?: string;
  essays?: EssayRecord[];
  essaySettings?: EssaySettings;
  essayModuleEnabled?: boolean;
  driveUrl?: string;
  methodDraft?: ProtocolDraft;

  topics: StudyTopic[];
  mockTests: MockTest[];
  errorBank: ErrorEntry[];
  fiveStepSessions: FiveStepSession[];
  weeklySchedule: WeeklySchedule;
  streakDays: number;
  attendanceHistory: Record<string, string>;
  questionHistory: QuestionEntry[];
  rewards: Reward[];
  achievements?: Achievement[];
  hiddenAchievementIds?: string[];
  hiddenRewardIds?: string[];
  pillarsData: SubjectInfo[];
  seenSublevels: Record<string, boolean>;
  stepDurations: Record<number, number>;
  [key: string]: unknown;
};
export function validateBackup(
  raw: unknown,
): asserts raw is Record<string, unknown> {
  const record = raw as Record<string, any>;
  const validTopic = (topic: any) =>
    topic &&
    typeof topic.id === "string" &&
    typeof topic.name === "string" &&
    typeof topic.subjectName === "string" &&
    typeof topic.area === "string" &&
    ["Pendente", "Estudando", "Revisado", "Dominado"].includes(topic.status);
  const validSchedule = (day: any) =>
    day &&
    ["seg", "ter", "qua", "qui", "sex", "sab", "dom"].includes(day.dayId) &&
    Array.isArray(day.tasks) &&
    day.tasks.every(
      (task: any) =>
        task &&
        typeof task.id === "string" &&
        typeof task.topic === "string" &&
        typeof task.subject === "string",
    );
  if (
    !record ||
    typeof record !== "object" ||
    !Array.isArray(record.topics) ||
    !record.topics.every(validTopic) ||
    (record.weeklySchedule !== undefined &&
      (!Array.isArray(record.weeklySchedule) ||
        !record.weeklySchedule.every(validSchedule)))
  )
    throw new Error("O arquivo não contém um backup válido deste aplicativo.");
  for (const key of [
    "mockTests",
    "errorBank",
    "fiveStepSessions",
    "questionHistory",
    "rewards",
    "achievements",
    "hiddenAchievementIds",
    "hiddenRewardIds",
    "pillarsData",
  ])
    if (record[key] !== undefined && !Array.isArray(record[key]))
      throw new Error(
        "O backup contém dados inválidos. Confira o arquivo antes de importar.",
      );
}
export function normalizeStudyData(
  raw: Record<string, unknown>,
  legacy = false,
): StudyData {
  const array = <T>(value: unknown, fallback: T[]): T[] =>
    Array.isArray(value) ? value : fallback;

  return {
    ...raw,
    topics: array(raw.topics, []),
    mockTests: array(raw.mockTests, []),
    errorBank: array(raw.errorBank, []),
    fiveStepSessions: array(raw.fiveStepSessions, []),
    weeklySchedule: array(raw.weeklySchedule, []),
    streakDays: Math.max(0, Number(raw.streakDays) || 0),
    attendanceHistory: (raw.attendanceHistory ?? {}) as Record<string, string>,
    questionHistory: array(raw.questionHistory, []),
    rewards: array(raw.rewards, []),
    achievements: array(raw.achievements, []),
    hiddenAchievementIds: array(raw.hiddenAchievementIds, []),
    hiddenRewardIds: array(raw.hiddenRewardIds, []),
    pillarsData: array(raw.pillarsData, legacy ? SUBJECTS_PILLARS_DATA : []),
    seenSublevels: (raw.seenSublevels ?? {}) as Record<string, boolean>,
    stepDurations: {
      1: 1200,
      2: 600,
      3: 600,
      4: 600,
      5: 1200,
      ...((raw.stepDurations ?? {}) as Record<number, number>),
    },
  };
}

export function initialLearningGoalData(config: LearningGoalConfig, plan: Plan, pillarsData: SubjectInfo[], topics: StudyTopic[]): StudyData {
  return restoreMedicine(config.templateId, normalizeStudyData({
    topics, pillarsData, plan, onboardingVersion: 1, learningGoal: config,
    // New ENEM journeys already carry the user's chosen catalog, including an empty one.
    ...(config.templateId === "enem" ? { medicinaCatalogVersion: 1 } : {}),
  }));
}

type StudyAccount = Omit<EverestAccount, "everests"> & {
  everests: { id: string; objective: string; data: StudyData }[];
  customTemplates?: LearningTemplate[];
};

const onboardingDraftKey = (userId: string) => `everwesty:onboarding:${userId}`;
const journeyDeletionKey = (userId: string) => `everwesty:journey-deletions:${userId}`;
const normalizeEtag = (value: string | null) => value?.replace(/^W\//, "") ?? null;

function readPendingJourneyDeletions(userId: string | null): string[] {
  if (!userId) return [];
  try {
    const value = JSON.parse(localStorage.getItem(journeyDeletionKey(userId)) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writePendingJourneyDeletions(userId: string | null, ids: string[]) {
  if (!userId) return;
  try {
    if (ids.length) localStorage.setItem(journeyDeletionKey(userId), JSON.stringify([...new Set(ids)]));
    else localStorage.removeItem(journeyDeletionKey(userId));
  } catch {
    // The in-memory deletion still proceeds when browser storage is unavailable.
  }
}

function removeEssayTestData(data: StudyData): { data: StudyData; changed: boolean } {
  const ids = new Set(data.essays?.filter((essay) => essay.testSample).map((essay) => essay.id));
  if (!ids.size) return { data, changed: false };
  return {
    changed: true,
    data: {
      ...data,
      essays: data.essays?.filter((essay) => !ids.has(essay.id)),
      assessments: data.assessments?.map((assessment) =>
        assessment.essayId && ids.has(assessment.essayId)
          ? { ...assessment, essayId: undefined }
          : assessment,
      ),
    },
  };
}

function removeOrphanErrorRecords(data: StudyData): { data: StudyData; changed: boolean } {
  const activeSessionIds = new Set(data.fiveStepSessions.map((session) => session.id));
  if (data.methodDraft?.id) activeSessionIds.add(data.methodDraft.id);
  const errorBank = data.errorBank.filter((entry) =>
    !entry.sessionId || activeSessionIds.has(entry.sessionId),
  );
  return errorBank.length === data.errorBank.length
    ? { data, changed: false }
    : { data: { ...data, errorBank }, changed: true };
}

function clearEssayTestDraft(userId: string | null, journeyId: string) {
  if (!userId) return;
  const key = `everwesty:essay-draft:${userId}:${journeyId}`;
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (value?.draft?.essay?.testSample) localStorage.removeItem(key);
  } catch {
    // Invalid or inaccessible drafts do not block server cleanup.
  }
}

type PendingPac = { id: string; journeyId: string; action: PacAction };
const pacStorageKey = (userId: string) => `everwesty:pac-pending:${userId}`;
const testJourneyName = (sourceName: string) => `${sourceName.trim()} · Z40`;
const legacyTestJourneyName = / · TESTE \(40 DIAS\)$/;
function automaticTestJourneyName(
  journey: { objective: string; data: { testSourceId?: string } },
  journeys: { id: string; objective: string }[],
): string | null {
  if (!journey.data.testSourceId ||
    (journey.objective !== "Z40" && !legacyTestJourneyName.test(journey.objective))) return null;
  const sourceName = journeys.find((item) => item.id === journey.data.testSourceId)?.objective.trim()
    || journey.objective.replace(legacyTestJourneyName, "").trim();
  return sourceName && sourceName !== "Z40" ? testJourneyName(sourceName) : null;
}

function readPendingPac(userId: string | null): PendingPac[] {
  if (!userId) return [];
  try {
    const pending = JSON.parse(localStorage.getItem(pacStorageKey(userId)) ?? "[]");
    if (!Array.isArray(pending)) return [];
    return pending.filter((entry) =>
      typeof entry?.id === "string" && typeof entry.journeyId === "string" &&
      typeof entry.action?.id === "string" && Number.isFinite(entry.action.at) &&
      (entry.action.type === "delete-session" ||
        (Number.isInteger(entry.action.step) && ["play", "pause", "resume", "finish", "confirm", "interrupt"].includes(entry.action.type))),
    );
  } catch {
    return [];
  }
}

function writePendingPac(userId: string | null, entries: PendingPac[]) {
  if (!userId) return;
  try {
    if (entries.length) localStorage.setItem(pacStorageKey(userId), JSON.stringify(entries));
    else localStorage.removeItem(pacStorageKey(userId));
  } catch {
    // Cloud persistence still works when browser storage is unavailable.
  }
}

export function normalizeAccount(raw: unknown): StudyAccount {
  if (isEverestAccount(raw)) {
    const customTemplates = Array.isArray(raw.customTemplates)
      ? raw.customTemplates.filter(validTemplate)
      : [];
    return {
      ...raw,
      customTemplates,
      everests: raw.everests.map((everest) => ({
        ...everest,
        objective: automaticTestJourneyName(everest, raw.everests) ?? everest.objective,
        data: (() => {
          const data = normalizeStudyData(everest.data);
          const config = validateGoalConfig(data.learningGoal, [...templateCatalog, ...customTemplates]) && data.learningGoal.id === everest.id
            ? updateLegacyModuleOrder(data.learningGoal)
            : legacyGoalConfig(everest.id, everest.objective, data);
          const renamedName = automaticTestJourneyName(everest, raw.everests);
          const namedConfig = renamedName
            ? { ...config, identification: { ...config.identification, name: renamedName } }
            : config;
          const initializeTestEssays = !!data.testSourceId && !data.testEssayModuleInitialized && config.mode === "prova";
          return {
            ...data,
            testEssayModuleInitialized: data.testSourceId ? true : data.testEssayModuleInitialized,
            learningGoal: initializeTestEssays ? {
              ...namedConfig,
              modules: { ...namedConfig.modules, essays: { ...namedConfig.modules.essays, enabled: true, manuallyDisabled: false } },
            } : namedConfig,
          };
        })(),
      })),
    };
  }
  if (!isRecord(raw) || "everestyVersion" in raw)
    throw Error("Formato de dados inválido");
  if (!Object.keys(raw).length)
    return { everestyVersion: 1, activeId: null, everests: [] };
  return {
    everestyVersion: 1,
    activeId: "medicina",
    everests: [
      {
        id: "medicina",
        objective: "Medicina",
        data: {
          ...normalizeStudyData(raw, true),
          learningGoal: legacyGoalConfig("medicina", "Medicina", raw),
        },
      },
    ],
  };
}

export function useStudyData() {
  const [account, setAccount] = useState<StudyAccount | null>(null);
  const latest = useRef<StudyAccount | null>(null);
  const userId = useRef<string | null>(null);
  const etag = useRef<string | null>(null);
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);
  const pacPendingIds = useRef(new Set<string>());
  const [isSaving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    const load = async () => {
      const session = supabase
        ? (await supabase.auth.getSession()).data.session
        : null;
      userId.current = session?.user.id ?? null;
      const headers = session
        ? { Authorization: `Bearer ${session.access_token}` }
        : undefined;
      return fetch("/api/study-data", { signal: controller.signal, headers });
    };
    load()
      .then(async (response) => {
        if (!response.ok) {
          const details = await response.json().catch(() => null);
          throw new Error(
            `load:${response.status}:${typeof details?.error === "string" ? details.error : ""}`,
          );
        }
        const raw = await response.json();
        if (controller.signal.aborted) return;
        const loaded = normalizeAccount(raw);
        const renamedTestJourney = isEverestAccount(raw) && raw.everests.some((item) =>
          automaticTestJourneyName(item, raw.everests) !== null);
        let restored = renamedTestJourney || !isEverestAccount(raw) || raw.everests.some((item) =>
          !validateGoalConfig(item.data.learningGoal, [...templateCatalog, ...(loaded.customTemplates ?? [])]) ||
          (item.data.learningGoal as LearningGoalConfig).id !== item.id,
        );
        const pendingJourneyDeletions = new Set(readPendingJourneyDeletions(userId.current));
        if (pendingJourneyDeletions.size) {
          loaded.everests = loaded.everests.filter((everest) => !pendingJourneyDeletions.has(everest.id));
          if (!loaded.everests.some((everest) => everest.id === loaded.activeId))
            loaded.activeId = loaded.everests[0]?.id ?? null;
          if (loaded.draftEverestId && pendingJourneyDeletions.has(loaded.draftEverestId)) {
            loaded.draft = undefined;
            loaded.draftEverestId = undefined;
          }
          restored = true;
        }
        loaded.everests = loaded.everests.map((everest) => {
          const restoredData = restoreMedicine(everest.data.learningGoal?.templateId ?? (everest.id === "medicina" ? "enem" : ""), everest.data);
          const errorsCleaned = removeOrphanErrorRecords(restoredData);
          const cleaned = removeEssayTestData(errorsCleaned.data);
          if (cleaned.changed) clearEssayTestDraft(userId.current, everest.id);
          if (restoredData === everest.data && !errorsCleaned.changed && !cleaned.changed) return everest;
          restored = true;
          return { ...everest, data: cleaned.data };
        });
        const pendingPac = readPendingPac(userId.current);
        let recoveredPac = false;
        for (const event of pendingPac) {
          const journey = loaded.everests.find((item) => item.id === event.journeyId);
          if (!journey) continue;
          const data = applyPacAction(journey.data, event.action);
          if (data === journey.data) continue;
          journey.data = data;
          recoveredPac = true;
        }
        if (recoveredPac) {
          restored = true;
          for (const event of pendingPac) pacPendingIds.current.add(event.id);
        } else if (pendingPac.length) {
          const replayedIds = new Set(pendingPac.map((entry) => entry.id));
          writePendingPac(userId.current, readPendingPac(userId.current).filter((entry) => !replayedIds.has(entry.id)));
        }
        // Existing journeys, including MEDICINA, never trigger onboarding on login.
        // The form is only opened deliberately to edit a journey or create a new one.
        if (loaded.draftEverestId) {
          loaded.draft = undefined;
          loaded.draftEverestId = undefined;
          restored = true;
        }
        etag.current = normalizeEtag(response.headers.get("ETag"));
        latest.current = loaded;
        setAccount(loaded);
        // Routine account migrations stay local. Persist the requested test name
        // correction and pending actions.
        if (restored && (renamedTestJourney || recoveredPac || pendingJourneyDeletions.size > 0)) void persist(loaded);
      })
      .catch((error) => {
        if (controller.signal.aborted || error.name === "AbortError") return;
        const message = error instanceof Error ? error.message : "";
        if (message.startsWith("load:401")) {
          setLoadError(
            "Sua sessão expirou ou não foi reconhecida pelo Supabase. Saia da conta e entre novamente.",
          );
        } else if (message.startsWith("load:404")) {
          setLoadError(
            "A tabela de estudos não foi encontrada no Supabase. É necessário aplicar a estrutura do banco.",
          );
        } else if (message.startsWith("load:42501") || message.startsWith("load:403")) {
          setLoadError(
            "O Supabase recusou o acesso aos seus estudos. Verifique as permissões da tabela study_states.",
          );
        } else {
          setLoadError(
            "Não foi possível carregar seus estudos. Tente novamente para continuar.",
          );
        }
      });
    return () => controller.abort();
  }, [attempt]);
  function persist(snapshot: StudyAccount) {
    const saveUser = userId.current;
    const payload: StudyAccount = {
      ...snapshot,
      activeId: snapshot.everests.some((everest) => everest.id === snapshot.activeId)
        ? snapshot.activeId
        : snapshot.everests[0]?.id ?? null,
      draftEverestId: snapshot.draftEverestId && snapshot.everests.some((everest) => everest.id === snapshot.draftEverestId)
        ? snapshot.draftEverestId
        : undefined,
      everests: snapshot.everests.map((everest) => ({
        ...everest,
        objective: everest.objective.trim() || "Minha jornada",
        data: normalizeStudyData(everest.data),
      })),
    };
    const pacIds = new Set(pacPendingIds.current);
    pending.current++;
    setSaving(true);
    queue.current = queue.current.then(async () => {
      try {
        let session = supabase
          ? (await supabase.auth.getSession()).data.session
          : null;
        if (
          supabase &&
          session?.expires_at &&
          session.expires_at * 1000 < Date.now() + 60_000
        ) {
          session = (await supabase.auth.refreshSession()).data.session;
        }
        if (supabase && (!session || session.user.id !== saveUser || saveUser !== userId.current))
          throw Error("Sessão encerrada");
        const send = (token?: string) =>
          fetch("/api/study-data", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              ...(etag.current ? { "If-Match": etag.current } : {}),
            },
            body: JSON.stringify(payload),
          });
        let response: Response | null = null;
        let lastFailure: unknown = null;
        for (let retry = 0; retry < 3; retry++) {
          try {
            response = await send(session?.access_token);
          } catch (error) {
            lastFailure = error;
            if (retry < 2)
              await new Promise((resolve) =>
                window.setTimeout(resolve, 450 * (retry + 1)),
              );
            continue;
          }
          if (response.status === 401 && supabase && retry === 0) {
            session = (await supabase.auth.refreshSession()).data.session;
            if (!session || session.user.id !== saveUser || saveUser !== userId.current) throw Error("Sessão encerrada");
            continue;
          }
          if ([429, 500, 502, 503, 504].includes(response.status) && retry < 2) {
            await new Promise((resolve) =>
              window.setTimeout(resolve, 450 * (retry + 1)),
            );
            continue;
          }
          break;
        }
        if (!response) throw lastFailure ?? Error("Falha de conexão");
        if (response.status === 412) {
          setConflict(true);
          setSaveError(
            "Outra tela salvou antes. Baixe um backup dos estudos que você alterou antes de recarregar.",
          );
          return;
        }
        if (!response.ok) {
          const details = await response.json().catch(() => null);
          throw new Error(
            typeof details?.details === "string"
              ? `${details.details}:save:${response.status}`
              : `save:${response.status}`,
          );
        }
        etag.current = normalizeEtag(response.headers.get("ETag")) ?? etag.current;
        if (pacIds.size) {
          for (const id of pacIds) pacPendingIds.current.delete(id);
          writePendingPac(saveUser, readPendingPac(saveUser).filter((entry) => !pacIds.has(entry.id)));
        }
        writePendingJourneyDeletions(
          saveUser,
          readPendingJourneyDeletions(saveUser).filter((id) =>
            payload.everests.some((everest) => everest.id === id),
          ),
        );
        setConflict(false);
        setSaveError("");
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        setSaveError(
          message.includes("42501")
            ? message.includes("Módulo de redações desativado")
              ? "Redações não estão habilitadas nesta jornada. Ative o módulo para salvar alterações de redação."
              : "O banco bloqueou este salvamento por causa de uma permissão. Tente novamente após atualizar a página."
            : message.includes("Sessão encerrada") || message.includes("save:401")
              ? "Sua sessão expirou. Entre novamente para salvar suas alterações."
              : message.includes("save:413")
                ? "Seus dados ficaram grandes demais para este salvamento. Faça um backup antes de continuar."
                : message.includes("save:400")
                  ? "O servidor recusou o formato do salvamento. Atualize a página e tente salvar novamente."
                  : message.includes("save:428")
                    ? "Sua sessão de estudo está desatualizada. Atualize a página antes de salvar novamente."
                    : message.includes("save:5")
                      ? "O servidor de estudos ficou indisponível. Seus dados continuam nesta tela; tente salvar novamente em alguns instantes."
                      : "Suas últimas alterações ainda não foram salvas. Verifique a conexão e tente novamente.",
        );
      } finally {
        pending.current--;
        if (!pending.current) setSaving(false);
      }
    });
    return queue.current;
  }
  const commit = (next: StudyAccount) => {
    latest.current = next;
    setAccount(next);
    void persist(next);
  };
  const update = (id: string, change: (current: StudyData) => StudyData) => {
    const current = latest.current;
    if (!current) return;
    commit({
      ...current,
      everests: current.everests.map((everest) =>
        everest.id === id
          ? { ...everest, data: change(everest.data) }
          : everest,
      ),
    });
  };
  const updatePac = (journeyId: string, action: PacAction) => {
    const current = latest.current;
    const journey = current?.everests.find((item) => item.id === journeyId);
    if (!current || !journey) return;
    const data = applyPacAction(journey.data, action);
    if (data === journey.data) return;
    // Keep the transition available if the page reloads before the POST returns.
    const pending = readPendingPac(userId.current);
    const eventId = crypto.randomUUID();
    pacPendingIds.current.add(eventId);
    writePendingPac(userId.current, [...pending, { id: eventId, journeyId, action }]);
    commit({
      ...current,
      everests: current.everests.map((item) => item.id === journeyId ? { ...item, data } : item),
    });
  };
  const selectEverest = (id: string) => {
    const current = latest.current;
    if (
      !current ||
      current.activeId === id ||
      !current.everests.some((e) => e.id === id)
    )
      return;
    commit({ ...current, activeId: id });
  };
  const createEverest = (
    objective: string,
    plan: import("../utils/journey").Plan,
    name: string,
  ) => {
    const current = latest.current;
    if (!current) return;
    const id = crypto.randomUUID();
    const config = createGoalConfig(plan.mode, plan.mode === "prova" ? "prova-personalizada" : "habilidade-personalizada", id, objective);
    const data = normalizeStudyData({ topics: [], plan, onboardingVersion: 1, learningGoal: config });
    commit({
      ...current,
      activeId: id,
      profileName: name,
      draft: undefined,
      draftEverestId: undefined,
      everests: [...current.everests, { id, objective, data }],
    });
  };
  const createLearningGoal = (
    config: LearningGoalConfig,
    plan: Plan,
    pillarsData: SubjectInfo[],
    topics: StudyTopic[],
    name?: string,
  ) => {
    const current = latest.current;
    if (!current || !validateGoalConfig(config, [...templateCatalog, ...(current.customTemplates ?? [])]) || current.everests.some((item) => item.id === config.id)) return;
    const data = initialLearningGoalData(config, plan, pillarsData, topics);
    commit({ ...current, activeId: config.id, profileName: name?.trim() || current.profileName,
      draft: undefined, draftEverestId: undefined,
      everests: [...current.everests, { id: config.id, objective: config.identification.name, data }],
    });
  };
  const updateLearningGoal = (id: string, config: LearningGoalConfig, pillarsData?: SubjectInfo[], topics?: StudyTopic[]) => {
    const current = latest.current;
    if (!current || config.id !== id || !validateGoalConfig(config, [...templateCatalog, ...(current.customTemplates ?? [])])) return;
    commit({ ...current, everests: current.everests.map((item) => {
      if (item.id !== id) return item;
      const nextConfig = config.settings.kind === "exam" ? {
        ...config, settings: { ...config.settings, date: config.deadline || undefined },
      } : config;
      const data = item.data.plan && config.start &&
        (item.data.plan.start !== config.start || item.data.plan.end !== config.deadline)
        ? applyStudyPlan(item.data, { ...item.data.plan, start: config.start, end: config.deadline, mode: config.mode })
        : item.data;
      return { ...item, objective: config.identification.name, data: {
        ...enemLegacyFromConfig(data, nextConfig),
        pillarsData: pillarsData ?? data.pillarsData,
        topics: topics ?? data.topics,
        learningGoal: nextConfig,
      } };
    }) });
  };
  const saveCustomTemplate = (template: LearningTemplate) => {
    const current = latest.current;
    if (!current || !validTemplate(template) || templateCatalog.some((item) => item.id === template.id)) return;
    commit({ ...current, customTemplates: [...(current.customTemplates ?? []).filter((item) => item.id !== template.id), template] });
  };
  const createTestEverest = (sourceId: string) => {
    const current = latest.current;
    const source = current?.everests.find((item) => item.id === sourceId);
    if (!current || !source || source.data.testSourceId) return;
    const existing = current.everests.find((item) => item.data.testSourceId === sourceId);
    if (existing) {
      selectEverest(existing.id);
      return;
    }
    const id = crypto.randomUUID();
    commit({
      ...current,
      activeId: id,
      everests: [...current.everests, {
        id,
        objective: testJourneyName(source.objective),
        data: (() => {
          const data = createTestJourneyData(source.data, sourceId);
          return { ...data, learningGoal: data.learningGoal ? {
            ...data.learningGoal, id,
            modules: { ...data.learningGoal.modules, essays: { ...data.learningGoal.modules.essays, enabled: true, manuallyDisabled: false } },
            identification: { ...data.learningGoal.identification, name: testJourneyName(source.objective) },
          } : legacyGoalConfig(id, testJourneyName(source.objective), data) };
        })(),
      }],
    });
  };
  const completeEverestSetup = (
    id: string,
    objective: string,
    plan: import("../utils/journey").Plan,
    name: string,
  ) => {
    const current = latest.current;
    if (!current || !current.everests.some((everest) => everest.id === id))
      return;
    const next = {
      ...current,
      activeId: id,
      profileName: name,
      draft: undefined,
      draftEverestId: undefined,
      everests: current.everests.map((everest) =>
        everest.id === id
          ? {
              ...everest,
              objective,
              data: restoreMedicine(everest.data.learningGoal?.templateId ?? (id === "medicina" ? "enem" : ""), {
                ...everest.data,
                plan: { ...plan, mode: everest.data.learningGoal?.mode ?? plan.mode },
                learningGoal: everest.data.learningGoal ? {
                  ...everest.data.learningGoal,
                  identification: { ...everest.data.learningGoal.identification, name: objective },
                } : undefined,
                onboardingVersion: 1,
              }),
            }
          : everest,
      ),
    };
    try {
      window.localStorage.removeItem(onboardingDraftKey(userId.current ?? ""));
    } catch {
      // A completed onboarding still proceeds when local storage is unavailable.
    }
    commit(next);
  };
  const editEverestSetup = (id: string) => {
    const current = latest.current;
    const everest = current?.everests.find((item) => item.id === id);
    if (!current || !everest) return;
    const draft: import("../utils/journey").Draft = {
      step: 0,
      name: current.profileName ?? "",
      objective: everest.objective,
      plan: everest.data.plan ?? newStudyPlan(),
    };
    const next = {
      ...current,
      activeId: id,
      draftEverestId: id,
      draft,
    };
    latest.current = next;
    setAccount(next);
    try {
      window.localStorage.setItem(
        onboardingDraftKey(userId.current ?? ""),
        JSON.stringify({ id, draft }),
      );
    } catch {
      // Editing remains available even when local storage is unavailable.
    }
  };
  const saveJourneyProfile = (id: string, name: string, objective: string, plan?: Plan) => {
    const current = latest.current;
    if (!current || !name.trim() || !objective.trim() || !current.everests.some((everest) => everest.id === id)) return;
    commit({
      ...current,
      profileName: name.trim(),
      everests: current.everests.map((everest) => everest.id === id ? {
        ...everest,
        objective: objective.trim(),
        data: { ...(plan ? applyStudyPlan(everest.data, plan) : everest.data),
          learningGoal: everest.data.learningGoal ? {
            ...everest.data.learningGoal,
            identification: { ...everest.data.learningGoal.identification, name: objective.trim() },
            ...(plan ? { start: plan.start, deadline: plan.end,
              settings: everest.data.learningGoal.settings.kind === "exam"
                ? { ...everest.data.learningGoal.settings, date: plan.end }
                : everest.data.learningGoal.settings,
            } : {}),
          } : undefined },
      } : everest),
    });
  };
  const deleteEverest = (id: string) => {
    const current = latest.current;
    if (!current || !current.everests.some((everest) => everest.id === id)) return;
    const remaining = current.everests.filter((everest) => everest.id !== id);
    const nextActive = current.activeId === id
      ? (remaining[0]?.id ?? null)
      : current.activeId;
    writePendingJourneyDeletions(userId.current, [...readPendingJourneyDeletions(userId.current), id]);
    commit({ ...current, activeId: nextActive, everests: remaining, draft: undefined, draftEverestId: undefined });
  };
  const save = () =>
    latest.current ? persist(latest.current) : Promise.resolve();
  useEffect(() => {
    const retryWhenOnline = () => {
      if (latest.current) void persist(latest.current);
    };
    window.addEventListener("online", retryWhenOnline);
    return () => window.removeEventListener("online", retryWhenOnline);
  }, []);
  const replace = (id: string, raw: Record<string, unknown>) => {
    validateBackup(raw);
    if (raw.learningGoal !== undefined && (!validateGoalConfig(raw.learningGoal, [...templateCatalog, ...(latest.current?.customTemplates ?? [])]) || raw.learningGoal.id !== id))
      throw new Error("O backup pertence a outro objetivo ou contém uma configuração inválida.");
    update(id, (current) =>
      normalizeStudyData({
        ...raw,
        learningGoal: raw.learningGoal ?? current.learningGoal,
        weeklySchedule: raw.weeklySchedule ?? [],
      }),
    );
  };
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (pending.current || saveError) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveError]);
  return {
    account,
    setDraft: (draft: import("../utils/journey").Draft | undefined) => {
      if (latest.current) {
        const next = {
          ...latest.current,
          draft,
          draftEverestId: draft
            ? latest.current.draftEverestId
            : undefined,
        };
        latest.current = next;
        setAccount(next);
        if (next.draftEverestId) {
          try {
            if (draft)
              window.localStorage.setItem(
                onboardingDraftKey(userId.current ?? ""),
                JSON.stringify({ id: next.draftEverestId, draft }),
              );
            else window.localStorage.removeItem(onboardingDraftKey(userId.current ?? ""));
          } catch {
            // The server save on completion remains available without local storage.
          }
          return;
        }
        commit(next);
      }
    },
    selectEverest,
    createEverest,
    createLearningGoal,
    updateLearningGoal,
    saveCustomTemplate,
    createTestEverest,
    completeEverestSetup,
    editEverestSetup,
    saveJourneyProfile,
    deleteEverest,
    update,
    updatePac,
    save,
    replace,
    isSaving,
    conflict,
    loadError,
    saveError,
    retryLoad: () => setAttempt((n) => n + 1),
  };
}
