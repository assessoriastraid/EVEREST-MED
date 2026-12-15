import assert from "node:assert/strict";
import { test } from "node:test";
import type { StudyData } from "../src/hooks/useStudyData";
import type { StudyTopic } from "../src/types";
import {
  applyPacAction, currentPacDraft, pacClock, pacContent, pacDuration, pacStages, pacValidation, pillarContentKey,
  type PacAction, type PacStageInput,
} from "../src/utils/pac";
import { dateKey } from "../src/utils/dates";
import { fromOrdinal, indicators, ordinal, questionEntries } from "../src/utils/journey";
import { achievementProgress, claimAchievement, deleteAchievement, listAchievements, updateAchievement } from "../src/utils/achievements";
import { claimReward, deleteReward, listRewards, updateReward } from "../src/utils/rewards";
import { blankPacQuestions, pacQuestionKey, pacQuestionTotals, pacReasonCounts, pacReasons } from "../src/utils/pacQuestions";
import { pacReport } from "../src/components/PacResultCharts";
import { filterPacHistory, pacHistoryEntries } from "../src/utils/pacHistory";
import { masteryEvidence, reviewQueue } from "../src/utils/retention";

const topic: StudyTopic = {
  id: "topic-1", subjectName: "Biologia", name: "Células",
  level: 1, area: "Ciências da Natureza", status: "Pendente", incidence: "Alta",
};
const subject: StudyData["pillarsData"][number] = {
  id: "bio", name: "Biologia", area: topic.area, iconName: "Dna",
  levels: [{ level: 1, title: "Fundamentos", desc: "", sublevels: [topic.name] }],
};
const base: StudyData = {
  topics: [], pillarsData: [subject], seenSublevels: {}, attendanceHistory: {},
  questionHistory: [], errorBank: [], fiveStepSessions: [], mockTests: [], rewards: [],
  stepDurations: {}, weeklySchedule: [], streakDays: 0,
};
const started = new Date(2026, 10, 30, 10).getTime();
const inputs: PacStageInput[] = [
  { notes: "" },
  { notes: "Explicação de Feynman" },
  { notes: "Dificuldade com organelas", questions: { answered: 9, correct: 7 }, sendErrors: true },
  { notes: "Exercícios sobre organelas", questions: { answered: 10, correct: 9 }, sendErrors: true },
  { notes: "", questions: { answered: 20, correct: 16 }, validationRules: true },
];

function train(actionId = "a", start = started, initial = base) {
  let state = initial;
  const actions: PacAction[] = [];
  let time = start;
  const dispatch = (action: PacAction) => {
    actions.push(action);
    state = applyPacAction(state, action);
  };
  for (let step = 0; step < 4; step++) {
    assert.equal(pacClock(currentPacDraft(state), time).phase, "ready");
    dispatch({ type: "play", id: actionId, step, at: time, topic });
    time += pacStages[step].seconds * 1000 + 60_000;
    assert.equal(pacClock(currentPacDraft(state), time).remaining, 0);
    dispatch({ type: "confirm", id: actionId, step, at: time, input: inputs[step], reviewIntervals: [7, 30] });
    time += 120_000;
  }
  return { state, time, actions };
}

