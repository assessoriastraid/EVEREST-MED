import assert from "node:assert/strict";
import { test } from "node:test";
import {
  initialWorkspaceHistory,
  workspaceHistory,
} from "../src/utils/workspaceHistory";

test("volta de Conteúdos para Pilares e avança para Conteúdos", () => {
  const start = initialWorkspaceHistory;
  assert.equal(workspaceHistory(start, { type: "back" }), start);
  const pillars = workspaceHistory(start, { type: "open", tab: "pillars" });
  const contents = workspaceHistory(pillars, { type: "open", tab: "subjects" });
  const back = workspaceHistory(contents, { type: "back" });
  assert.equal(back.entries[back.index].tab, "pillars");
  assert.deepEqual(workspaceHistory(back, { type: "forward" }), contents);
  assert.equal(workspaceHistory(contents, { type: "forward" }), contents);
});

test("reabrir a aba atual preserva o histórico e uma nova aba troca o destino", () => {
  const pillars = workspaceHistory(initialWorkspaceHistory, { type: "open", tab: "pillars" });
  const contents = workspaceHistory(pillars, { type: "open", tab: "subjects" });
  const back = workspaceHistory(contents, { type: "back" });
  assert.equal(workspaceHistory(back, { type: "open", tab: "pillars" }), back);
  const calendar = workspaceHistory(back, { type: "open", tab: "calendar" });
  assert.equal(calendar.entries[calendar.index].tab, "calendar");
  assert.equal(workspaceHistory(calendar, { type: "forward" }), calendar);
});

test("restaura o conteúdo original ao voltar no Método", () => {
  const first = workspaceHistory(initialWorkspaceHistory, {
    type: "open",
    tab: "method",
    topicId: "first-topic",
  });
  const second = workspaceHistory(first, {
    type: "open",
    tab: "method",
    topicId: "second-topic",
  });
  const back = workspaceHistory(second, { type: "back" });
  assert.equal(back.entries[back.index].topicId, "first-topic");
  assert.deepEqual(workspaceHistory(back, { type: "forward" }), second);
});
