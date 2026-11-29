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
import { supabase } from "../lib/supabase";
import { isEverestAccount, isRecord } from "../../shared/everests";
import type { EverestAccount } from "../../shared/everests";
export type EssayRecord = {
  categories?: string[];
  id: string;
  date: string;
  theme: string;
  scores: number[] | null;
  feedback: string[];
  notes: string;
};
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
  requiredLevel: number;
  isClaimed: boolean;
  claimedAt?: string;
};
export type StudyData = {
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
  assessments?: import("../components/AssessmentForm").Assessment[];
  activities?: {
    id: string;
    date: string;
    title: string;
    topicId: string;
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
  driveUrl?: string;
  methodDraft?: import("../components/Protocol").ProtocolDraft;

  topics: StudyTopic[];
  mockTests: MockTest[];
  errorBank: ErrorEntry[];
  fiveStepSessions: FiveStepSession[];
  weeklySchedule: WeeklySchedule;
  streakDays: number;
  attendanceHistory: Record<string, string>;
  questionHistory: QuestionEntry[];
  rewards: Reward[];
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

type StudyAccount = Omit<EverestAccount, "everests"> & {
  everests: { id: string; objective: string; data: StudyData }[];
};

function normalizeAccount(raw: unknown): StudyAccount {
  if (isEverestAccount(raw)) {
    return {
      ...raw,
      everests: raw.everests.map((everest) => ({
        ...everest,
        data: normalizeStudyData(everest.data),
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
        data: normalizeStudyData(raw, true),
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
        let restored = false;
        loaded.everests = loaded.everests.map((everest) => {
          const data = restoreMedicine(everest.objective, everest.data);
          if (data === everest.data) return everest;
          restored = true;
          return { ...everest, data };
        });
        etag.current = response.headers.get("ETag");
        latest.current = loaded;
        setAccount(loaded);
        if (restored) void persist(loaded);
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
    pending.current++;
    setSaving(true);
    queue.current = queue.current.then(async () => {
      try {
        const session = supabase
          ? (await supabase.auth.getSession()).data.session
          : null;
        if (supabase && (!session || session.user.id !== userId.current))
          throw Error("Sessão encerrada");
        const response = await fetch("/api/study-data", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(session
              ? { Authorization: `Bearer ${session.access_token}` }
              : {}),
            ...(etag.current ? { "If-Match": etag.current } : {}),
          },
          body: JSON.stringify(snapshot),
        });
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
              ? details.details
              : `save:${response.status}`,
          );
        }
        etag.current = response.headers.get("ETag") ?? etag.current;
        setConflict(false);
        setSaveError("");
      } catch (error) {
        setSaveError(
          error instanceof Error && error.message.includes("42501")
            ? "O banco bloqueou este salvamento por causa de uma permissão. Tente novamente após atualizar a página."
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
    const data = restoreMedicine(
      objective,
      normalizeStudyData({ topics: [], plan }),
    );
    commit({
      ...current,
      activeId: id,
      profileName: name,
      draft: undefined,
      everests: [...current.everests, { id, objective, data }],
    });
  };
  const save = () =>
    latest.current ? persist(latest.current) : Promise.resolve();
  const replace = (id: string, raw: Record<string, unknown>) => {
    validateBackup(raw);
    update(id, () =>
      normalizeStudyData({
        ...raw,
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
      if (latest.current) commit({ ...latest.current, draft });
    },
    selectEverest,
    createEverest,
    update,
    save,
    replace,
    isSaving,
    conflict,
    loadError,
    saveError,
    retryLoad: () => setAttempt((n) => n + 1),
  };
}
