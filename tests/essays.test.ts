import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultEssayCategories, driveFolder, emptyEssayFilter, essayCategoryList, essayPerformance, essayProduction, essayRange,
  essayReport, essayStats, essayTotal, filterEssays, numberedEssays, previousEssayRange, type EssayRecord,
} from "../src/utils/essays";
import { indicators } from "../src/utils/journey";
import type { StudyData } from "../src/hooks/useStudyData";

const record = (id: string, date: string, scores: number[] | null): EssayRecord => ({
  id, date, theme: "Educação digital", scores, feedback: ["Norma-padrão", "", "", "", ""], notes: "",
});

test("redações mantêm números contínuos, compatibilidade antiga e status sem nota zero fictícia", () => {
  const rows = numberedEssays([
    record("feb", "2026-02-02", null),
    { id: "old", date: "16/12/2025", title: "Tema antigo", score: 740 } as unknown as EssayRecord,
    record("jan", "2026-01-09", [0, 0, 0, 0, 0]),
  ]);
  assert.deepEqual(rows.map((row) => [row.number, row.date, essayTotal(row)]), [
    [1, "2025-12-16", 740], [2, "2026-01-09", 0], [3, "2026-02-02", null],
  ]);
  const stats = essayStats(rows, defaultEssayCategories);
  assert.equal(stats.corrected.length, 2);
  assert.equal(stats.average, 370);
  assert.equal(stats.latest, 0);
  assert.equal(stats.byCompetence[0].average, 0);
  assert.deepEqual(numberedEssays(rows.slice(1)).map((row) => row.number), [2, 3]);
  assert.equal(essayTotal(numberedEssays([{ ...rows[0], savedAt: "2026-03-01T10:00:00Z", legacyTotal: undefined }])[0]), null);
});

test("erros vinculados alimentam ambas as dimensões com recorrência por redação", () => {
  const rows = numberedEssays([
    {
      ...record("a", "2026-11-01", [120, 160, 120, 160, 160]),
      errors: [
        { id: "e1", categoryId: "depth", competence: 2, part: "d1" },
        { id: "e2", categoryId: "depth", competence: 2, part: "d2" },
      ],
    },
    record("b", "2026-11-02", [200, 200, 200, 200, 200]),
    { ...record("c", "2026-11-03", null), errors: [{ id: "e3", categoryId: "depth", part: "d1" }] },
  ]);
  const categories = essayCategoryList({}, rows);
  const stats = essayStats(rows, categories);
  assert.equal(stats.recurring[0].count, 2);
  assert.equal(stats.recurring[0].percent, 50);
  assert.equal(stats.recurring[0].parts.d1, 1);
  assert.equal(stats.errorCounts[2], 2);
  assert.equal(stats.byCompetence[2].change, 80);
  const filtered = filterEssays(rows, { ...emptyEssayFilter, competence: "2", category: "depth", part: "d1", min: "120", max: "120", query: "educacao" }, {});
  assert.deepEqual(filtered.map((row) => row.id), ["a"]);
  assert.match(essayReport(rows, categories), /Falta de aprofundamento: 2 ocorrências, 50%/);
  assert.match(essayReport([rows[2]], categories, null, [40, null, null, null, null]), /Correção em preenchimento[\s\S]*Pontuação: 40/);
});

test("períodos adjacentes e produção mantêm correções separadas da quantidade escrita", () => {
  const range = essayRange("30", "2026-12-01", "", "");
  assert.deepEqual(range, { from: "2026-11-02", to: "2026-12-01" });
  assert.deepEqual(previousEssayRange(range), { from: "2026-10-03", to: "2026-11-01" });
  assert.deepEqual(previousEssayRange({ from: "2024-03-01", to: "2024-03-31" }, "month"), { from: "2024-02-01", to: "2024-02-29" });
  const rows = numberedEssays([
    record("a", "2026-11-02", [0, 0, 0, 0, 0]),
    record("b", "2026-11-16", null),
  ]);
  const groups = essayProduction(rows, "week", { from: "2026-11-02", to: "2026-11-22" }, { weekly: 2 });
  assert.deepEqual(groups.map(({ count, corrected, pending, target }) => [count, corrected, pending, target]), [
    [1, 1, 0, 2], [0, 0, 0, 2], [1, 0, 1, 2],
  ]);
  assert.equal(essayProduction(rows, "year", {}, { monthly: 4 })[0].count, 2);
});

test("IDV usa somente notas corrigidas e mantém isolada a unidade das avaliações gerais", () => {
  const data = {
    essays: [record("graded", "2026-11-23", [160, 160, 160, 160, 160]), record("pending", "2026-11-24", null)],
    essaySettings: { target: 1000, weekly: 3 },
    essayModuleEnabled: true,
    topics: [], pillarsData: [], fiveStepSessions: [],
  } as unknown as StudyData;
  assert.equal(indicators(data, "2026-11-25").idv, 80);
  assert.equal(essayPerformance(data, "2026-11-25").weeklyLeft, 1);
  assert.equal(indicators({ ...data, essayModuleEnabled: false }, "2026-11-25").idv, null);
  const assessed = {
    ...data, targetUnit: "Acertos", targetScore: 40,
    assessments: [{ id: "mock", name: "Simulado", date: "2026-11-24", source: "", score: 36, unit: "Acertos", essayId: "graded" }],
  };
  assert.equal(indicators(assessed, "2026-11-25").idv, 90);
  assert.equal(essayPerformance({ ...data, essays: data.essays?.slice(1) }, "2026-11-25").idv, null);
});

test("link do Drive aceita uma pasta do Google e rejeita arquivos, credenciais e host de terceiros", () => {
  const folder = "https://drive.google.com/drive/folders/abcDEF_123-456";
  assert.equal(driveFolder(folder), folder);
  assert.equal(driveFolder("https://drive.google.com/file/d/abc/view"), "");
  assert.equal(driveFolder("https://drive.google.com.example.com/drive/folders/abc"), "");
  assert.equal(driveFolder("https://ana@drive.google.com/drive/folders/abc"), "");
});
