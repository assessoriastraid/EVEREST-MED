import assert from "node:assert/strict";
import { test } from "node:test";
import { SUBJECTS_PILLARS_DATA } from "../src/data/subjectPillarsData";
import type { StudyData } from "../src/hooks/useStudyData";
import { pillarContentKey } from "../src/utils/pac";
import { viewedPillarKeys } from "../src/utils/pillarProgress";
import { normalizeStudyData } from "../src/hooks/useStudyData";
import { restoreMedicine } from "../src/utils/restoreMedicine";
import { createTestJourneyData } from "../src/utils/testJourney";

test("progresso de Biologia inclui planos concluídos antigos, sem contar planos pendentes ou repetir conteúdos", () => {
  const subject = SUBJECTS_PILLARS_DATA[0];
  const names = subject.levels[0].sublevels;
  const topics = names.slice(0, 3).map((name, index) => ({
    id: `bio-${index}`, name, subjectName: subject.name,
  })) as StudyData["topics"];
  const activities = [
    { id: "a", date: "2026-12-20", title: names[0], topicId: "bio-0", kind: "estudo", minutes: 70, done: true },
    { id: "b", date: "2026-12-21", title: names[0], topicId: "bio-0", kind: "estudo", minutes: 70, done: true },
    { id: "c", date: "2026-12-22", title: names[1], topicId: "bio-1", kind: "estudo", minutes: 70, done: false },
  ] as StudyData["activities"];
  const manual = pillarContentKey(subject, 1, names[2]);
  const viewed = viewedPillarKeys([subject], { [manual]: true }, activities, topics);
  assert.equal(viewed.size, 2);
  assert.equal(viewed.has(pillarContentKey(subject, 1, names[0])), true);
  assert.equal(viewed.has(pillarContentKey(subject, 1, names[1])), false);
  assert.equal(viewed.has(manual), true);
});

test("jornada de teste mostra progresso nos pilares dos conteúdos já estudados", () => {
  const source = restoreMedicine("MEDICINA", normalizeStudyData({
    topics: [], plan: { start: "2026-12-01", end: "2027-10-31", mode: "prova", minutes: Array(7).fill(300) },
  }));
  const data = createTestJourneyData(source, "original", "2026-12-21");
  const viewed = viewedPillarKeys(data.pillarsData, data.seenSublevels, data.activities, data.topics);
  const biology = data.pillarsData.find((subject) => subject.name === "Biologia")!;
  assert.ok(biology.levels.some((level) => level.sublevels.some((name) => viewed.has(pillarContentKey(biology, level.level, name)))));
});
