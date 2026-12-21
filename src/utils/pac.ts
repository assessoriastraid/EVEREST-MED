import type { SubjectInfo } from "../data/subjectPillarsData";
import type { StudyData } from "../hooks/useStudyData";
import type { ErrorEntry, FiveStepSession, StudyTopic } from "../types";
import { dateKey } from "./dates";
import { masteryEvidence } from "./retention";
import { pacOutcomeLabels, pacQuestionKey, pacQuestionTotals, validatePacItems, type PacQuestionItem } from "./pacQuestions";

export const pacStages = [
  { name: "Aquisição", seconds: 1200, goal: 0, objective: "Compreenda os fundamentos do conteúdo.", instructions: "Estude com livros, videoaulas, IA ou outros materiais que você separou." },
  { name: "Compreensão", seconds: 600, goal: 0, objective: "Identifique lacunas na sua compreensão.", instructions: "Explique o conteúdo com suas próprias palavras pela técnica de Feynman." },
  { name: "Diagnóstico", seconds: 600, goal: 10, objective: "Identifique dificuldades conceituais, interpretativas e práticas.", instructions: "Resolva 10 questões nos seus materiais e anote os pontos que travaram." },
  { name: "Recuperação", seconds: 600, goal: 10, objective: "Corrija as lacunas encontradas no diagnóstico.", instructions: "Resolva 10 questões direcionadas às dificuldades que você identificou." },
  { name: "Validação", seconds: 1200, goal: 20, objective: "Valide seu domínio com 20 questões inéditas e sem consulta.", instructions: "Resolva todas as questões e acerte pelo menos 16. Pressione «Terminei o exercício» dentro dos 20 minutos para registrar o fim." },
] as const;

export const pacDuration = pacStages.reduce((sum, stage) => sum + stage.seconds, 0);
export const pacDurations = Object.fromEntries(pacStages.map((stage, index) => [index + 1, stage.seconds]));

export type PacQuestions = {
  answered: number;
  correct: number;
};

export type PacStageInput = {
  notes: string;
  questions?: PacQuestions;
  items?: PacQuestionItem[];
  validationRules?: boolean;
  sendErrors?: boolean;
};

export type PacStageRecord = PacStageInput & {
  date?: string;
  elapsed: number;
  finishedOnTime: boolean;
  interrupted?: boolean;
};

export type PacDraft = {
  version: 1;
  id: string;
  topicId: string;
  attempt: number;
  records: PacStageRecord[];
  clock: { startedAt: number; finishedAt?: number; pausedAt?: number; pausedMs?: number } | null;
  pendingInput?: PacStageInput;
};

export type LegacyProtocolDraft = {
  version?: undefined;
  id: string;
  topicId: string;
  step: number;
  times: number[];
  notes: string;
  answered: number[];
  correct: number[];
};

export type ProtocolDraft = PacDraft | LegacyProtocolDraft;

type PacEvent = { id: string; step: number; at: number };
export type PacAction = { type: "delete-session"; id: string; at: number } | (PacEvent & (
  | { type: "play"; topic?: StudyTopic }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "finish" }
  | { type: "confirm"; input: PacStageInput; reviewIntervals: number[] }
  | { type: "interrupt"; reason: string; input?: PacStageInput }
));

const normalized = (value: string) => value.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
export const studyContentKey = (subject: string, name: string) => JSON.stringify([normalized(subject), normalized(name)]);
export const pillarContentKey = (subject: SubjectInfo, level: number, name: string) => `${subject.id}::${level}::${name}`;

type ContentChoice = {
  key: string;
  pillar: string;
  pillarLevel: number;
  topic: Omit<StudyTopic, "id"> & { id?: string };
};

export function pacContent(data: Pick<StudyData, "topics" | "pillarsData">): ContentChoice[] {
  const choices = new Map<string, ContentChoice>();
  for (const subject of data.pillarsData) {
    for (const level of subject.levels) {
      for (const name of level.sublevels) {
        const key = studyContentKey(subject.name, name);
        choices.set(key, {
          key,
          pillar: level.title,
          pillarLevel: level.level,
          topic: { name, subjectName: subject.name, level: level.level, area: subject.area, status: "Pendente", incidence: "Alta" },
        });
      }
    }
  }
  for (const topic of data.topics) {
    const key = studyContentKey(topic.subjectName, topic.name);
    const existing = choices.get(key);
    choices.set(key, { key, topic, pillar: existing?.pillar ?? `Pilar ${topic.level}`, pillarLevel: existing?.pillarLevel ?? topic.level });
  }
  return [...choices.values()].sort((a, b) =>
    a.topic.subjectName.localeCompare(b.topic.subjectName, "pt-BR") ||
    a.pillarLevel - b.pillarLevel || a.topic.name.localeCompare(b.topic.name, "pt-BR"),
  );
}