test("histórico combina período, matéria, pilar e resultado para tentativas atuais e antigas", () => {
  const legacy = {
    id: "legacy", topicId: topic.id, topicName: topic.name, date: "30/11/2026",
    step3Correct: 0, step4Correct: 0, step5Correct: 0, passedValidation: false,
  };
  const newer = { ...legacy, id: "newer", date: "2026-12-01", recordedAt: 20,
    pac: { attempt: 1, stages: [], subjectName: "Física", pillar: 1 }, interrupted: "Pausa" };
  const approved = { ...legacy, id: "approved", date: "2026-12-01", recordedAt: 10,
    pac: { attempt: 2, stages: [], subjectName: subject.name, pillar: 1 }, passedValidation: true };
  const archived = { ...legacy, id: "archived", topicId: "missing", date: "" };
  const entries = pacHistoryEntries({ ...base, topics: [topic], fiveStepSessions: [legacy, approved, newer, archived] });
  assert.deepEqual(entries.map(({ session }) => session.id), ["newer", "approved", "legacy", "archived"]);
  assert.equal(entries[0].pillarTitle, "Pilar 1");
  assert.equal(entries[2].pillarTitle, "Fundamentos");
  assert.notEqual(entries[0].pillarKey, entries[2].pillarKey);
  const filters = { from: "2026-11-30", to: "2026-12-01", subject: subject.name, pillar: entries[2].pillarKey, outcome: "" as const };
  assert.deepEqual(filterPacHistory(entries, filters).map(({ session }) => session.id), ["approved", "legacy"]);
  assert.deepEqual(filterPacHistory(entries, { ...filters, outcome: "failed" }).map(({ session }) => session.id), ["legacy"]);
  assert.deepEqual(filterPacHistory(entries, { ...filters, query: "FUNDAMENTOS" }).map(({ session }) => session.id), ["approved", "legacy"]);
  assert.deepEqual(filterPacHistory(entries, { ...filters, query: "sem correspondência" }), []);
  assert.deepEqual(filterPacHistory(entries, { ...filters, from: "2026-12-02" }), []);
  assert.equal(filterPacHistory(entries, { ...filters, from: "", subject: "", pillar: "" }).length, 3);
});

test("PAC inicia apenas com PLAY e congela cada etapa sem contar preparação ou registros", () => {
  assert.equal(pacDuration, 4200);
  assert.deepEqual(pacStages.map((stage) => stage.goal), [0, 0, 10, 10, 20]);
  assert.equal(pacContent(base)[0].pillar, "Fundamentos");
  assert.equal(pacClock(undefined, started + 60_000).remaining, 1200);
  const { state, time } = train();
  const ready = currentPacDraft(state)!;
  assert.equal(ready.records.length, 4);
  assert.deepEqual(ready.records.map((record) => record.elapsed), [1200, 600, 600, 600]);
  assert.equal(pacClock(ready, time + 3600_000).remaining, 1200);
  const premature: PacAction = { type: "confirm", id: "a", step: 4, at: time, input: inputs[4], reviewIntervals: [7] };
  assert.equal(applyPacAction(state, premature), state);
  const startedStage = applyPacAction(state, { type: "play", id: "a", step: 4, at: time });
  const reloaded = JSON.parse(JSON.stringify(startedStage)) as StudyData;
  assert.deepEqual(pacClock(currentPacDraft(reloaded), time + 80_000),
    { phase: "running", remaining: 1120, elapsed: 80, finishedOnTime: false });
  assert.equal(pacClock(currentPacDraft(reloaded), time + 1400_000).phase, "recording");
});

test("pausa preserva o tempo após recarregar e retomar não conta o intervalo", () => {
  const running = applyPacAction(base, { type: "play", id: "paused", step: 0, at: started, topic });
  const paused = applyPacAction(running, { type: "pause", id: "paused", step: 0, at: started + 12_000 });
  assert.equal(pacClock(currentPacDraft(paused), started + 600_000).phase, "paused");
  assert.equal(pacClock(currentPacDraft(paused), started + 600_000).remaining, 1188);
  assert.equal(applyPacAction(paused, { type: "finish", id: "paused", step: 0, at: started + 600_000 }), paused);
  const reloaded = JSON.parse(JSON.stringify(paused)) as StudyData;
  const resumed = applyPacAction(reloaded, { type: "resume", id: "paused", step: 0, at: started + 600_000 });
  assert.equal(pacClock(currentPacDraft(resumed), started + 608_000).elapsed, 20);
  assert.equal(pacClock(currentPacDraft(resumed), started + 608_000).remaining, 1180);
  assert.equal(applyPacAction(resumed, { type: "resume", id: "paused", step: 0, at: started + 609_000 }), resumed);
  const finished = applyPacAction(resumed, { type: "finish", id: "paused", step: 0, at: started + 620_000 });
  assert.equal(pacClock(currentPacDraft(finished), started + 999_000).elapsed, 32);
  assert.equal(pacClock(currentPacDraft(finished), started + 999_000).phase, "recording");
});

