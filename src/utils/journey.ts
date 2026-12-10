import { masteryEvidence, reviewQueue } from "./retention";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey } from "./dates";
import { currentPacDraft, pacDuration, pacStages, studyContentKey } from "./pac";
import { essayPerformance, normalizeEssayText } from "./essays";
export type Plan = {
  start: string;
  end: string;
  minutes: number[];
  mode: "prova" | "habilidade";
};
export type Draft = {
  step: number;
  name: string;
  objective: string;
  plan: Plan;
};
export const newStudyPlan = (): Plan => ({ mode: "prova", start: dateKey(), end: "", minutes: Array(7).fill(0) });

export function sameStudyPlan(a: Plan, b: Plan) {
  return a.mode === b.mode && a.start === b.start && a.end === b.end &&
    a.minutes.length === b.minutes.length && a.minutes.every((minutes, index) => minutes === b.minutes[index]);
}

export function applyStudyPlan(data: StudyData, plan: Plan, today = dateKey()): StudyData {
  const previous = data.plan;
  if (previous && sameStudyPlan(previous, plan)) return data;
  const history = previous && data.planHistory?.at(-1)?.until !== today
    ? [...(data.planHistory ?? []), { until: today, plan: previous }]
    : data.planHistory;
  return {
    ...data,
    plan,
    planHistory: history,
  };
}
export const weekdays = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
export const stages = [
  "Sobrevivência",
  "Recuperação",
  "Estabilização",
  "Disciplina",
  "Evolução",
  "Adaptação",
  "Resistência",
  "Domínio",
  "Excelência",
  "Elite",
  "Lendário",
];
const dayMs = 86400000;
export const ordinal = (iso: string) => Date.parse(iso + "T00:00:00Z") / dayMs;
export const fromOrdinal = (day: number) =>
  new Date(day * dayMs).toISOString().slice(0, 10);
export const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;
export function capacity(plan: Plan, since = plan.start) {
  const start = Math.max(ordinal(since), ordinal(plan.start));
  const days = Math.max(0, ordinal(plan.end) - start + 1) || 0;
  const week = plan.minutes.reduce((a, b) => a + b, 0);
  const weeks = Math.floor(days / 7);
  let minutes = weeks * week,
    studyDays = weeks * plan.minutes.filter(Boolean).length;
  for (let i = 0; i < days % 7; i++) {
    const n = plan.minutes[weekday(start + i)] || 0;
    minutes += n;
    if (n) studyDays++;
  }
  return { days, studyDays, week, minutes };
}
export function plannedHoursSeries(plan: Plan, since: string) {
  const { days } = capacity(plan, since);
  const start = Math.max(ordinal(since), ordinal(plan.start));
  const count = Math.min(9, days);
  return Array.from({ length: count }, (_, index) => {
    const date = fromOrdinal(start + Math.round(index * (days - 1) / Math.max(1, count - 1)));
    return { date, hours: capacity({ ...plan, end: date }, since).minutes / 60 };
  });
}
export function attendance(data: StudyData, today = dateKey()) {
  const days = Object.keys(data.attendanceHistory)
    .filter(
      (d) =>
        data.attendanceHistory[d] === "present" &&
        Number.isInteger(ordinal(d)) &&
        (!data.plan || d >= data.plan.start) &&
        d <= today,
    )
    .sort();
  let current = 0,
    best = 0,
    previous: number | undefined;
  const requiredBetween = (a: number, b: number) => {
    for (let n = a + 1; n < b; n++) {
      const day = fromOrdinal(n);
      const schedule =
        data.planHistory?.find((entry) => day < entry.until)?.plan ?? data.plan;
      if (
        data.attendanceHistory[day] === "absent" ||
        data.calendarDaysRequired ||
        !schedule ||
        schedule.minutes[weekday(n)] > 0
      )
        return true;
    }
    return false;
  };
  for (const day of days) {
    const n = ordinal(day);
    current =
      previous === undefined || requiredBetween(previous, n) ? 1 : current + 1;
    best = Math.max(best, current);
    previous = n;
  }
  if (data.attendanceHistory[today] === "absent" || previous !== undefined && requiredBetween(previous, ordinal(today)))
    current = 0;
  const level = Math.min(11, Math.max(1, Math.ceil(current / 3)));
  return {
    current,
    best,
    total: days.length,
    level,
    stage: stages[level - 1],
    next: level === 11 ? null : level * 3 + 1 - current,
  };
}

