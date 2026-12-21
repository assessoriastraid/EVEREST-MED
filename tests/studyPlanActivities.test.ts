import assert from "node:assert/strict";
import { test } from "node:test";
import { formatStudyTime } from "../src/utils/studyPlanActivities";

test("duração planejada preserva os minutos excedentes à hora", () => {
  assert.equal(formatStudyTime(70), "1h10min");
  assert.equal(formatStudyTime(140), "2h20min");
  assert.equal(formatStudyTime(60), "1h");
  assert.equal(formatStudyTime(0), "0min");
});