export function pacAttempt(history: FiveStepSession[], topicId: string) {
  const attempts = history.filter((session) => session.topicId === topicId);
  return Math.max(attempts.length, ...attempts.map((session) => session.pac?.attempt ?? 0)) + 1;
}

export function currentPacDraft(data: Pick<StudyData, "methodDraft" | "fiveStepSessions">): PacDraft | undefined {
  const draft = data.methodDraft;
  if (!draft || draft.version === 1) return draft;
  const step = Math.min(pacStages.length - 1, Math.max(0, draft.step));
  const answersFor = (index: number) => {
    const answered = Math.max(0, Math.min(pacStages[index].goal, draft.answered?.[index - 2] ?? 0));
    return { answered, correct: Math.max(0, Math.min(answered, draft.correct?.[index - 2] ?? 0)) };
  };
  return {
    version: 1,
    id: draft.id,
    topicId: draft.topicId,
    attempt: pacAttempt(data.fiveStepSessions, draft.topicId),
    clock: null,
    pendingInput: { notes: step === 1 ? draft.notes ?? "" : "", questions: step >= 2 ? answersFor(step) : undefined, sendErrors: step >= 2 },
    records: pacStages.slice(0, step).map((stage, index) => ({
      elapsed: Math.max(0, Math.min(stage.seconds, draft.times?.[index] ?? 0)),
      notes: index === 1 ? draft.notes ?? "" : "",
      finishedOnTime: true,
      questions: stage.goal > 0 ? answersFor(index) : undefined,
    })),
  };
}

export function pacClock(draft: PacDraft | undefined, now: number) {
  const step = draft?.records.length ?? 0;
  const seconds = pacStages[step].seconds;
  const clock = draft?.clock;
  if (!clock) return { phase: "ready" as const, remaining: seconds, elapsed: 0, finishedOnTime: false };
  const stoppedAt = clock.finishedAt ?? clock.pausedAt ?? now;
  const rawElapsedMs = Math.max(0, stoppedAt - clock.startedAt - (clock.pausedMs ?? 0));
  const elapsedMs = Math.min(seconds * 1000, rawElapsedMs);
  const finishedOnTime = clock.finishedAt != null && clock.finishedAt >= clock.startedAt && rawElapsedMs <= seconds * 1000;
  return {
    phase: finishedOnTime || rawElapsedMs >= seconds * 1000 ? "recording" as const
      : clock.pausedAt != null ? "paused" as const : "running" as const,
    remaining: Math.ceil((seconds * 1000 - elapsedMs) / 1000),
    elapsed: Math.floor(elapsedMs / 1000),
    finishedOnTime,
  };
}

export function pacValidation(record: PacStageRecord | undefined) {
  const answered = record?.questions?.answered ?? 0;
  const correct = record?.questions?.correct ?? 0;
  const percentage = answered ? correct / answered : 0;
  return [
    { label: "20 questões respondidas", passed: answered === 20 },
    { label: "Pelo menos 16 acertos", passed: correct >= 16 },
    { label: "Aproveitamento mínimo de 80%", passed: percentage >= 0.8 },
    { label: "Conclusão dentro de 20 minutos", passed: !!record?.finishedOnTime },
    { label: "Questões inéditas e sem consulta", passed: !!record?.validationRules },
  ];
}

function validQuestions(questions: PacQuestions | undefined, goal: number) {
  return !!questions && Number.isInteger(questions.answered) && Number.isInteger(questions.correct) &&
    questions.answered >= 0 && questions.answered <= goal &&
    questions.correct >= 0 && questions.correct <= questions.answered;
}

function updateSeen(data: StudyData, topic: StudyTopic) {
  const key = studyContentKey(topic.subjectName, topic.name);
  for (const subject of data.pillarsData) {
    for (const level of subject.levels) {
      const name = level.sublevels.find((name) => studyContentKey(subject.name, name) === key);
      if (name) return { ...data.seenSublevels, [pillarContentKey(subject, level.level, name)]: true };
    }
  }
  return data.seenSublevels;
}