export function frequencyDayStatus(data: StudyData, day: string, today = dateKey()) {
  if (data.plan && day < data.plan.start) return "outside";
  if (day > today) return "future";
  if (data.attendanceHistory[day] === "present") return "present";
  if (data.attendanceHistory[day] === "absent") return "missed";
  if (day === today) return "pending";
  const required = data.calendarDaysRequired || !!data.plan?.minutes[weekday(ordinal(day))];
  return required ? "missed" : "rest";
}

export function weeklyValidationCounts(data: StudyData, today = dateKey()) {
  const firstPass = new Map<string, string>();
  for (const session of data.fiveStepSessions) {
    if (session.interrupted || !session.passedValidation || !session.date) continue;
    const previous = firstPass.get(session.topicId);
    if (!previous || session.date < previous) firstPass.set(session.topicId, session.date);
  }
  const counts = [0, 0, 0, 0];
  for (const date of firstPass.values()) {
    const age = ordinal(today) - ordinal(date);
    if (Number.isInteger(age) && age >= 0 && age < 28) counts[3 - Math.floor(age / 7)]++;
  }
  return counts;
}
export function curriculum(data: StudyData) {
  const key = studyContentKey;
  const items = new Map<
    string,
    { id?: string; subjectName: string; level: number; weight: number }
  >();
  for (const subject of data.pillarsData)
    for (const pillar of subject.levels)
      for (const name of pillar.sublevels)
        items.set(key(subject.name, name), { subjectName: subject.name, level: pillar.level, weight: 1 });
  for (const t of data.topics)
    items.set(key(t.subjectName, t.name), {
      id: t.id,
      subjectName: t.subjectName,
      level: t.complexity ?? t.level,
      weight: t.weight && t.weight > 0 ? t.weight : 1,
    });
  return [...items.values()];
}
export function indicators(data: StudyData, today = dateKey()) {
  const items = curriculum(data);
  const evidence = masteryEvidence(data);
  const pending = items.filter((t) => !t.id || !evidence.get(t.id));
  const total = items.length,
    mastered = total - pending.length;
  const weight = items.reduce((n, t) => n + t.weight, 0),
    remainingWeight = pending.reduce((n, t) => n + t.weight, 0);
  const time = data.plan ? capacity(data.plan, today) : null;
  const cycle = pacDuration / 3600;
  const attempts = new Map<string, { count: number; approved: boolean }>();
  for (const s of data.fiveStepSessions) {
    if (s.interrupted) continue;
    const row = attempts.get(s.topicId) ?? { count: 0, approved: false };
    row.count++;
    row.approved ||= s.passedValidation;
    attempts.set(s.topicId, row);
  }
  const observed = [...attempts.values()].filter((row) => row.approved);
  const cycles =
    observed.length >= 3
      ? observed.reduce((n, r) => n + r.count, 0) / observed.length
      : (data.expectedCycles ?? 1);
  const pendingReviews = reviewQueue(data).filter(
    (r) => !data.plan?.end || r.due <= data.plan.end,
  ).length;
  const reviewHours = (pendingReviews * (data.reviewMinutes ?? 15)) / 60;
  const assessmentHours = (data.activities ?? [])
    .filter((a) => !a.done && a.date >= today && (a.kind === "avaliação" || a.kind === "redação" && data.essayModuleEnabled))
    .reduce((sum, a) => sum + (a.minutes ?? 0) / 60, 0);
  const estimate = total
    ? pending.reduce(
        (sum, item) =>
          sum +
          cycle *
            (1 + (Math.min(10, Math.max(1, item.level)) - 1) / 9) *
            cycles,
        0,
      ) +
      reviewHours +
      assessmentHours
    : null;
  const realized = weeklyValidationCounts(data, today)[3];
  const weeks = time && time.week > 0 ? time.minutes / time.week : 0;
  const assessment = data.assessments
    ?.filter((a) => a.unit === data.targetUnit && a.date <= today && a.score > 0)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const essay = essayPerformance(data, today);
  const essayUnit = /\bredacao\b/.test(normalizeEssayText(data.targetUnit ?? ""));
  const essayIdv = essayUnit && data.targetScore && data.targetScore > 0 && essay.latest != null
    ? 100 * essay.latest / data.targetScore : essay.idv;
  const assessmentIdv = assessment && data.targetScore && data.targetScore > 0 ? 100 * assessment.score / data.targetScore : null;
  const useEssayIdv = (essayUnit || assessmentIdv == null) && essayIdv != null;
  return {
    total,
    mastered,
    pending: pending.length,
    estimate,
    realized,
    observed: observed.length >= 3,
    balance: time && estimate !== null ? time.minutes / 60 - estimate : null,
    time,
    ipc: weight ? (200 * (weight - remainingWeight)) / weight : null,
    ivt: estimate && time ? (100 * time.minutes) / 60 / estimate : null,
    rda: weeks && total ? pending.length / weeks : null,
    weighted: weeks && total ? remainingWeight / weeks : null,
    idv: useEssayIdv ? essayIdv : assessmentIdv,
    idvSource: useEssayIdv ? "Redações" : assessmentIdv != null ? "Avaliações" : null,
    essay,
  };
}

