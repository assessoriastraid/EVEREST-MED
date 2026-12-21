import assert from "node:assert/strict";
import { test } from "node:test";
import { datesInRange, trackingRange } from "../src/utils/calendarTracking";

test("períodos de presença incluem os dias solicitados e a jornada até a prova", () => {
  const today = "2026-12-21";
  const start = "2026-11-10";
  const end = "2027-10-31";
  assert.deepEqual(trackingRange(1, today, start, end, start, end), { from: today, to: today });
  assert.deepEqual(trackingRange(7, today, start, end, start, end), { from: "2026-12-15", to: today });
  assert.deepEqual(trackingRange(30, today, start, end, start, end), { from: "2026-11-22", to: today });
  assert.deepEqual(trackingRange("journey", today, start, end, today, today), { from: start, to: end });
  const days = datesInRange(start, end);
  assert.equal(days.length, 356);
  assert.equal(days[0], start);
  assert.equal(days.at(-1), end);
});

test("datas personalizadas mantêm um período válido", () => {
  assert.deepEqual(trackingRange("dates", "2026-12-21", "2026-11-10", "2027-10-31", "2026-12-20", "2026-12-02"), {
    from: "2026-12-02",
    to: "2026-12-20",
  });
  assert.deepEqual(datesInRange("2026-12-21", "2026-12-27"), [
    "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27",
  ]);
});
