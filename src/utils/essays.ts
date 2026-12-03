import type { EssayDraft } from "../types";
import type { Plan } from "./journey";
import { dateKey, displayDate, parseStudyDate } from "./dates";

export const essayScores = [0, 40, 80, 120, 160, 200];
export const competencies = [
  { title: "Norma-padrão", description: "Demonstrar domínio da modalidade escrita formal da língua portuguesa." },
  { title: "Tema e repertório", description: "Compreender a proposta de redação e aplicar conhecimentos de diferentes áreas para desenvolver o tema." },
  { title: "Argumentação", description: "Selecionar, relacionar, organizar e interpretar informações, fatos, opiniões e argumentos em defesa de um ponto de vista." },
  { title: "Coesão", description: "Demonstrar conhecimento dos mecanismos linguísticos necessários para a construção da argumentação." },
  { title: "Intervenção", description: "Elaborar proposta de intervenção para o problema abordado, respeitando os direitos humanos." },
] as const;
export const essayParts = {
  intro: "Introdução",
  d1: "Desenvolvimento 1 (D1)",
  d2: "Desenvolvimento 2 (D2)",
  conclusion: "Conclusão",
} as const;
export type EssayPart = keyof typeof essayParts;
export const partKeys = Object.keys(essayParts) as EssayPart[];

export const feedbackFields = {
  notes: "Feedback geral do avaliador",
  strengths: "Principais pontos fortes",
  difficulties: "Principais dificuldades",
  improvements: "Pontos que precisam ser melhorados",
  nextEssay: "Orientações para a próxima redação",
} as const;

export type EssayError = { id: string; categoryId: string; competence?: number; part?: EssayPart };
export type EssayCategory = { id: string; label: string; competences?: number[]; parts?: EssayPart[] };
export type EssayRecord = {
  id: string;
  date: string;
  theme: string;
  number?: number;
  scores: number[] | null;
  legacyTotal?: number;
  feedback: string[];
  notes: string;
  categories?: string[];
  errors?: EssayError[];
  partNotes?: Partial<Record<EssayPart, string>>;
  strengths?: string;
  difficulties?: string;
  improvements?: string;
  nextEssay?: string;
  archived?: boolean;
  savedAt?: string;
  testSample?: true;
  assessmentId?: string;
};
export type NumberedEssay = EssayRecord & { number: number };
export type EssaySettings = {
  count?: number;
  target?: number;
  competenceTargets?: (number | null)[];
  weekly?: number;
  monthly?: number;
  nextNumber?: number;
  categories?: EssayCategory[];
};