test("aprovação respeita o fim registrado e integra registros sem duplicação", () => {
  const { state, time, actions } = train();
  assert.equal(state.seenSublevels[pillarContentKey(subject, 1, topic.name)], true);
  assert.deepEqual(questionEntries(state).map(({ id, count, omitted }) => ({ id, count, omitted })), [
    { id: "a:etapa:3", count: 9, omitted: 1 },
    { id: "a:etapa:4", count: 10, omitted: 0 },
  ]);
  const completion: PacAction[] = [
    { type: "play", id: "a", step: 4, at: time },
    { type: "finish", id: "a", step: 4, at: time + 1200_000 },
    { type: "confirm", id: "a", step: 4, at: time + 1300_000, input: inputs[4], reviewIntervals: [7, 30] },
  ];
  const finished = completion.reduce(applyPacAction, state);
  const duplicated = [...actions, ...completion].reduce(applyPacAction, finished);
  assert.equal(duplicated, finished);
  assert.equal(finished.methodDraft, undefined);
  assert.equal(finished.fiveStepSessions.length, 1);
  const session = finished.fiveStepSessions[0];
  assert.equal(session.passedValidation, true);
  assert.equal(session.elapsedSeconds, 4200);
  assert.equal(session.pac?.attempt, 1);
  assert.equal(session.feynmanNotes, inputs[1].notes);
  assert.equal(finished.topics[0].status, "Dominado");
  assert.equal(finished.topics[0].questionsSolved, 39);
  assert.equal(masteryEvidence(finished).get(topic.id), true);
  assert.equal(finished.errorBank.length, 2);
  assert.equal(finished.errorBank[0].sessionId, "a");
  assert.equal(finished.errorBank[1].causeAnalysis, inputs[2].notes);
  assert.deepEqual(questionEntries(finished).map((row) => row.count), [9, 10, 20]);
  assert.equal(reviewQueue(finished).length, 2);
  const stats = indicators(finished, dateKey(new Date(time)));
  assert.equal(stats.mastered, 1);
  assert.equal(stats.ipc, 200);
});

test("prazo vencido e critérios insuficientes mantêm a reprovação e uma nova tentativa começa em Aquisição", () => {
  const { state, time } = train();
  const running = applyPacAction(state, { type: "play", id: "a", step: 4, at: time });
  const late = applyPacAction(running, { type: "finish", id: "a", step: 4, at: time + 1200_001 });
  assert.equal(late, running);
  const missed = applyPacAction(late, {
    type: "confirm", id: "a", step: 4, at: time + 1210_000, input: inputs[4], reviewIntervals: [7],
  });
  const session = missed.fiveStepSessions[0];
  assert.equal(session.passedValidation, false);
  assert.deepEqual(pacValidation(session.pac?.stages[4]).filter((item) => !item.passed).map((item) => item.label),
    ["Conclusão dentro de 20 minutos"]);
  assert.equal(reviewQueue(missed).length, 0);
  assert.equal(pacClock(currentPacDraft(missed), time).phase, "ready");
  assert.equal(pacClock(currentPacDraft(missed), time).remaining, 1200);
  const retry = applyPacAction(missed, { type: "play", id: "b", step: 0, at: time + 1220_000, topic });
  assert.equal(retry.fiveStepSessions[0], session);
  assert.equal(currentPacDraft(retry)?.attempt, 2);
  assert.equal(currentPacDraft(retry)?.records.length, 0);
  const insufficient = pacValidation({ ...inputs[4], questions: { answered: 15, correct: 11 }, elapsed: 600, finishedOnTime: true });
  assert.equal(insufficient.filter((item) => !item.passed).length, 3);
});

