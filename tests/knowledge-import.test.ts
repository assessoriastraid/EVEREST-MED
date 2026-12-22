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
  assert.deepEqual(result.subjects[0].levels.slice(0, 2), [
    { level: 1, title: "Postura", sublevels: ["Segurar o arco", "Afinar as cordas"] },
    { level: 2, title: "Primeiros sons", sublevels: [] },
  ]);
  assert.equal(result.subjects[0].levels.length, 10);
  assert.deepEqual(result.subjects[1].levels[0].sublevels, ["Ler partituras"]);
});

test("importação inteligente não associa subpilar sem matéria e pilar", () => {
  assert.throws(() => parseKnowledgeImport("Área: Música\n- Segurar o arco"), /nessa ordem/);
});

test("importação aceita a lista compacta de pilar e subpilar colada da planilha", () => {
  const result = parseKnowledgeImport("Pilar\tSubpilar\nVocabulário e expressões 05 - Vocabulário funcional\tProblemas e soluções\nVocabulário e expressões 05 - Vocabulário funcional\tSociedade meio ambiente e mídia\nVocabulário e expressões 06 - Precisão intermediária\tColocações adjetivo-substantivo");
  assert.deepEqual(result.areas, ["Vocabulário e expressões"]);
  assert.deepEqual(result.subjects[0].levels.slice(4, 6), [
    { level: 5, title: "Vocabulário funcional", sublevels: ["Problemas e soluções", "Sociedade meio ambiente e mídia"] },
    { level: 6, title: "Precisão intermediária", sublevels: ["Colocações adjetivo-substantivo"] },
  ]);
  assert.equal(result.subjects[0].levels.length, 10);
});

test("importação compacta informa a linha inválida e não presume um pilar", () => {
  assert.throws(() => parseKnowledgeImport("Vocabulário 05 - Funcional\tProblemas e soluções\nLinha solta\tOutro subpilar"), /Linha 2/);
});

test("importação compacta aceita colagem sem cabeçalho e com espaços entre colunas", () => {
  const result = parseKnowledgeImport("Vocabulário e expressões 05 - Vocabulário funcional  Problemas e soluções\nVocabulário e expressões 05 - Vocabulário funcional  Sociedade e mídia");
  assert.deepEqual(result.subjects[0].levels[4].sublevels, ["Problemas e soluções", "Sociedade e mídia"]);
});

for (const delimiter of [",", ";", "\t", "|"]) {
  test(`detecta ${JSON.stringify(delimiter)} em cinco e duas colunas`, () => {
    const five = parseKnowledgeImport(["Área", "Matéria", "Nível", "Pilar", "Subpilar"].join(delimiter) + "\n" +
      ["Ciências", "Biologia", "01", "Introdução", "Células"].join(delimiter));
    assert.equal(five.subjects[0].levels[0].sublevels[0], "Células");
    const two = parseKnowledgeImport(["Pilar", "Subpilar"].join(delimiter) + "\n" +
      ["Linguagens > Inglês 02 - Vocabulário", "Expressões"].join(delimiter));
    assert.equal(two.subjects[0].area, "Linguagens");
    assert.equal(two.subjects[0].name, "Inglês");
    assert.equal(two.subjects[0].levels[1].sublevels[0], "Expressões");
  });
}

test("ignora BOM, linhas vazias e cabeçalhos repetidos e agrupa nomes com acentos e espaços", () => {
  const result = parseKnowledgeImport("\uFEFFÁrea;Matéria;Nível;Pilar;Subpilar\r\n\r\n Ciências ; Biologia ; 1 ; Introdução ; Células \r\nArea;Materia;Nivel;Pilar;Subpilar\r\n Ciencias ; BIOLOGIA ; 01 ; Introducao ; Celulas \r\n Ciências ; Biologia ; 2 ; Citologia ; Organelas");
  assert.deepEqual(result.areas, ["Ciências"]);
  assert.equal(result.subjects.length, 1);
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ["Células"]);
  assert.equal(result.subjects[0].levels[9].title, "Pilar 10");
});