export function plannedEssayCount(plan: Plan | undefined, settings: EssaySettings | undefined): number | null {
  if (!plan?.start || !plan.end || plan.end < plan.start) return null;
  const weekly = settings?.weekly;
  const monthly = settings?.monthly;
  if (weekly == null && monthly == null) return null;
  const selectedDays = plan.minutes.filter((minutes) => minutes > 0).length;
  if (!selectedDays) return 0;
  const start = Date.parse(`${plan.start}T00:00:00Z`);
  const end = Date.parse(`${plan.end}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const span = Math.floor((end - start) / 86_400_000) + 1;
  let availableDays = Math.floor(span / 7) * selectedDays;
  for (let index = 0; index < span % 7; index += 1) {
    if (plan.minutes[new Date(start + index * 86_400_000).getUTCDay()] > 0) availableDays += 1;
  }
  const weeks = availableDays / selectedDays;
  return Math.ceil(weeks * (weekly ?? monthly! * 12 / 52));
}

const body: EssayPart[] = ["d1", "d2"];
const category = (id: string, label: string, competences: number[], parts: EssayPart[] = []): EssayCategory =>
  ({ id, label, competences, parts });
export const defaultEssayCategories = [
  category("grammar", "Problemas gramaticais", [0], [...body, "intro", "conclusion"]),
  category("punctuation", "Pontuação inadequada", [0], body),
  category("register", "Registro inadequado", [0]),
  category("context", "Contextualização insuficiente", [1], ["intro"]),
  category("theme", "Desvio do tema", [1, 2], body),
  category("repertoire", "Repertório inadequado", [1], ["intro"]),
  category("absent-repertoire", "Falta de repertório", [1], body),
  category("unproductive-repertoire", "Repertório improdutivo", [1, 2], body),
  category("thesis", "Tese pouco clara", [2], ["intro"]),
  category("outline", "Falta de apresentação dos argumentos", [2], ["intro"]),
  category("superficial", "Argumentação superficial", [2], body),
  category("depth", "Falta de aprofundamento", [2], body),
  category("coherence", "Problemas de coerência", [2, 3], body),
  category("repetition", "Repetição de ideias", [2, 3], body),
  category("cohesion", "Problemas de coesão", [3], body),
  category("connection", "Problemas de conexão com os argumentos", [3, 4], ["conclusion"]),
  category("intervention", "Proposta de intervenção incompleta", [4], ["conclusion"]),
  ...["agente", "ação", "meio ou modo", "finalidade", "detalhamento"].map((label, i) =>
    category(`intervention-${i}`, `Falta de ${label}`, [4], ["conclusion"])),
];

export const normalizeEssayText = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("pt-BR");
const legacyPrefix = "legacy:";
const validScore = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 200;

export function normalizeEssay(row: EssayRecord): EssayRecord {
  const old = row as unknown as EssayDraft;
  const rawScores = Array.isArray(row.scores) ? row.scores : [old.feedbackC1, old.feedbackC2, old.feedbackC3, old.feedbackC4, old.feedbackC5];
  const scores = rawScores.length === 5 && rawScores.every(validScore) ? rawScores : null;
  const date = parseStudyDate(row.date || "");
  return {
    ...row,
    date: Number.isNaN(date.getTime()) ? "" : dateKey(date),
    theme: row.theme || old.title || "Redação",
    scores,
    legacyTotal: scores ? undefined : row.legacyTotal ?? (!row.savedAt && typeof old.score === "number" && old.score >= 0 && old.score <= 1000 ? old.score : undefined),
    feedback: competencies.map((_, index) => Array.isArray(row.feedback) ? row.feedback[index] ?? "" : ""),
    notes: row.notes ?? old.feedbackDetails ?? "",
    errors: Array.isArray(row.errors) ? row.errors.filter((error) => error && typeof error.categoryId === "string").map((error) => ({
      ...error,
      competence: typeof error.competence === "number" && Number.isInteger(error.competence) && error.competence >= 0 && error.competence < 5 ? error.competence : undefined,
      part: error.part && partKeys.includes(error.part) ? error.part : undefined,
    })) : [...new Set(Array.isArray(row.categories) ? row.categories.filter((label) => typeof label === "string").map((label) => label.trim()).filter(Boolean) : [])].map((label, index) => ({
      id: `legacy-${index}`,
      categoryId: defaultEssayCategories.find((item) => normalizeEssayText(item.label) === normalizeEssayText(label))?.id ?? legacyPrefix + label,
    })),
  };
}

export const essayTotal = (row: EssayRecord): number | null => row.scores?.reduce((sum, score) => sum + score, 0) ?? row.legacyTotal ?? null;
export const essayLabel = (row: NumberedEssay) => "Redação " + String(row.number).padStart(3, "0");
export const orderEssays = (a: EssayRecord, b: EssayRecord) => a.date.localeCompare(b.date) || (a.number ?? 0) - (b.number ?? 0) || a.id.localeCompare(b.id);

export function numberedEssays(records: readonly EssayRecord[] = []): NumberedEssay[] {
  const seen = new Set<number>();
  const ordered = records.map(normalizeEssay).sort(orderEssays);
  const highest = ordered.reduce((max, row) => Number.isSafeInteger(row.number) ? Math.max(max, row.number!) : max, 0);
  let number = highest;
  return ordered.map((row) => {
    const assigned = Number.isSafeInteger(row.number) && row.number! > 0 && !seen.has(row.number!) ? row.number! : ++number;
    seen.add(assigned);
    return { ...row, number: assigned };
  });
}

export function essayCategoryList(settings: EssaySettings, rows: readonly EssayRecord[]) {
  const categories = new Map((settings.categories ?? defaultEssayCategories).map((item) => [item.id, item]));
  for (const row of rows) for (const error of row.errors ?? []) {
    if (error.categoryId.startsWith(legacyPrefix) && !categories.has(error.categoryId)) {
      categories.set(error.categoryId, { id: error.categoryId, label: error.categoryId.slice(legacyPrefix.length) });
    }
  }
  return [...categories.values()];
}

export function driveFolder(value: string) {
  try {
    const url = new URL(value.trim());
    return url.origin === "https://drive.google.com" &&
      /^\/drive\/(?:u\/\d\/)?folders\/[\w-]+\/?$/.test(url.pathname) && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

export const requestedEssayDrive = (hash: string) => driveFolder(new URLSearchParams(hash.slice(1)).get("essay-drive") ?? "");
export const requestedEssaySamples = (hash: string) => new URLSearchParams(hash.slice(1)).get("essay-sample") === "1";

export function activeEssays(data: { essays?: EssayRecord[]; essayModuleEnabled?: boolean }) {
  return data.essayModuleEnabled === false ? [] : numberedEssays(data.essays).filter((row) => !row.archived);
}

export function essayPerformance(data: { essays?: EssayRecord[]; essaySettings?: EssaySettings; essayModuleEnabled?: boolean }, today = dateKey()) {
  const records = activeEssays(data).filter((row) => row.date <= today);
  const scored = records.map(essayTotal).filter((score): score is number => score !== null);
  const week = essayRange("week", today, today, "");
  const produced = records.filter((row) => row.date >= (week.from ?? today)).length;
  const latest = scored.at(-1) ?? null;
  const target = data.essaySettings?.target;
  return {
    records, latest, average: mean(scored), corrected: scored.length, target,
    pending: records.length - scored.length,
    idv: target && latest != null ? 100 * latest / target : null,
    weeklyLeft: data.essaySettings?.weekly != null ? Math.max(0, data.essaySettings.weekly - produced) : null,
  };
}

export function essayOccurrence(rows: NumberedEssay[], dim: "competence" | "part", value: number | EssayPart) {
  return rows.reduce((sum, row) => sum + (row.errors?.filter((error) => error[dim] === value).length ?? 0), 0);
}

export type EssayRange = { from?: string; to?: string };
export type EssayFilter = {
  query: string; min: string; max: string; competence: string; category: string; part: string; status: string; archived: boolean;
};
export const emptyEssayFilter: EssayFilter = { query: "", min: "", max: "", competence: "", category: "", part: "", status: "", archived: false };

const milliseconds = 86_400_000;
const ordinal = (day: string) => Date.parse(day + "T00:00:00Z") / milliseconds;
const dayKey = (day: number) => new Date(day * milliseconds).toISOString().slice(0, 10);

export function essayRange(kind: string, today: string, from: string, to: string): EssayRange {
  const day = ordinal(today);
  if (kind === "30" || kind === "90") return { from: dayKey(day - Number(kind) + 1), to: today };
  if (kind === "custom") return { from: from || undefined, to: to || undefined };
  if (!Number.isInteger(ordinal(from))) return {};
  if (kind === "day") return { from, to: from };
  if (kind === "week") {
    const start = ordinal(from) - ((ordinal(from) + 3) % 7 + 7) % 7;
    return { from: dayKey(start), to: dayKey(start + 6) };
  }
  const [year, month] = from.split("-").map(Number);
  if (kind === "month") return { from: from.slice(0, 7) + "-01", to: dayKey(Date.UTC(year, month, 0) / milliseconds) };
  if (kind === "year") return { from: `${year}-01-01`, to: `${year}-12-31` };
  return {};
}

export function previousEssayRange({ from, to }: EssayRange, kind?: string): EssayRange | null {
  if (!from || !to || ordinal(to) < ordinal(from)) return null;
  const end = dayKey(ordinal(from) - 1);
  if (kind === "month") return { from: end.slice(0, 7) + "-01", to: end };
  if (kind === "year") return { from: end.slice(0, 4) + "-01-01", to: end };
  return { from: dayKey(2 * ordinal(from) - ordinal(to) - 1), to: end };
}

export function matchesEssayError(error: EssayError, filter: EssayFilter) {
  return (!filter.category || error.categoryId === filter.category) &&
    (!filter.part || error.part === filter.part) &&
    (!filter.competence || error.competence === Number(filter.competence));
}

export function filterEssays(rows: NumberedEssay[], filter: EssayFilter, range: EssayRange) {
  const query = normalizeEssayText(filter.query);
  return rows.filter((row) => {
    const score = essayTotal(row);
    if (!!row.archived !== filter.archived || (range.from && row.date < range.from) || (range.to && (!row.date || row.date > range.to))) return false;
    if (query && !normalizeEssayText(`${essayLabel(row)} ${row.theme}`).includes(query)) return false;
    if (filter.status && (score === null ? "pending" : "corrected") !== filter.status) return false;
    const filteredScore = filter.competence ? row.scores?.[Number(filter.competence)] ?? null : score;
    if (filter.min !== "" && (filteredScore === null || filteredScore < Number(filter.min))) return false;
    if (filter.max !== "" && (filteredScore === null || filteredScore > Number(filter.max))) return false;
    const errorFilter = filter.category || filter.part;
    if (errorFilter) return row.errors?.some((error) => matchesEssayError(error, filter));
    return !filter.competence || row.scores?.[Number(filter.competence)] != null || row.errors?.some((error) => error.competence === Number(filter.competence));
  });
}

export const mean = (values: number[]) => values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null;

export function essayStats(rows: NumberedEssay[], categories: EssayCategory[]) {
  const corrected = rows.flatMap((row) => {
    const score = essayTotal(row);
    return score === null ? [] : [{ ...row, score }];
  }).sort(orderEssays);
  const totals = corrected.map((row) => row.score);
  const byCompetence = competencies.map((_, index) => {
    const values = corrected.flatMap((row) => row.scores ? [row.scores[index]] : []);
    return { index, average: mean(values), best: values.length ? Math.max(...values) : null, latest: values.at(-1) ?? null,
      change: values.length > 1 ? values.at(-1)! - values[0] : null };
  });
  const counts = new Map<string, { count: number; essays: number; parts: Record<EssayPart, number> }>();
  for (const row of corrected) {
    const seen = new Set<string>();
    for (const error of row.errors ?? []) {
      const bucket = counts.get(error.categoryId) ?? { count: 0, essays: 0, parts: { intro: 0, d1: 0, d2: 0, conclusion: 0 } };
      bucket.count++;
      if (!seen.has(error.categoryId)) bucket.essays++;
      if (error.part) bucket.parts[error.part]++;
      counts.set(error.categoryId, bucket);
      seen.add(error.categoryId);
    }
  }
  const recurring = [...counts].map(([id, bucket]) => ({
    id, ...bucket, label: categories.find((item) => item.id === id)?.label ?? id,
    percent: 100 * bucket.essays / corrected.length,
  })).sort((a, b) => b.essays - a.essays || b.count - a.count || a.label.localeCompare(b.label, "pt-BR"));
  return {
    corrected, average: mean(totals), best: totals.length ? Math.max(...totals) : null, latest: totals.at(-1) ?? null,
    byCompetence, recurring,
    byPart: partKeys.map((part) => ({ part, count: essayOccurrence(corrected, "part", part) })),
    errorCounts: competencies.map((_, index) => essayOccurrence(corrected, "competence", index)),
  };
}

export type EssayAggregation = "week" | "month" | "year";
export function essayProduction(rows: NumberedEssay[], aggregation: EssayAggregation, range: EssayRange, settings: EssaySettings) {
  const bucket = (day: string) => {
    if (aggregation === "week") return essayRange("week", day, day, "").from!;
    return aggregation === "month" ? day.slice(0, 7) + "-01" : day.slice(0, 4) + "-01-01";
  };
  const valid = rows.filter((row) => row.date).sort(orderEssays);
  const first = range.from || valid[0]?.date;
  const last = range.to || valid.at(-1)?.date;
  if (!first || !last || first > last) return [];
  const groups = new Map<string, { count: number; corrected: number; pending: number }>();
  for (const row of valid) {
    const key = bucket(row.date);
    const item = groups.get(key) ?? { count: 0, corrected: 0, pending: 0 };
    item.count++;
    if (essayTotal(row) === null) item.pending++;
    else item.corrected++;
    groups.set(key, item);
  }
  const timeline = [];
  const end = bucket(last);
  const target = aggregation === "week" ? settings.weekly : aggregation === "month" ? settings.monthly : settings.monthly != null ? settings.monthly * 12 : undefined;
  let date = bucket(first);
  while (date <= end) {
    const [year, month] = date.split("-").map(Number);
    const next = aggregation === "week" ? dayKey(ordinal(date) + 7) : dayKey(Date.UTC(year, aggregation === "month" ? month : 12, 1) / milliseconds);
    const days = ordinal(next) - ordinal(date);
    const covered = Math.min(ordinal(last) + 1, ordinal(next)) - Math.max(ordinal(first), ordinal(date));
    const goal = target != null ? Math.round(target * covered / days * 10) / 10 : undefined;
    timeline.push({ date, target: goal, ...(groups.get(date) ?? { count: 0, corrected: 0, pending: 0 }) });
    date = next;
  }
  return timeline;
}

export const formatEssayNumber = (value: number | null | undefined) =>
  value == null ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export function essayRecordText(row: NumberedEssay, categories: EssayCategory[], grades?: (number | null)[]) {
  const labels = new Map(categories.map((entry) => [entry.id, entry.label]));
  const showErrors = (errors: EssayError[]) => errors.length ? errors.map((error) => [
    labels.get(error.categoryId) ?? error.categoryId,
    error.competence != null ? `C${error.competence + 1}` : "",
    error.part ? essayParts[error.part] : "",
  ].filter(Boolean).join(" · ")).join("; ") : "—";
  return [
    essayLabel(row).toUpperCase(),
    `Data: ${displayDate(row.date)}\nTema: ${row.theme}\nNota total: ${essayTotal(row) ?? (grades?.some((grade) => grade != null) ? "Correção em preenchimento" : "Aguardando correção")}${row.archived ? "\nArquivo: Arquivada" : ""}`,
    ...competencies.map((_, index) => `C${index + 1}\nPontuação: ${grades?.[index] ?? row.scores?.[index] ?? "—"}\nJustificativa: ${row.feedback[index] || "—"}\nErros: ${showErrors((row.errors ?? []).filter((error) => error.competence === index))}`),
    ...partKeys.map((part) => `${essayParts[part]}\nObservação: ${row.partNotes?.[part] || "—"}\nErros: ${showErrors((row.errors ?? []).filter((error) => error.part === part))}`),
    ...(row.errors?.some((error) => error.competence == null && !error.part) ? [
      `Erros sem classificação: ${showErrors(row.errors.filter((error) => error.competence == null && !error.part))}`,
    ] : []),
    Object.entries(feedbackFields).map(([key, label]) => `${label}: ${row[key as keyof typeof feedbackFields] || "—"}`).join("\n"),
  ].join("\n\n");
}

export function essayReport(rows: NumberedEssay[], categories: EssayCategory[], earlier?: ReturnType<typeof essayStats> | null, draftGrades?: (number | null)[]) {
  const stats = essayStats(rows, categories);
  const ordered = [...rows].sort(orderEssays);
  const dates = ordered.map((row) => row.date).filter(Boolean);
  const period = dates.length ? `${displayDate(dates[0])} a ${displayDate(dates.at(-1)!)}` : "Sem datas informadas";
  return [
    "RELATÓRIO DE DESEMPENHO — REDAÇÕES",
    `Período: ${period}\nRedações analisadas: ${rows.length}\nCorrigidas: ${stats.corrected.length}\nMédia geral: ${formatEssayNumber(stats.average)}`,
    ...ordered.map((row) => essayRecordText(row, categories, draftGrades)),
    "RESUMO ESTATÍSTICO",
    `Médias por competência: ${stats.byCompetence.map((item) => `C${item.index + 1} ${formatEssayNumber(item.average)}`).join(" · ")}`,
    `Evolução das notas: ${stats.corrected.map((row) => `${essayLabel(row)}: ${row.score}`).join(" → ") || "—"}`,
    `Erros recorrentes: ${stats.recurring.map((item) => `${item.label}: ${item.count} ocorrências, ${formatEssayNumber(item.percent)}% das corrigidas (${item.essays}/${stats.corrected.length})`).join("; ") || "—"}`,
    `Competências com maior dificuldade: ${stats.byCompetence.filter((item) => item.average != null).sort((a, b) => a.average! - b.average!).slice(0, 2).map((item) => `C${item.index + 1} (${formatEssayNumber(item.average)})`).join(", ") || "—"}`,
    ...(stats.average != null && earlier?.average != null ? [`Período anterior: média ${formatEssayNumber(earlier.average)}. Variação: ${formatEssayNumber(stats.average - earlier.average)} pontos.`] : []),
  ].join("\n\n");
}