test("interrupção arquiva tempo real e um rascunho antigo volta parado", () => {
  const old: StudyData = {
    ...base, topics: [topic],
    methodDraft: { id: "old", topicId: topic.id, step: 1, times: [1370], notes: "", answered: [0, 0, 0], correct: [0, 0, 0] },
  };
  const ready = currentPacDraft(old);
  assert.equal(pacClock(ready, started).remaining, 600);
  assert.equal(ready?.records[0].elapsed, 1200);
  const running = applyPacAction(old, { type: "play", id: "old", step: 1, at: started });
  const stopped = applyPacAction(running, { type: "interrupt", id: "old", step: 1, at: started + 32_000, reason: "Intervalo necessário" });
  assert.equal(stopped.fiveStepSessions[0].elapsedSeconds, 1232);
  assert.equal(stopped.fiveStepSessions[0].pac?.stages[1].interrupted, true);
  assert.equal(masteryEvidence(stopped).has(topic.id), false);
});

test("avançar congela o tempo e a próxima etapa aguarda PLAY", () => {
  const ready = applyPacAction(base, { type: "finish", id: "a", step: 0, at: started });
  assert.equal(ready, base);
  const running = applyPacAction(ready, { type: "play", id: "a", step: 0, at: started, topic });
  const stopped = applyPacAction(running, { type: "finish", id: "a", step: 0, at: started + 12_000 });
  assert.equal(pacClock(currentPacDraft(stopped), started + 120_000).elapsed, 12);
  assert.equal(pacClock(currentPacDraft(stopped), started + 120_000).phase, "recording");
  const next = applyPacAction(stopped, {
    type: "confirm", id: "a", step: 0, at: started + 120_000, input: inputs[0], reviewIntervals: [7],
  });
  assert.equal(currentPacDraft(next)?.records[0].elapsed, 12);
  assert.equal(pacClock(currentPacDraft(next), started + 140_000).phase, "ready");
  assert.equal(pacClock(currentPacDraft(next), started + 140_000).remaining, 600);
});

test("excluir tentativa remove questões e revisões derivadas e preserva registros independentes", () => {
  const { state, time } = train();
  const finished = ([
    { type: "play", id: "a", step: 4, at: time },
    { type: "finish", id: "a", step: 4, at: time + 15_000 },
    { type: "confirm", id: "a", step: 4, at: time + 16_000, input: inputs[4], reviewIntervals: [7] },
  ] satisfies PacAction[]).reduce(applyPacAction, state);
  const manual = { id: "manual", date: dateKey(new Date(started)), count: 4, correct: 3 };
  const independentError = {
    id: "manual-error", date: dateKey(new Date(started)), topicName: "Erro independente",
    area: "Geral" as const, category: "A classificar" as const, questionContext: "",
    causeAnalysis: "Registro manual", correctionAction: "Revisar", resolved: false,
  };
  const data = { ...finished, questionHistory: [manual], errorBank: [independentError, ...finished.errorBank] };
  const action = { type: "delete-session", id: "a", at: time + 17_000 } as const;
  const deleted = applyPacAction(data, action);
  assert.equal(applyPacAction(deleted, action), deleted);
  assert.equal(deleted.fiveStepSessions.length, 0);
  assert.deepEqual(questionEntries(deleted), [manual]);
  assert.equal(deleted.topics[0].questionsSolved, 0);
  assert.equal(masteryEvidence(deleted).get(topic.id), undefined);
  assert.equal(achievementProgress(deleted).mastery, 0);
  assert.equal(reviewQueue(deleted).length, 0);
  assert.deepEqual(deleted.errorBank, [independentError]);
});

test("conquistas padrão removidas continuam ocultas e as personalizadas podem ser excluídas", () => {
  const custom = { id: "custom", title: "Mais foco", description: "", metric: "sessions", target: 3 } as const;
  const data = { ...base, achievements: [custom] };
  assert.equal(listAchievements(data).length, 26);
  const hidden = deleteAchievement(data, "first-session");
  assert.equal(listAchievements(hidden).length, 25);
  assert(!listAchievements(hidden).some((item) => item.id === "first-session"));
  assert.equal(listAchievements(deleteAchievement(hidden, custom.id)).length, 24);
  assert.equal(new Set(listAchievements(base).map((item) => item.id)).size, 25);
});