export function questionEntries(data: StudyData) {
  const cycles = data.fiveStepSessions
    .filter((s) => !s.pac && Array.isArray(s.answered))
    .map((s) => {
      const answered = s.answered!.reduce((sum, n) => sum + n, 0);
      const attemptedSteps = s.stageSeconds?.length ?? 5;
      const planned =
        (attemptedSteps >= 3 ? 10 : 0) +
        (attemptedSteps >= 4 ? 10 : 0) +
        (attemptedSteps >= 5 ? 20 : 0);
      return {
        id: s.id,
        date: s.date,
        topicId: s.topicId,
        count: answered,
        correct: s.step3Correct + s.step4Correct + s.step5Correct,
        omitted: Math.max(0, planned - answered),
        method: true,
        notes: "Ciclo de estudo · " + s.topicName,
      };
    })
    .filter((s) => s.count + s.omitted > 0);
  const draft = currentPacDraft(data);
  const pacAttempts = data.fiveStepSessions.flatMap((session) => session.pac ? [{
    id: session.id, topicId: session.topicId, topicName: session.topicName, date: session.date, stages: session.pac.stages,
  }] : []);
  // Confirmed stages are visible immediately, using the same IDs once archived.
  if (draft && data.methodDraft?.version === 1) {
    pacAttempts.push({
      id: draft.id,
      topicId: draft.topicId,
      topicName: data.topics.find((topic) => topic.id === draft.topicId)?.name ?? "Conteúdo arquivado",
      date: dateKey(),
      stages: draft.records,
    });
  }
  const pacQuestions = pacAttempts.flatMap((attempt) => attempt.stages.flatMap((record, step) => {
    if (!record.questions || !pacStages[step]?.goal) return [];
    return [{
      id: `${attempt.id}:etapa:${step + 1}`,
      date: record.date ?? attempt.date,
      topicId: attempt.topicId,
      count: record.questions.answered,
      correct: record.questions.correct,
      omitted: pacStages[step].goal - record.questions.answered,
      minutes: record.elapsed / 60,
      source: `PAC · ${pacStages[step].name}`,
      method: true,
      notes: record.notes || attempt.topicName,
    }];
  }));
  const assessments = (data.assessments ?? []).flatMap((a) =>
    (a.areas ?? []).map((area, i) => ({
      id: a.id + "." + i,
      date: a.date,
      count: area.total - area.omitted,
      correct: area.correct,
      omitted: area.omitted,
      method: true,
      notes: a.name + " · " + area.name,
    })),
  );
  const derived = new Set([...cycles, ...pacQuestions, ...assessments].map((r) => r.id));
  return [
    ...data.questionHistory.filter((r) => !derived.has(r.id)),
    ...cycles,
    ...pacQuestions,
    ...assessments,
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export function questionSeries(data: StudyData, today: string, days: number) {
  const last = ordinal(today);
  const first = last - days + 1;
  const width = days > 30 ? 7 : days > 14 ? 5 : 1;
  const buckets = Array.from({ length: Math.ceil(days / width) }, (_, index) => {
    const start = first + index * width;
    return {
      date: fromOrdinal(start),
      end: fromOrdinal(Math.min(start + width - 1, last)),
      count: 0,
      correct: 0,
      omitted: 0,
    };
  });
  for (const entry of questionEntries(data)) {
    const day = ordinal(entry.date);
    if (!Number.isFinite(day) || day < first || day > last) continue;
    const bucket = buckets[Math.floor((day - first) / width)];
    bucket.count += entry.count;
    bucket.correct += entry.correct;
    bucket.omitted += entry.omitted ?? 0;
  }
  return buckets.map((bucket) => ({
    ...bucket,
    accuracy: bucket.count ? (100 * bucket.correct) / bucket.count : null,
  }));
}
