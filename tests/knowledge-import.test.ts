import assert from "node:assert/strict";
import { test } from "node:test";
import { parseKnowledgeImport } from "../src/utils/knowledgeImport";

test("importação em lote organiza áreas, matérias, níveis e subpilares", () => {
  const result = parseKnowledgeImport("Área | Matéria | Nível | Pilar | Subpilar\nMúsica | Violino | 1 | Postura | Segurar o arco\nMúsica | Violino | 1 | Postura | Afinar as cordas\nMúsica | Violino | 2 | Primeiro som | Tocar cordas soltas\nTeoria | Solfejo | 1 | Notação | Ler notas");
  assert.deepEqual(result.areas, ["Música", "Teoria"]);
  assert.deepEqual(result.subjects[0].levels[0], { level: 1, title: "Postura", sublevels: ["Segurar o arco", "Afinar as cordas"] });
  assert.equal(result.subjects.length, 2);
});

test("importação rejeita níveis inválidos sem preencher parte da estrutura", () => {
  assert.throws(() => parseKnowledgeImport("Música | Violino | 11 | Postura | Segurar o arco"), /nível deve ser de 1 a 10/);
});

test("importação aceita CSV de planilha com vírgula no nome do subpilar", () => {
  const result = parseKnowledgeImport('Área,Matéria,Nível,Pilar,Subpilar\nMúsica,Violino,1,Postura,"Arco, mão e ombro"');
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ["Arco, mão e ombro"]);
});
