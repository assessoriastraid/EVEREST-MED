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

test("importação inteligente reconhece uma lista de áreas, matérias e pilares", () => {
  const result = parseKnowledgeImport("Área: Música\nMatéria: Violino\n1. Postura\n- Segurar o arco\n- Afinar as cordas\n2. Primeiros sons\nÁrea: Teoria\nMatéria: Solfejo\nNível 1: Notação\n• Ler partituras");
  assert.deepEqual(result.areas, ["Música", "Teoria"]);
  assert.deepEqual(result.subjects[0].levels, [
    { level: 1, title: "Postura", sublevels: ["Segurar o arco", "Afinar as cordas"] },
    { level: 2, title: "Primeiros sons", sublevels: [] },
  ]);
  assert.deepEqual(result.subjects[1].levels[0].sublevels, ["Ler partituras"]);
});

test("importação inteligente não associa subpilar sem matéria e pilar", () => {
  assert.throws(() => parseKnowledgeImport("Área: Música\n- Segurar o arco"), /nessa ordem/);
});

test("importação aceita a lista compacta de pilar e subpilar colada da planilha", () => {
  const result = parseKnowledgeImport("Pilar\tSubpilar\nVocabulário e expressões 05 - Vocabulário funcional\tProblemas e soluções\nVocabulário e expressões 05 - Vocabulário funcional\tSociedade meio ambiente e mídia\nVocabulário e expressões 06 - Precisão intermediária\tColocações adjetivo-substantivo");
  assert.deepEqual(result.areas, ["Vocabulário e expressões"]);
  assert.deepEqual(result.subjects[0].levels, [
    { level: 5, title: "Vocabulário funcional", sublevels: ["Problemas e soluções", "Sociedade meio ambiente e mídia"] },
    { level: 6, title: "Precisão intermediária", sublevels: ["Colocações adjetivo-substantivo"] },
  ]);
});

test("importação compacta informa a linha inválida e não presume um pilar", () => {
  assert.throws(() => parseKnowledgeImport("Vocabulário 05 - Funcional\tProblemas e soluções\nLinha solta\tOutro subpilar"), /Linha 2/);
});

test("importação compacta aceita colagem sem cabeçalho e com espaços entre colunas", () => {
  const result = parseKnowledgeImport("Vocabulário e expressões 05 - Vocabulário funcional  Problemas e soluções\nVocabulário e expressões 05 - Vocabulário funcional  Sociedade e mídia");
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ["Problemas e soluções", "Sociedade e mídia"]);
});

test("CSV compacto com pipe no nome preserva área e nível", () => {
  const result = parseKnowledgeImport("Pilar,Subpilar\nGramática | 01 - Estruturas essenciais,Pronomes pessoais\nGramática | 01 - Estruturas essenciais,Artigos");
  assert.deepEqual(result.areas, ["Gramática"]);
  assert.deepEqual(result.subjects[0].levels, [{ level: 1, title: "Estruturas essenciais", sublevels: ["Pronomes pessoais", "Artigos"] }]);
});

test("TSV de quatro colunas importa a hierarquia direta com dez níveis e deduplica", () => {
  const lines = Array.from({ length: 8 }, (_, a) => Array.from({ length: 10 }, (_, p) =>
    Array.from({ length: 5 }, (_, s) => `Área ${a + 1}\t${p + 1}\tPilar ${p + 1}\tSubpilar ${s + 1}`)).flat()).flat();
  const result = parseKnowledgeImport("\uFEFFArea\tNivel\tPilar\tSubpilar\r\n" + [...lines, lines[0]].join("\r\n"));
  assert.equal(result.areas.length, 8);
  assert.equal(result.subjects.length, 8);
  assert.ok(result.subjects.every(subject => subject.levels.length === 10 && subject.levels.every(level => level.sublevels.length === 5)));
});

test("TSV de três colunas importa área e pilar numerado", () => {
  const result = parseKnowledgeImport("Área\tPilar\tSubpilar\nGramática\t01 - Estruturas essenciais\tPronomes");
  assert.deepEqual(result.subjects[0].levels[0], { level: 1, title: "Estruturas essenciais", sublevels: ["Pronomes"] });
});

test("TXT aceita área diretamente seguida de pilar sem matéria", () => {
  const result = parseKnowledgeImport("Área: Inglês\n  Pilar 01: Básico\n    - Saudações\n  Pilar 10: Avançado");
  assert.equal(result.subjects[0].name, "Inglês");
  assert.deepEqual(result.subjects[0].levels.map(level => level.level), [1, 10]);
});

test("CSV respeita campos multilineares e aspas escapadas", () => {
  const result = parseKnowledgeImport('Área,Nível,Pilar,Subpilar\nInglês,1,Básico,"Uma linha,\noutra com ""aspas"""');
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ['Uma linha,\noutra com "aspas"']);
});

test("valida conflitos e quantidade de colunas antes de retornar", () => {
  assert.throws(() => parseKnowledgeImport("Área;Nível;Pilar;Subpilar\nGramática;01;Um;A\nGramática;01;Outro;B"), /dois títulos diferentes/);
  assert.throws(() => parseKnowledgeImport("Área,Nível,Pilar,Subpilar\nGramática,1,Um,A\nGramática,2,Dois"), /Linha 3/);
});
