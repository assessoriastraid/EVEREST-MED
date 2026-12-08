import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyStudyPlan,
  attendance,
  capacity,
  frequencyDayStatus,
  fromOrdinal,
  indicators,
  ordinal,
  plannedHoursSeries,
  questionSeries,
  weeklyValidationCounts,
} from "../src/utils/journey";
import { parseCurriculum, template } from "../src/utils/importCurriculum";
import type { StudyData } from "../src/hooks/useStudyData";
const plan = {
  mode: "prova" as const,
  start: "2024-02-26",
  end: "2024-03-03",
  minutes: [0, 60, 60, 60, 60, 60, 0],
};
const data = {
  plan,
  attendanceHistory: {},
  pillarsData: [],
  topics: [],
  fiveStepSessions: [],
  stepDurations: { 1: 1200, 2: 600, 3: 600, 4: 600, 5: 1200 },
} as unknown as StudyData;

test("gráfico de questões agrupa o período sem transformar dias sem resposta em erros", () => {
  const entry = { id: "practice", date: "2024-03-03", count: 5, correct: 4 };
  const record = {
    ...data,
    questionHistory: [entry, { ...entry, id: "future", date: "2024-03-04" }],
    assessments: [{
      id: "assessment", name: "Simulado", date: entry.date, score: 70, unit: "%", source: "Manual",
      areas: [{ name: "Geral", total: 6, correct: 3, omitted: 1 }],
    }],
  };
  const daily = questionSeries(record, "2024-03-03", 14);
  assert.equal(daily.length, 14);
  assert.equal(daily[12].accuracy, null);
  assert.deepEqual(daily[13], { date: entry.date, end: entry.date, count: 10, correct: 7, omitted: 1, accuracy: 70 });
  const weekly = questionSeries(record, "2024-03-03", 90);
  assert.equal(weekly.length, 13);
  assert.equal(weekly[12].end, entry.date);
  assert.equal(weekly[12].count, 10);
});
test("calendário real com ano bissexto e prazo vencido", () => {
  assert.deepEqual(capacity(plan), {
    days: 7,
    studyDays: 5,
    week: 300,
    minutes: 300,
  });
  assert.equal(capacity(plan, "2024-03-04").minutes, 0);
});
test("projeção acumula as horas programadas até o prazo sem incluir dias anteriores", () => {
  const since = "2024-02-28";
  const days = plannedHoursSeries(plan, since);
  assert.deepEqual(days[0], { date: since, hours: 1 });
  assert.deepEqual(days.at(-1), { date: plan.end, hours: 3 });
  const long = { ...plan, end: "2025-03-03" };
  assert.equal(plannedHoursSeries(long, since).length, 9);
  assert.equal(plannedHoursSeries(long, since).at(-1)?.hours, capacity(long, since).minutes / 60);
  assert.deepEqual(plannedHoursSeries(plan, "2024-03-04"), []);
});
test("salvar o plano preserva os registros e mantém o primeiro histórico do dia", () => {
  const today = "2024-02-29";
  const changed = { ...plan, minutes: [0, 90, 90, 90, 90, 90, 0] };
  const saved = applyStudyPlan(data, changed, today);
  assert.equal(saved.attendanceHistory, data.attendanceHistory);
  assert.equal(saved.topics, data.topics);
  assert.equal(saved.fiveStepSessions, data.fiveStepSessions);
  assert.deepEqual(saved.planHistory, [{ until: today, plan }]);
  assert.equal(applyStudyPlan(saved, { ...changed }, today), saved);
  const second = applyStudyPlan(saved, { ...changed, end: "2024-03-10" }, today);
  assert.equal(second.planHistory, saved.planHistory);
  assert.equal(second.plan?.end, "2024-03-10");
});
test("interpreta cabeçalhos Markdown e listas simples abaixo do pilar", () => {
  const result = parseCurriculum(
    "## **Matéria: Astronomia**\r\n### Pilar 1: Observação\r\n- Lua\r\n• Planetas\r\n2. Estrelas",
    [],
  );
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ["Lua", "Planetas", "Estrelas"]);
  assert.equal(parseCurriculum("- Lua\n" + template, []).errors.length, 1);
});
test("todos os níveis, perda de sequência e descanso", () => {
  const d = { ...data, plan: { ...plan, start: "2024-02-01" }, attendanceHistory: {} as Record<string, string> };
  const start = ordinal("2024-02-01");
  for (let i = 0; i < 40; i++) {
    const day = fromOrdinal(start + i);
    d.attendanceHistory[day] = "present";
    assert.equal(
      attendance(d, day).level,
      Math.min(11, Math.ceil((i + 1) / 3)),
    );
  }
  const broken = attendance(d, fromOrdinal(start + 50));
  assert.equal(broken.current, 0);
  assert.equal(broken.best, 40);
  assert.equal(broken.total, 40);
  const rest = {
    ...data,
    attendanceHistory: { "2024-03-01": "present", "2024-03-04": "present" },
  };
  assert.equal(attendance(rest, "2024-03-04").current, 2);
  assert.equal(
    attendance({ ...rest, calendarDaysRequired: true }, "2024-03-04").current,
    1,
  );
});
test("frequência começa na nova data do plano, sem faltas herdadas", () => {
  const shifted = {
    ...data,
    plan: { ...plan, start: "2024-03-03", end: "2024-03-12" },
    attendanceHistory: { "2024-03-01": "absent", "2024-03-02": "present", "2024-03-03": "present" },
  } as StudyData;
  assert.equal(frequencyDayStatus(shifted, "2024-03-01", "2024-03-04"), "outside");
  assert.equal(frequencyDayStatus(shifted, "2024-03-02", "2024-03-04"), "outside");
  assert.equal(frequencyDayStatus(shifted, "2024-03-03", "2024-03-04"), "present");
  assert.equal(frequencyDayStatus(shifted, "2024-03-04", "2024-03-04"), "pending");
  assert.equal(attendance(shifted, "2024-03-03").total, 1);
});
test("RDA conta cada conteúdo na primeira validação, sem duplicar ciclos", () => {
  const sessions = [
    { topicId: "a", date: "2024-03-04", passedValidation: true },
    { topicId: "a", date: "2024-03-05", passedValidation: true },
    { topicId: "b", date: "2024-03-10", passedValidation: true },
    { topicId: "c", date: "2024-03-12", passedValidation: true },
  ];
  const sample = { ...data, fiveStepSessions: sessions } as StudyData;
  assert.deepEqual(weeklyValidationCounts(sample, "2024-03-10"), [0, 0, 0, 2]);
  assert.equal(indicators(sample, "2024-03-10").realized, 2);
});
test("marcação manual e frequência não alteram domínio; revalidação reprovada revoga evidência", () => {
  const t = {
    id: "a",
    level: 1,
    status: "Dominado" as const,
    area: "Geral" as const,
    incidence: "Média" as const,
    name: "Algebra",
    subjectName: "Matemática",
  };
  const d = {
    ...data,
    topics: [t],
    attendanceHistory: { "2024-03-01": "present" },
  } as StudyData;
  assert.equal(indicators(d).ipc, 0);
  const passed = { topicId: "a", passedValidation: true };
  assert.equal(
    indicators({ ...d, fiveStepSessions: [passed] } as StudyData).ipc,
    200,
  );
  assert.equal(
    indicators({
      ...d,
      fiveStepSessions: [{ ...passed, passedValidation: false }, passed],
    } as StudyData).ipc,
    0,
  );
  assert.equal(indicators(data).ivt, null);
  assert.equal(indicators(data).idv, null);
  assert.equal(
    indicators({
      ...d,
      assessments: [{ unit: "segundos", score: 8, date: "2024-03-01" }],
      targetScore: 10,
      targetUnit: "pontos",
    } as StudyData).idv,
    null,
  );
});
test("importação sinaliza ambiguidades e duplicatas", () => {
  const parsed = parseCurriculum(template, []);
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.subjects[0].levels[0].sublevels.length, 2);
  assert(parseCurriculum(template, parsed.subjects).errors.length);
  assert(parseCurriculum("Subpilar 1 — sem pilar", []).errors.length);
  assert.equal(
    parseCurriculum(template + "\nSubpilar 3 — Frações", []).errors.length,
    1,
  );
});
test("uma revisão encerra apenas um compromisso; retenção declarada não concede domínio", async () => {
  const { reviewQueue, masteryEvidence } =
    await import("../src/utils/retention");
  const s = {
    id: "c",
    topicId: "t",
    topicName: "Matemática",
    date: "2026-01-01",
    passedValidation: true,
    reviewIntervals: [7, 30],
    recordedAt: 1,
  };
  const r = {
    id: "r",
    topicId: "t",
    date: "2026-02-01",
    due: "",
    count: 0,
    notes: "",
    outcome: "revalidate" as const,
    recordedAt: 2,
  };
  const d = { ...data, fiveStepSessions: [s], reviewLog: [r] } as StudyData;
  assert.deepEqual(
    reviewQueue(d).map((q) => q.due),
    ["2026-01-31"],
  );
  assert.equal(masteryEvidence(d).get("t"), false);
  const next = { ...s, id: "next", date: r.date, recordedAt: 3 };
  assert.equal(
    masteryEvidence({
      ...d,
      fiveStepSessions: [
        next as (typeof d.fiveStepSessions)[number],
        ...d.fiveStepSessions,
      ],
    }).get("t"),
    true,
  );
  assert.equal(
    masteryEvidence({
      ...d,
      fiveStepSessions: [],
      reviewLog: [{ ...r, outcome: "retained" }],
    }).get("t"),
    undefined,
  );
});
