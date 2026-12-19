import type { StudyData } from "../hooks/useStudyData";
import type { Assessment, AssessmentArea } from "../components/AssessmentForm";
import type { ErrorEntry, FiveStepSession, StudyTopic } from "../types";
import type { EssayRecord } from "./essays";
import { dateKey } from "./dates";
import { attendance, fromOrdinal, ordinal, weekday } from "./journey";
import { studyContentKey } from "./pac";

const areas = ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"] as const;
const themes = [
  "Desafios da inclusão digital no Brasil",
  "Caminhos para a valorização da ciência brasileira",
  "A importância da saúde mental entre jovens",
  "Desafios da mobilidade urbana sustentável",
  "O acesso à cultura nas regiões brasileiras",
  "A preservação dos recursos hídricos no Brasil",
];
const daysAgo = (today: string, offset: number) => fromOrdinal(ordinal(today) - offset);
const addDays = (day: string, count: number) => fromOrdinal(ordinal(day) + count);
const id = () => crypto.randomUUID();
const essayScores = (index: number) => [120, 120, 160, 160, 160].map((score, competence) =>
  Math.min(200, score + 40 * Math.floor((index + competence % 2) / 4)));

/** Produces an isolated, removable 40-day account fixture using the source journey's goals and plan. */
export function createTestJourneyData(source: StudyData, sourceId: string, today = dateKey()): StudyData {
  const start = daysAgo(today, 39);
  const plan = source.plan ? { ...source.plan, start, end: source.plan.end, minutes: [...source.plan.minutes] } : undefined;
  const topics: StudyTopic[] = source.topics.map((topic) => ({
    ...topic, sublevels: topic.sublevels ? [...topic.sublevels] : undefined,
    status: "Pendente", level: 1, lastStudyDate: undefined, nextReviewDate: undefined,
    questionsSolved: 0, questionsCorrect: 0, feynmanExplanation: undefined,
  }));
  const known = new Set(topics.map((topic) => studyContentKey(topic.subjectName, topic.name)));
  const catalog = source.pillarsData.map((subject) => subject.levels.slice(0, 3).flatMap((level) =>
    level.sublevels.map((name) => ({ subject, level: level.level, name }))));
  const studiedContents: StudyTopic[] = [];
  for (let round = 0; studiedContents.length < 40 && round < 40; round++) {
    for (const subjectEntries of catalog) {
      const entry = subjectEntries[round];
      if (!entry) continue;
      const key = studyContentKey(entry.subject.name, entry.name);
      if (known.has(key)) continue;
      known.add(key);
      const topic: StudyTopic = {
        id: id(), name: entry.name, subjectName: entry.subject.name, area: entry.subject.area,
        incidence: "Alta", status: "Pendente", level: 1, complexity: entry.level,
        questionsSolved: 0, questionsCorrect: 0,
      };
      studiedContents.push(topic);
      topics.push(topic);
      if (studiedContents.length === 40) break;
    }
  }
  const studyDays = Array.from({ length: 40 }, (_, index) => addDays(start, index))
    .filter((day) => !plan || plan.minutes[weekday(ordinal(day))] > 0);
  const attendanceHistory: StudyData["attendanceHistory"] = {};
  const moods: NonNullable<StudyData["moods"]> = {};
  const activities: NonNullable<StudyData["activities"]> = [];
  const questionHistory: StudyData["questionHistory"] = [];
  const fiveStepSessions: FiveStepSession[] = [];
  const errorBank: ErrorEntry[] = [];
  const reviewLog: NonNullable<StudyData["reviewLog"]> = [];
  const assessments: Assessment[] = [];
  const essays: EssayRecord[] = [];
  const sampleTopics = studiedContents.length ? studiedContents : areas.flatMap((area) => topics.filter((topic) => topic.area === area).slice(0, 8));
  const pool = sampleTopics.length ? sampleTopics : topics;
  const missedDay = studyDays[2];

  studyDays.forEach((day, index) => {
    if (day !== missedDay) attendanceHistory[day] = "present";
    moods[day] = [3, 4, 5, 4, 2, 3, 5][index % 7];
    const topic = pool[index % Math.max(1, pool.length)];
    if (!topic) return;
    activities.push({ id: id(), date: day, title: `Estudar ${topic.name}`, topicId: topic.id, kind: "estudo", minutes: Math.min(90, plan?.minutes[weekday(ordinal(day))] ?? 60), done: true });
    const correct = Math.min(20, 11 + Math.floor(index / 7) + index % 3);
    questionHistory.push({ id: id(), date: day, count: 20, correct, omitted: index % 6 === 0 ? 2 : 0, topicId: topic.id, source: "Treino da jornada de teste", minutes: 35 });
    topic.questionsSolved = (topic.questionsSolved ?? 0) + 20;
    topic.questionsCorrect = (topic.questionsCorrect ?? 0) + correct;
    const passed = index % 9 !== 0;
    const session: FiveStepSession = {
      id: id(), topicId: topic.id, topicName: topic.name, date: day,
      step3Correct: passed ? 8 : 6, step4Correct: passed ? 8 : 7, step5Correct: passed ? 17 : 12,
      passedValidation: passed, answered: [10, 10, 10, 10, 20], stageSeconds: [1200, 600, 600, 600, 1200],
      elapsedSeconds: 4200, recordedAt: Date.parse(`${day}T12:00:00Z`),
      reviewIntervals: source.reviewIntervals?.length ? [...source.reviewIntervals] : [7, 14, 30],
    };
    fiveStepSessions.push(session);
    topic.status = passed ? "Dominado" : "Estudando";
    topic.level = passed ? Math.min(11, 2 + Math.floor(index / 5)) : 1;
    topic.lastStudyDate = day;
    if (passed) topic.nextReviewDate = addDays(day, 7);
    if (index % 4 === 0) errorBank.push({
      id: id(), topicId: topic.id, sessionId: session.id, topicName: topic.name,
      subjectName: topic.subjectName, area: topic.area, level: topic.level,
      source: "Pilares · jornada de teste", category: "Erro de Interpretação",
      questionContext: `Questão de ${topic.name}`, causeAnalysis: "Interpretação incompleta do enunciado.",
      correctionAction: "Revisar o conceito e resolver outra questão.", date: day, resolved: index < 12,
      pacQuestion: { number: 3, outcome: "wrong", reason: "Errei a interpretação" },
    });
  });

  for (const session of fiveStepSessions) {
    const interval = session.reviewIntervals?.[0] ?? 7;
    const reviewDate = addDays(session.date, interval);
    if (!session.passedValidation || reviewDate > today || fiveStepSessions.indexOf(session) % 3 === 0) continue;
    reviewLog.push({
      id: id(), topicId: session.topicId, topicName: session.topicName, date: reviewDate,
      due: addDays(reviewDate, 14), count: 1, notes: "Revisão espaçada concluída na jornada de teste.",
      outcome: "retained", checkpoint: `${session.id}-${interval}`, recordedAt: Date.parse(`${reviewDate}T14:00:00Z`),
    });
  }

  const essayDates = studyDays.filter((_, index) => index % 4 === 2).slice(0, 10);
  essayDates.forEach((day, index) => essays.push({
    id: id(), number: index + 1, date: day, theme: themes[index % themes.length],
    scores: index === essayDates.length - 1 ? null : essayScores(index),
    feedback: ["Boa estrutura; revisar a argumentação.", "Repertório pertinente.", "Aprofundar exemplos.", "Coesão adequada.", "Detalhar a intervenção."],
    notes: "Exercício da jornada de teste.", errors: [],
    strengths: "Estrutura clara", improvements: "Aprofundar a argumentação", savedAt: `${day}T17:00:00Z`,
  }));

  const examDates = studyDays.filter((_, index) => index % 7 === 5).slice(0, 5);
  examDates.forEach((day, examIndex) => {
    const assessmentId = id();
    const linkedEssayId = id();
    const examAreas: AssessmentArea[] = areas.map((area, areaIndex) => {
      const correct = Math.min(42, 26 + examIndex * 2 + areaIndex % 3);
      const omitted = (examIndex + areaIndex) % 3;
      const questions = Array.from({ length: 45 }, (_, index) => index < correct
        ? { outcome: "correct" as const, reason: "Dominei o conteúdo" }
        : index < 45 - omitted
          ? { outcome: "wrong" as const, reason: "Errei a interpretação", observation: index % 3 === 0 ? "Revisar o enunciado e as alternativas." : undefined }
          : { outcome: "blank" as const, reason: "Não deu tempo" });
      questions.forEach((question, index) => {
        if (question.outcome === "correct" || index % 3 !== 0) return;
        errorBank.push({
          id: `${assessmentId}:${area}:${index + 1}`, assessmentId, date: day,
          topicName: `Simulado teste ${examIndex + 1}`, subjectName: area, area,
          source: "Simulado · Jornada de teste", category: "A classificar",
          questionContext: `Questão ${index + 1} · ${question.outcome === "wrong" ? "Erro" : "Não respondida"}`,
          causeAnalysis: question.observation ?? "", correctionAction: "", resolved: false,
          pacQuestion: { number: index + 1, outcome: question.outcome, reason: question.reason },
        });
      });
      return { name: area, total: 45, correct, omitted, score: 540 + correct * 5, questions };
    });
    const essay: EssayRecord = {
      id: linkedEssayId, number: essays.length + 1, assessmentId, date: day,
      theme: themes[(examIndex + 2) % themes.length], scores: essayScores(examIndex + 3),
      feedback: ["Correção simulada para visualização.", "Repertório adequado.", "Argumentação em evolução.", "Boa coesão.", "Detalhar a intervenção."],
      notes: "Redação vinculada ao simulado de teste.", errors: [], savedAt: `${day}T18:00:00Z`,
    };
    essays.push(essay);
    assessments.push({
      id: assessmentId, name: `Simulado ENEM teste ${examIndex + 1}`, source: "Jornada de teste", date: day,
      score: 665 + examIndex * 17, unit: source.targetUnit ?? "Pontos ENEM",
      day: "full", type: "Simulado", origin: "Estimativa", areas: examAreas, essayId: linkedEssayId,
      feedback: "Resultados de exemplo para avaliar a evolução da jornada.",
    });
  });

  const testData: StudyData = {
    ...structuredClone(source),
    testSourceId: sourceId, testGeneratedAt: today,
    testEssayModuleInitialized: true,
    plan, planHistory: [], topics, attendanceHistory, moods, activities,
    questionHistory, fiveStepSessions, errorBank, reviewLog, assessments, essays,
    essaySettings: { ...source.essaySettings, nextNumber: essays.length + 1 },
    mockTests: [], methodDraft: undefined, seenSublevels: {},
    rewards: source.rewards.map((reward) => ({ ...reward, isClaimed: false, claimedAt: undefined })),
    weeklySchedule: source.weeklySchedule.map((day) => ({ ...day, tasks: day.tasks.map((task) => ({ ...task, completed: false })) })),
    streakDays: 0,
  };
  testData.streakDays = attendance(testData, today).current;
  return testData;
}