function withErrorRecord(data: StudyData, draft: PacDraft, topic: StudyTopic, index: number, record: PacStageRecord, date: string) {
  if (record.items) {
    const existing = new Set(data.errorBank.map((entry) => entry.id));
    const entries = record.items.flatMap<ErrorEntry>((item, position) => {
      if (item.outcome === "correct" && !item.saveToBank) return [];
      if (item.outcome === "blank" && record.interrupted && !item.reason && !item.observation) return [];
      const number = position + 1;
      const id = pacQuestionKey(draft.id, index, number);
      if (existing.has(id)) return [];
      return [{
        id, date,
        topicId: topic.id, topicName: topic.name, subjectName: topic.subjectName, area: topic.area, level: topic.level,
        sessionId: draft.id,
        source: `PAC · ${pacStages[index].name}`,
        category: "A classificar",
        questionContext: `Questão ${number} · ${pacOutcomeLabels[item.outcome]}`,
        causeAnalysis: item.observation ?? "",
        correctionAction: "",
        resolved: false,
        pacQuestion: { number, outcome: item.outcome, reason: item.reason },
      }];
    });
    return entries.length ? [...entries, ...data.errorBank] : data.errorBank;
  }
  const questions = record.questions;
  const wrong = questions ? questions.answered - questions.correct : 0;
  const id = `${draft.id}:etapa:${index + 1}`;
  if (!record.sendErrors || !wrong || data.errorBank.some((entry) => entry.id === id)) return data.errorBank;
  const entry: ErrorEntry = {
    id,
    date,
    topicId: topic.id,
    topicName: topic.name,
    subjectName: topic.subjectName,
    area: topic.area,
    level: topic.level,
    sessionId: draft.id,
    source: `PAC · ${pacStages[index].name}`,
    category: "A classificar",
    questionContext: `${wrong} ${wrong === 1 ? "erro registrado" : "erros registrados"} em ${questions!.answered} questões respondidas.`,
    causeAnalysis: record.notes,
    correctionAction: "Retomar as questões erradas e revisar a causa de cada erro.",
    resolved: false,
  };
  return [entry, ...data.errorBank];
}

function deleteSession(data: StudyData, id: string): StudyData {
  const session = data.fiveStepSessions.find((item) => item.id === id);
  if (!session) return data;
  const fiveStepSessions = data.fiveStepSessions.filter((item) => item.id !== id);
  const otherSessions = fiveStepSessions
    .filter((item) => item.topicId === session.topicId)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.recordedAt ?? 0) - (a.recordedAt ?? 0));
  const previousMastery = masteryEvidence(data).get(session.topicId);
  const remainingMastery = masteryEvidence({ ...data, fiveStepSessions }).get(session.topicId);
  const answered = session.answered?.reduce((sum, value) => sum + value, 0);
  const correct = session.step3Correct + session.step4Correct + session.step5Correct;
  return {
    ...data,
    fiveStepSessions,
    errorBank: data.errorBank.filter((entry) =>
      entry.sessionId !== id && !entry.id.startsWith(`${id}:`),
    ),
    questionHistory: data.questionHistory.filter((entry) =>
      !entry.method || (entry.id !== id && !entry.id.startsWith(`${id}:etapa:`)),
    ),
    topics: data.topics.map((topic) => {
      if (topic.id !== session.topicId) return topic;
      const statusChanged = previousMastery !== remainingMastery &&
        (topic.status === "Dominado" || topic.status === "Estudando");
      return {
        ...topic,
        status: statusChanged ? remainingMastery ? "Dominado" : "Estudando" : topic.status,
        lastStudyDate: topic.lastStudyDate === session.date ? otherSessions[0]?.date : topic.lastStudyDate,
        feynmanExplanation: session.feynmanNotes && topic.feynmanExplanation === session.feynmanNotes
          ? otherSessions.find((item) => item.feynmanNotes)?.feynmanNotes
          : topic.feynmanExplanation,
        questionsSolved: answered == null ? topic.questionsSolved : Math.max(0, (topic.questionsSolved ?? 0) - answered),
        questionsCorrect: answered == null ? topic.questionsCorrect : Math.max(0, (topic.questionsCorrect ?? 0) - correct),
      };
    }),
  };
}

