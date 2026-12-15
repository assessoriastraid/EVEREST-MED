import assert from "node:assert/strict";
import test from "node:test";
import { moodFeedback } from "../src/utils/moodFeedback";

test("feedback mental usa o registro mais recente e o compara com o período", () => {
  assert.equal(moodFeedback([]).tone, "neutral");
  assert.equal(moodFeedback([4, 5, 3, 4, 2]).tone, "care");
  assert.match(moodFeedback([4, 5, 3, 4, 2]).text, /abaixo da média/);
  assert.equal(moodFeedback([2, 3, 3, 4]).tone, "positive");
  assert.equal(moodFeedback([4, 4, 5]).title, "Foco em alta");
  assert.equal(moodFeedback([2, 3, 3]).title, "Em equilíbrio");
});