test("25 recompensas ficam bloqueadas até a meta e resgate persiste sem duplicar", () => {
  assert.equal(listRewards(base).length, 25);
  const id = "reward-sessions-3";
  assert.equal(claimReward(base, id), base);
  const ready: StudyData = { ...base, fiveStepSessions: [1, 2, 3].map((n) => ({
    id: String(n), topicId: `topic-${n}`, topicName: "Biologia", date: "2026-12-08",
    step3Correct: 0, step4Correct: 0, step5Correct: 0, passedValidation: false,
  })) };
  const claimed = claimReward(ready, id, "2026-12-08T12:00:00Z");
  assert.equal(listRewards(claimed).length, 25);
  assert.equal(listRewards(claimed).find((item) => item.id === id)?.isClaimed, true);
  assert.equal(listRewards(claimed).find((item) => item.id === id)?.claimedAt, "2026-12-08T12:00:00Z");
  assert.equal(claimReward(claimed, id), claimed);
  assert.equal(listRewards(deleteReward(claimed, id)).length, 24);
});

test("recorde de frequência mantém a recompensa liberada após perder a sequência", () => {
  const today = dateKey();
  const older = fromOrdinal(ordinal(today) - 3);
  const newer = fromOrdinal(ordinal(today) - 2);
  const data = { ...base, attendanceHistory: { [older]: "present", [newer]: "present", [today]: "absent" } };
  assert.equal(achievementProgress(data).streak, 2);
  assert.equal(claimReward(data, "reward-streak-2").rewards.length, 1);
});

test("domínio das conquistas acompanha validações concluídas", () => {
  const data: StudyData = { ...base, topics: [topic], fiveStepSessions: [{
    id: "validated", topicId: topic.id, topicName: topic.name, date: dateKey(),
    step3Correct: 8, step4Correct: 8, step5Correct: 18, passedValidation: true,
  }] };
  assert.equal(achievementProgress(data).mastery, 1);
  assert.equal(achievementProgress({ ...data, fiveStepSessions: [] }).mastery, 0);
});

test("editar, resgatar e mudar a meta de uma conquista padrão preserva o catálogo", () => {
  const session = { id: "one", topicId: "topic-1", topicName: "Biologia", date: dateKey(),
    step3Correct: 0, step4Correct: 0, step5Correct: 0, passedValidation: false };
  const data: StudyData = { ...base, fiveStepSessions: [session] };
  const claimed = claimAchievement(data, "first-session", "2026-12-08T12:00:00Z");
  assert.equal(listAchievements(claimed).find((item) => item.id === "first-session")?.isClaimed, true);
  assert.equal(listAchievements(claimed).length, 25);
  const renamed = updateAchievement(claimed, "first-session", { title: "Meu primeiro passo", description: "Personalizada", metric: "sessions", target: 1 });
  assert.equal(listAchievements(renamed).find((item) => item.id === "first-session")?.title, "Meu primeiro passo");
  assert.equal(listAchievements(renamed).find((item) => item.id === "first-session")?.isClaimed, true);
  const raised = updateAchievement(renamed, "first-session", { title: "Meu primeiro passo", description: "Personalizada", metric: "sessions", target: 4 });
  assert.equal(listAchievements(raised).find((item) => item.id === "first-session")?.isClaimed, false);
  assert.equal(claimAchievement(raised, "first-session"), raised);
  assert.equal(listAchievements(deleteAchievement(raised, "first-session")).length, 24);
});