export function applyPacAction(data: StudyData, action: PacAction): StudyData {
  if (action.type === "delete-session") return deleteSession(data, action.id);
  const draft = currentPacDraft(data);
  if (action.type === "play" && action.topic && !draft && action.step === 0) {
    if (data.fiveStepSessions.some((session) => session.id === action.id)) return data;
    const candidate = action.topic;
    const key = studyContentKey(candidate.subjectName, candidate.name);
    const existing = data.topics.find((topic) => topic.id === candidate.id || studyContentKey(topic.subjectName, topic.name) === key);
    return {
      ...data,
      topics: existing ? data.topics : [...data.topics, candidate],
      methodDraft: {
        version: 1,
        id: action.id,
        topicId: existing?.id ?? candidate.id,
        attempt: pacAttempt(data.fiveStepSessions, existing?.id ?? candidate.id),
        clock: { startedAt: action.at },
        records: [],
      },
    };
  }
  if (!draft || draft.id !== action.id || draft.records.length !== action.step) return data;
  const { step, at } = action;
  const stage = pacStages[step];
  const clock = pacClock(draft, at);
  if (action.type === "play") {
    if (clock.phase !== "ready") return data;
    return { ...data, methodDraft: { ...draft, clock: { startedAt: at } } };
  }
  if (action.type === "pause") {
    if (!draft.clock || clock.phase !== "running" || at < draft.clock.startedAt) return data;
    return { ...data, methodDraft: { ...draft, clock: { ...draft.clock, pausedAt: at } } };
  }
  if (action.type === "resume") {
    if (!draft.clock || clock.phase !== "paused" || draft.clock.pausedAt == null || at < draft.clock.pausedAt) return data;
    return { ...data, methodDraft: { ...draft, clock: {
      ...draft.clock, pausedAt: undefined, pausedMs: (draft.clock.pausedMs ?? 0) + at - draft.clock.pausedAt,
    } } };
  }
  if (action.type === "finish") {
    if (!draft.clock || draft.clock.finishedAt != null || draft.clock.pausedAt != null ||
        at < draft.clock.startedAt || at - draft.clock.startedAt - (draft.clock.pausedMs ?? 0) > stage.seconds * 1000) return data;
    return { ...data, methodDraft: { ...draft, clock: { ...draft.clock, finishedAt: at } } };
  }
  const interrupted = action.type === "interrupt" ? action.reason.trim() : undefined;
  if (action.type === "interrupt" && !interrupted) return data;
  if (action.type === "confirm" && clock.phase !== "recording") return data;
  const input = action.input;
  const items = validatePacItems(input?.items, stage.goal);
  const totals = items ? pacQuestionTotals(items) : undefined;
  const questions = totals
    ? { answered: totals.answered, correct: totals.correct }
    : stage.goal && input?.items == null && validQuestions(input?.questions, stage.goal) ? input?.questions : undefined;
  if (action.type === "confirm" && stage.goal > 0 && !questions) return data;

  const topic = data.topics.find((item) => item.id === draft.topicId);
  const date = dateKey(new Date(at));
  const record: PacStageRecord = {
    date,
    notes: input?.notes.trim() ?? "",
    questions,
    items,
    validationRules: input?.validationRules,
    sendErrors: input?.sendErrors,
    elapsed: clock.elapsed,
    finishedOnTime: clock.finishedOnTime,
    interrupted: !!interrupted,
  };
  const records = [...draft.records, record];
  const errorBank = topic ? withErrorRecord(data, draft, topic, step, record, date) : data.errorBank;
  const seenSublevels = topic && !interrupted && step === 0 ? updateSeen(data, topic) : data.seenSublevels;

  if (action.type === "confirm" && step < pacStages.length - 1)
    return { ...data, seenSublevels, errorBank, methodDraft: { ...draft, records, clock: null, pendingInput: undefined } };

  const passed = !interrupted && pacValidation(records[4]).every((criterion) => criterion.passed);
  const answered = [2, 3, 4].map((index) => records[index]?.questions?.answered ?? 0);
  const correct = [2, 3, 4].map((index) => records[index]?.questions?.correct ?? 0);
  const session: FiveStepSession = {
    id: draft.id,
    topicId: draft.topicId,
    topicName: topic?.name ?? "Conteúdo arquivado",
    date,
    recordedAt: at,
    interrupted,
    elapsedSeconds: records.reduce((total, item) => total + item.elapsed, 0),
    stageSeconds: records.map((item) => item.elapsed),
    answered,
    step3Correct: correct[0],
    step4Correct: correct[1],
    step5Correct: correct[2],
    passedValidation: passed,
    feynmanNotes: records[1]?.notes,
    reviewIntervals: action.type === "confirm" ? action.reviewIntervals : undefined,
    pac: { attempt: draft.attempt, stages: records, subjectName: topic?.subjectName, pillar: topic?.level },
  };
  return {
    ...data,
    methodDraft: undefined,
    seenSublevels: passed && topic ? updateSeen(data, topic) : seenSublevels,
    fiveStepSessions: [session, ...data.fiveStepSessions],
    errorBank,
    topics: data.topics.map((item) => item.id !== draft.topicId ? item : {
      ...item,
      status: interrupted ? item.status : passed ? "Dominado" : "Estudando",
      lastStudyDate: date,
      feynmanExplanation: session.feynmanNotes || item.feynmanExplanation,
      questionsSolved: (item.questionsSolved ?? 0) + answered.reduce((sum, value) => sum + value, 0),
      questionsCorrect: (item.questionsCorrect ?? 0) + correct.reduce((sum, value) => sum + value, 0),
    }),
  };
}