test("aceita aspas e quebras de linha dentro de um CSV", () => {
  const result = parseKnowledgeImport('Área,Matéria,Nível,Pilar,Subpilar\nLinguagens,Inglês,1,Vocabulário,"Saudações,\nexpressões e frases"');
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ["Saudações,\nexpressões e frases"]);
});

test("importa 8 áreas, 80 pilares e 400 subpilares de uma vez", () => {
  const rows = ["Pilar\tSubpilar"];
  for (let area = 1; area <= 8; area++) {
    for (let level = 10; level >= 1; level--) {
      for (let content = 1; content <= 5; content++)
        rows.push(`Área ${area} > Matéria ${area} ${String(level).padStart(2, "0")} - Pilar ${level}\tConteúdo ${content}`);
    }
  }
  const result = parseKnowledgeImport(rows.join("\n"));
  assert.equal(result.areas.length, 8);
  assert.equal(result.subjects.length, 8);
  assert.equal(result.subjects.reduce((count, subject) => count + subject.levels.length, 0), 80);
  assert.equal(result.subjects.reduce((count, subject) => count + subject.levels.reduce((sum, level) => sum + level.sublevels.length, 0), 0), 400);
  assert.deepEqual(result.subjects[7].levels.map((level) => level.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("permite matérias de mesmo nome em áreas distintas", () => {
  const result = parseKnowledgeImport("Área|Matéria|Nível|Pilar|Subpilar\nCiências|Introdução|1|Fundamentos|A\nHumanas|Introdução|1|Fundamentos|B");
  assert.equal(result.subjects.length, 2);
  assert.equal(result.subjects[1].levels[0].sublevels[0], "B");
});

test("rejeita arquivo inteiro quando uma linha final é inválida ou contraditória", () => {
  const prefix = "Área;Matéria;Nível;Pilar;Subpilar\nCiências;Biologia;1;Fundamentos;Células\n";
  assert.throws(() => parseKnowledgeImport(prefix + "Ciências;Biologia;11;Outro;Inválido"), /Linha 3.*1 a 10/);
  assert.throws(() => parseKnowledgeImport(prefix + "Ciências;Biologia;1;Outro;Inválido"), /Linha 3.*dois títulos/);
  assert.throws(() => parseKnowledgeImport(prefix + "Ciências;Biologia;2;Citologia"), /Linha 3/);
});

test("CSV compacto com pipe no nome preserva área e nível", () => {
  const result = parseKnowledgeImport("Pilar,Subpilar\nGramática | 01 - Estruturas essenciais,Pronomes pessoais\nGramática | 01 - Estruturas essenciais,Artigos");
  assert.deepEqual(result.areas, ["Gramática"]);
  assert.deepEqual(result.subjects[0].levels[0], { level: 1, title: "Estruturas essenciais", sublevels: ["Pronomes pessoais", "Artigos"] });
  assert.equal(result.subjects[0].levels.length, 10);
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
  assert.deepEqual(result.subjects[0].levels.map(level => level.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("CSV respeita campos multilineares e aspas escapadas", () => {
  const result = parseKnowledgeImport('Área,Nível,Pilar,Subpilar\nInglês,1,Básico,"Uma linha,\noutra com ""aspas"""');
  assert.deepEqual(result.subjects[0].levels[0].sublevels, ['Uma linha,\noutra com "aspas"']);
});

test("valida conflitos e quantidade de colunas antes de retornar", () => {
  assert.throws(() => parseKnowledgeImport("Área;Nível;Pilar;Subpilar\nGramática;01;Um;A\nGramática;01;Outro;B"), /dois títulos diferentes/);
  assert.throws(() => parseKnowledgeImport("Área,Nível,Pilar,Subpilar\nGramática,1,Um,A\nGramática,2,Dois"), /Linha 3/);
});
