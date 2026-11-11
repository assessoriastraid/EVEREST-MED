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
import {
  initialStudyTopics,
  defaultWeeklySchedule,
} from "../utils/initialStudyData";
import { supabase } from "../lib/supabase";
export type QuestionEntry = {
  id: string;
  date: string;
  count: number;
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
const readLocal = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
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
export function normalizeStudyData(raw: Record<string, unknown>): StudyData {
  const array = <T>(value: unknown, fallback: T[]): T[] =>
    Array.isArray(value) ? value : fallback;
  return {
    ...raw,
    topics: array(raw.topics, initialStudyTopics),
    mockTests: array(raw.mockTests, []),
    errorBank: array(raw.errorBank, []),
    fiveStepSessions: array(raw.fiveStepSessions, []),
    weeklySchedule: array(
      raw.weeklySchedule,
      defaultWeeklySchedule as WeeklySchedule,
    ),
    streakDays: Math.max(0, Number(raw.streakDays) || 0),
    attendanceHistory: (raw.attendanceHistory ??
      readLocal("everest_attendance_history", {})) as Record<string, string>,
    questionHistory: array(
      raw.questionHistory,
      readLocal<QuestionEntry[]>("everest_questions_history_v2", []),
    ),
    rewards: array(raw.rewards, readLocal<Reward[]>("everest_rewards_v5", [])),
    pillarsData: array(
      raw.pillarsData,
      readLocal("everest_pillars_data", SUBJECTS_PILLARS_DATA),
    ),
    seenSublevels: (raw.seenSublevels ??
      readLocal("everest_seen_sublevels", {})) as Record<string, boolean>,
    stepDurations: {
      1: 720,
      2: 360,
      3: 600,
      4: 600,
      5: 1200,
      ...((raw.stepDurations ??
        readLocal("everest_5step_durations_v1", {})) as Record<number, number>),
    },
  };
}
export function useStudyData() {
  const [data, setData] = useState<StudyData | null>(null);
  const latest = useRef<StudyData | null>(null);
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);
  const [isSaving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    const load = async () => {
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      const headers = session ? { Authorization: `Bearer ${session.access_token}` } : undefined;
      return fetch("/api/study-data", { signal: controller.signal, headers });
    };
    load()
      .then(async (response) => {
        if (!response.ok) throw new Error("load");
        const raw = await response.json();
        if (!raw || typeof raw !== "object" || Array.isArray(raw))
          throw new Error("load");
        if (controller.signal.aborted) return;
        latest.current = normalizeStudyData(raw);
        setData(latest.current);
      })
      .catch((error) => {
        if (error.name !== "AbortError")
          setLoadError(
            "Não foi possível carregar seus estudos. Tente novamente para continuar.",
          );
      });
    return () => controller.abort();
  }, [attempt]);
  const persist = (snapshot: StudyData) => {
    pending.current++;
    setSaving(true);
    queue.current = queue.current.then(async () => {
      try {
        const session = supabase ? (await supabase.auth.getSession()).data.session : null;
        const response = await fetch("/api/study-data", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
          },
          body: JSON.stringify(snapshot),
        });
        if (!response.ok) throw new Error("save");
        setLastSavedAt(
          new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
        setSaveError("");
      } catch {
        setSaveError(
          "Suas últimas alterações ainda não foram salvas. Verifique a conexão e tente novamente.",
        );
      } finally {
        pending.current--;
        if (!pending.current) setSaving(false);
      }
    });
    return queue.current;
  };
  const update = (change: (current: StudyData) => StudyData) => {
    if (!latest.current) return;
    const next = change(latest.current);
    latest.current = next;
    setData(next);
    void persist(next);
  };
  const save = () =>
    latest.current ? persist(latest.current) : Promise.resolve();
  const replace = (raw: Record<string, unknown>) => {
    validateBackup(raw);
    const next = normalizeStudyData({
      ...raw,
      weeklySchedule: raw.weeklySchedule ?? [],
    });
    latest.current = next;
    setData(next);
    void persist(next);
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
    data,
    update,
    save,
    replace,
    isSaving,
    lastSavedAt,
    loadError,
    saveError,
    retryLoad: () => setAttempt((n) => n + 1),
  };
}
