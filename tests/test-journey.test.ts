import { strict as assert } from "node:assert";
import { test } from "node:test";
import { normalizeStudyData } from "../src/hooks/useStudyData";
import { restoreMedicine } from "../src/utils/restoreMedicine";
import { createTestJourneyData } from "../src/utils/testJourney";
import { attendance, frequencyDayStatus, fromOrdinal, indicators, ordinal, weekday } from "../src/utils/journey";
import { essayTotal } from "../src/utils/essays";
import { reviewQueue } from "../src/utils/retention";

const source = restoreMedicine("MEDICINA", normalizeStudyData({
  topics: [], plan: { start: "2026-12-01", end: "2027-10-31", mode: "prova", minutes: Array(7).fill(300) },
  examGoals: { mockWeekly: 1, areaCorrect: { Matemática: 42 } },
  essaySettings: { weekly: 2, target: 920 }, targetScore: 920, targetUnit: "Pontos ENEM",
  essayModuleEnabled: true,
}));

test("jornada de teste preserva parâmetros, isola registros e representa 40 dias", () => {
  const before = JSON.stringify(source);
  const data = createTestJourneyData(source, "original", "2027-01-15");
  assert.equal(JSON.stringify(source), before);
  assert.equal(data.testSourceId, "original");
  assert.equal(data.plan?.minutes.join(), source.plan?.minutes.join());
  assert.equal(data.examGoals?.mockWeekly, source.examGoals?.mockWeekly);
  assert.equal(data.essaySettings?.target, source.essaySettings?.target);
  assert.equal(data.targetScore, source.targetScore);
  assert.equal(data.plan!.end, source.plan!.end);
  assert.equal(ordinal("2027-01-15") - ordinal(data.plan!.start), 39);
  assert.ok(data.topics.length > source.topics.length);
  assert.ok(source.topics.every((topic) => data.topics.some((entry) => entry.id === topic.id)));
  assert.equal(data.questionHistory.length, 40);
  assert.equal(Object.keys(data.attendanceHistory).length, 39);
  assert.equal(attendance(data, "2027-01-15").level, 11);
  assert.equal(data.fiveStepSessions.length, 40);
  assert.ok(data.reviewLog!.length > 0);
  assert.ok(reviewQueue(data).length > 0);
  assert.ok(data.activities!.every((entry) => entry.done && entry.date <= "2027-01-15"));
  assert.ok(data.fiveStepSessions.every((entry) => entry.date <= "2027-01-15"));
  assert.ok(data.essays!.every((entry) => entry.date <= "2027-01-15"));
  assert.ok(data.assessments!.every((entry) => entry.date <= "2027-01-15"));
  assert.ok(indicators(data, "2027-01-15").idv! > 0);
  assert.ok(indicators(data, "2027-01-15").ipc! > 5);
  data.examGoals!.areaCorrect!.Matemática = 20;
  data.pillarsData[0].levels[0].sublevels[0] = "Alterado no teste";
  assert.equal(source.examGoals!.areaCorrect!.Matemática, 42);
  assert.notEqual(source.pillarsData[0].levels[0].sublevels[0], "Alterado no teste");
});

test("simulados e redações vinculam uma única vez; erros apontam para registros existentes", () => {
  const data = createTestJourneyData(source, "original", "2027-01-15");
  const sessionIds = new Set(data.fiveStepSessions.map((entry) => entry.id));
  const assessmentIds = new Set(data.assessments!.map((entry) => entry.id));
  const essayIds = new Set(data.essays!.map((entry) => entry.id));
  assert.equal(data.assessments!.length, 5);
  assert.equal(essayIds.size, data.essays!.length);
  assert.ok(data.essays!.some((entry) => entry.scores === null));
  for (const assessment of data.assessments!) {
    assert.ok(essayIds.has(assessment.essayId!));
    assert.equal(data.essays!.filter((entry) => entry.assessmentId === assessment.id).length, 1);
    assert.ok(essayTotal(data.essays!.find((entry) => entry.id === assessment.essayId)!)! > 0);
    assert.equal(assessment.areas?.length, 4);
    for (const area of assessment.areas!) {
      assert.equal(area.questions?.length, 45);
      assert.equal(area.questions?.filter((entry) => entry.outcome === "correct").length, area.correct);
      assert.equal(area.questions?.filter((entry) => entry.outcome === "blank").length, area.omitted);
    }
  }
  assert.ok(data.errorBank.some((entry) => entry.assessmentId));
  assert.ok(data.errorBank.some((entry) => entry.sessionId));
  assert.ok(data.errorBank.every((entry) => !entry.sessionId || sessionIds.has(entry.sessionId)));
  assert.ok(data.errorBank.every((entry) => !entry.assessmentId || assessmentIds.has(entry.assessmentId)));
});

test("disponibilidade de segunda a sexta limita os registros diários", () => {
  const weekdayPlan = { ...source, plan: { ...source.plan!, minutes: [0, 300, 300, 300, 300, 300, 0] } };
  const data = createTestJourneyData(weekdayPlan, "original", "2027-01-15");
  assert.ok(data.activities!.length > 0);
  assert.ok(data.activities!.every((entry) => data.plan!.minutes[weekday(ordinal(entry.date))] > 0));
  assert.ok(data.questionHistory.length < 40);
  assert.ok(data.assessments!.length > 0);
});

test("o percurso de teste mostra os 40 dias já vividos", () => {
  const today = "2027-01-15";
  const data = createTestJourneyData(source, "original", today);
  const statuses = Array.from({ length: 40 }, (_, index) =>
    frequencyDayStatus(data, fromOrdinal(ordinal(data.plan!.start) + index), today));
  assert.equal(statuses.length, 40);
  assert.equal(statuses.filter((status) => status === "present").length, 39);
  assert.equal(statuses.filter((status) => status === "missed").length, 1);
});
