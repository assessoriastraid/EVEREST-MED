import assert from "node:assert/strict";
import { test } from "node:test";
import {
  initialWorkspaceHistory,
  workspaceHistory,
} from "../src/utils/workspaceHistory";

test("volta uma tela por toque e mantém o Início como limite", () => {
  const start = initialWorkspaceHistory;
  assert.equal(workspaceHistory(start, { type: "back" }), start);
  const pillars = workspaceHistory(start, { type: "open", tab: "pillars" });
  const contents = workspaceHistory(pillars, { type: "open", tab: "subjects" });
  const back = workspaceHistory(contents, { type: "back" });
  assert.deepEqual(back, pillars);
  assert.deepEqual(workspaceHistory(back, { type: "back" }), start);
});

test("voltar fecha a importação primeiro e mantém a aba Pilares", () => {
  const pillars = workspaceHistory(initialWorkspaceHistory, { type: "open", tab: "pillars" });
  const importing = workspaceHistory(pillars, { type: "open-pillar-panel", panel: "import" });
  assert.equal(importing.at(-1)?.panel, "import");
  assert.equal(workspaceHistory(importing, { type: "open", tab: "pillars" }), importing);
  assert.deepEqual(workspaceHistory(importing, { type: "back" }), pillars);
});

test("fecha primeiro o painel de Pilares aberto mais recentemente", () => {
  const pillars = workspaceHistory(initialWorkspaceHistory, { type: "open", tab: "pillars" });
  const importing = workspaceHistory(pillars, { type: "open-pillar-panel", panel: "import" });
  const chart = workspaceHistory(importing, { type: "open-pillar-panel", panel: "chart" });
  assert.equal(chart.at(-1)?.panel, "chart");
  assert.deepEqual(workspaceHistory(chart, { type: "back" }), importing);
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
  assert.equal(back.at(-1)?.topicId, "first-topic");
  assert.deepEqual(back, first);
});

test("abrir a Ascensão Cognitiva pelo menu limpa o atalho de um subpilar anterior", () => {
  const shortcut = workspaceHistory(initialWorkspaceHistory, { type: "open", tab: "method", topicId: "subpillar" });
  const pillars = workspaceHistory(shortcut, { type: "open", tab: "pillars" });
  const direct = workspaceHistory(pillars, { type: "open", tab: "method", topicId: null });
  assert.equal(direct.at(-1)?.topicId, null);
  assert.deepEqual(workspaceHistory(direct, { type: "back" }), pillars);
});