test("editar uma recompensa resgatada mantém o resgate ao mudar só o texto", () => {
  const session = (id: string) => ({ id, topicId: id, topicName: "Biologia", date: dateKey(),
    step3Correct: 0, step4Correct: 0, step5Correct: 0, passedValidation: false });
  const data: StudyData = { ...base, fiveStepSessions: [session("a"), session("b"), session("c")] };
  const claimed = claimReward(data, "reward-sessions-3", "2026-12-08T12:00:00Z");
  const edited = updateReward(claimed, "reward-sessions-3", { title: "Playlist escolhida", description: "Nova descrição", metric: "sessions", requiredLevel: 3 });
  assert.equal(listRewards(edited).find((item) => item.id === "reward-sessions-3")?.isClaimed, true);
  assert.equal(listRewards(edited).find((item) => item.id === "reward-sessions-3")?.title, "Playlist escolhida");
  const raised = updateReward(edited, "reward-sessions-3", { title: "Playlist escolhida", description: "Nova descrição", metric: "sessions", requiredLevel: 5 });
  assert.equal(listRewards(raised).find((item) => item.id === "reward-sessions-3")?.isClaimed, false);
  assert.equal(listRewards(raised).length, 25);
});

test("Feynman pode concluir sem escrever e deixa a próxima etapa aguardando PLAY", () => {
  const acquisition = applyPacAction(base, { type: "play", id: "a", step: 0, at: started, topic });
  const ready = applyPacAction(acquisition, {
    type: "confirm", id: "a", step: 0, at: started + 1200_000, input: { notes: "" }, reviewIntervals: [7],
  });
  const feynman = applyPacAction(ready, { type: "play", id: "a", step: 1, at: started + 1201_000 });
  const stopped = applyPacAction(feynman, { type: "finish", id: "a", step: 1, at: started + 1250_000 });
  const next = applyPacAction(stopped, {
    type: "confirm", id: "a", step: 1, at: started + 1250_000, input: { notes: "" }, reviewIntervals: [7],
  });
  assert.equal(currentPacDraft(next)?.records.length, 2);
  assert.equal(pacClock(currentPacDraft(next), started + 1250_000).phase, "ready");
});

test("a grade de 20 deriva os totais, preserva omissões e alimenta motivos editáveis do relatório", () => {
  const { state, time } = train();
  const answers = blankPacQuestions(20);
  answers[0] = { outcome: "correct", reason: "Foi chute", saveToBank: true };
  answers[1] = { outcome: "wrong", reason: "Não deu tempo", observation: "Rever o tempo de resolução" };
  answers[2] = { outcome: "blank", reason: "Fiquei entre alternativas" };
  const input = { notes: "", items: answers, questions: { answered: 20, correct: 20 }, validationRules: true };
  const finished = ([
    { type: "play", id: "a", step: 4, at: time },
    { type: "finish", id: "a", step: 4, at: time + 15_000 },
    { type: "confirm", id: "a", step: 4, at: time + 16_000, input, reviewIntervals: [7] },
  ] satisfies PacAction[]).reduce(applyPacAction, state);
  const session = finished.fiveStepSessions[0];
  assert.equal(session.passedValidation, false);
  assert.deepEqual(session.pac?.stages[4].questions, { answered: 2, correct: 1 });
  assert.deepEqual(pacQuestionTotals(answers), { answered: 2, correct: 1, wrong: 1, blank: 18 });
  assert.equal(finished.errorBank.filter((entry) => entry.pacQuestion).length, 20);
  const bankRecord = (number: number) => finished.errorBank.find((entry) => entry.id === pacQuestionKey("a", 4, number));
  assert.deepEqual([1, 2, 3].map((number) => bankRecord(number)?.pacQuestion?.reason), ["Foi chute", "Não deu tempo", "Fiquei entre alternativas"]);
  assert.equal(bankRecord(2)?.causeAnalysis, "Rever o tempo de resolução");
  assert.equal(bankRecord(3)?.causeAnalysis, "");
  const edited = finished.errorBank.map((entry) => entry.id === pacQuestionKey("a", 4, 2) && entry.pacQuestion ? {
    ...entry, causeAnalysis: "Rever a interpretação", pacQuestion: { ...entry.pacQuestion, reason: pacReasons.wrong[1] },
  } : entry);
  const report = pacReport(session, edited);
  assert.equal(report[4].items?.[1].observation, "Rever a interpretação");
  assert.deepEqual(pacReasonCounts(report[4].items ?? [], "wrong"), [{ label: pacReasons.wrong[1], count: 1 }]);
  assert.deepEqual(pacReport(session, [])[4].totals, report[4].totals);
});
