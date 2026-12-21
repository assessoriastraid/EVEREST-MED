type ImportedLevel = { level: number; title: string; sublevels: string[] };
export type ImportedSubject = { name: string; area: string; levels: ImportedLevel[] };
type Row = { line: number; cells: string[] };

const key = (value: string) => value.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
const headerKey = (value: string) => key(value).normalize("NFD").replace(/\p{Diacritic}/gu, "");
const compactGroup = /^(.+?)\s+(\d{1,2})\s*[-–—.:]\s*(.+)$/;
const numberedTitle = /^(?:(?:nível|nivel|pilar)\s*)?(\d{1,2})\s*[.):\-–—]\s*(.+)$/i;
const delimiters = ["\t", ",", ";", "|"];

/** Read one consistent delimiter per file, including quoted delimiters, escaped quotes and multiline cells. */
function tableRows(text: string, delimiter: string): Row[] {
  const rows: Row[] = [];
  let cells: string[] = [], value = "", quoted = false, line = 1, start = 1;
  const push = () => { cells.push(value.trim()); value = ""; };
  const finish = () => {
    push();
    if (cells.some(Boolean)) rows.push({ line: start, cells });
    cells = [];
  };
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { value += '"'; index++; }
      else if (quoted || !value.trim()) quoted = !quoted;
      else value += char;
    } else if (char === delimiter && !quoted) push();
    else if (char === "\n") {
      if (quoted) value += "\n";
      else finish();
      line++;
      if (!quoted) start = line;
    } else value += char;
  }
  if (quoted) throw new Error(`Linha ${start}: campo entre aspas não foi fechado.`);
  finish();
  return rows;
}

function rowsFromOutline(lines: Row[]): Row[] {
  const rows: Row[] = [];
  let area = "", subject = "", level = "", title = "";
  for (const { line: index, cells: [line] } of lines) {
    const areaLine = line.match(/^(?:área|area)\s*:\s*(.+)$/i);
    const subjectLine = line.match(/^(?:matéria|materia|disciplina)\s*:\s*(.+)$/i);
    const levelLine = line.match(numberedTitle);
    const sublevelLine = line.match(/^(?:[-•*]\s+|(?:subpilar|conteúdo|conteudo)\s*:\s*)(.+)$/i);
    if (areaLine) { area = areaLine[1].trim(); subject = area; level = ""; title = ""; }
    else if (subjectLine && area) { subject = subjectLine[1].trim(); level = ""; title = ""; }
    else if (levelLine && area && subject) {
      level = levelLine[1]; title = levelLine[2].trim();
      rows.push({ line: index, cells: [area, subject, level, title, ""] });
    } else if (sublevelLine && area && subject && level) rows.push({ line: index, cells: [area, subject, level, title, sublevelLine[1].trim()] });
    else throw new Error(`Linha ${index}: use Área:, Matéria: (opcional), 1. Pilar e - Subpilar nessa ordem.`);
  }
  return rows;
}

function headerWidth(cells: string[]): number {
  const header = cells.map(headerKey).join("|");
  if (header === "area|materia|nivel|pilar|subpilar") return 5;
  if (header === "area|nivel|pilar|subpilar") return 4;
  if (header === "area|pilar|subpilar") return 3;
  if (/^(pilar|grupo|nivel)\|(subpilar|conteudo)$/.test(header)) return 2;
  return 0;
}

function probableWidth(cells: string[]): number {
  if (cells.length === 5 && /^\d{1,2}$/.test(cells[2])) return 5;
  if (cells.length === 4 && /^\d{1,2}$/.test(cells[1])) return 4;
  if (cells.length === 3 && numberedTitle.test(cells[1])) return 3;
  if (cells.length === 2 && compactGroup.test(cells[0])) return 2;
  return 0;
}

function normalizeTable(rows: Row[], width: number): Row[] {
  return rows.filter((row, index) => index !== 0 || !headerWidth(row.cells)).map(({ line, cells }) => {
    if (cells.length !== width)
      throw new Error(`Linha ${line}: esperadas ${width} colunas, encontradas ${cells.length}. Use o mesmo separador em todo o arquivo.`);
    if (width === 5) return { line, cells };
    if (width === 4) return { line, cells: [cells[0], ...cells] };
    if (width === 3) {
      const group = cells[1].match(numberedTitle);
      if (!group) throw new Error(`Linha ${line}: informe o número e o título do pilar, por exemplo "05 - Vocabulário funcional".`);
      return { line, cells: [cells[0], cells[0], group[1], group[2].trim(), cells[2]] };
    }
    const group = cells[0].match(compactGroup);
    if (!group) throw new Error(`Linha ${line}: o pilar deve estar no formato "Área 05 - Nome do pilar".`);
    // Also accept legacy exports such as "Área | 05 - Título" in a CSV cell.
    const name = group[1].trim().replace(/\s*\|\s*$/, "").trim();
    return { line, cells: [name, name, group[2], group[3].trim(), cells[1]] };
  });
}

function readTable(text: string, lines: Row[]): Row[] {
  // Detect from the header first: a pipe inside a CSV field must not become a delimiter.
  const firstLine = text.split("\n").find((line) => line.trim()) ?? "";
  for (const delimiter of delimiters) {
    let first: Row | undefined;
    try { first = tableRows(firstLine, delimiter)[0]; } catch { continue; }
    const width = first ? headerWidth(first.cells) : 0;
    if (width) return normalizeTable(tableRows(text, delimiter), width);
  }
  for (const delimiter of delimiters) {
    let first: Row | undefined;
    try { first = tableRows(firstLine, delimiter)[0]; } catch { continue; }
    const width = first ? probableWidth(first.cells) : 0;
    if (width) return normalizeTable(tableRows(text, delimiter), width);
  }
  const spaced = lines.map(({ line, cells }) => ({ line, cells: cells[0].split(/\s{2,}/).map((cell) => cell.trim()) }));
  if (headerWidth(spaced[0]?.cells ?? []) === 2 || probableWidth(spaced[0]?.cells ?? []) === 2)
    return normalizeTable(spaced, 2);
  throw new Error(`Linha ${lines[0]?.line ?? 1}: use Área, Nível, Pilar e Subpilar; ou Pilar e Subpilar em duas colunas.`);
}

/** Accept CSV, TSV, TXT outlines and legacy five-, three- and two-column imports. */
export function parseKnowledgeImport(input: string): { areas: string[]; subjects: ImportedSubject[] } {
  const areas = new Map<string, string>();
  const subjects = new Map<string, ImportedSubject>();
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = text.split("\n").map((line, index) => ({ line: index + 1, cells: [line.trim()] })).filter((row) => row.cells[0]);
  const outline = /^(?:área|area)\s*:/i.test(lines[0]?.cells[0] ?? "");
  const rows = outline ? rowsFromOutline(lines) : readTable(text, lines);
  for (const { line, cells } of rows) {
    if (cells.length !== 5 || cells.slice(0, 4).some((cell) => !cell))
      throw new Error(`Linha ${line}: preencha Área, Nível e Pilar (Matéria é opcional no formato de quatro colunas).`);
    const [area, name, levelText, title, sublevel] = cells;
    const level = Number(levelText);
    if (!/^\d{1,2}$/.test(levelText) || !Number.isInteger(level) || level < 1 || level > 10)
      throw new Error(`Linha ${line}: o nível deve ser de 1 a 10.`);
    const areaKey = key(area);
    const subjectKey = key(name);
    areas.set(areaKey, areas.get(areaKey) ?? area);
    const subject = subjects.get(subjectKey) ?? { name, area: areas.get(areaKey)!, levels: [] };
    if (key(subject.area) !== areaKey)
      throw new Error(`Linha ${line}: a matéria ${name} aparece em duas áreas.`);
    const existing = subject.levels.find((item) => item.level === level);
    if (existing && key(existing.title) !== key(title))
      throw new Error(`Linha ${line}: o nível ${level} de ${name} tem dois títulos diferentes.`);
    if (existing) {
      if (sublevel && !existing.sublevels.some((item) => key(item) === key(sublevel))) existing.sublevels.push(sublevel);
    } else subject.levels.push({ level, title, sublevels: sublevel ? [sublevel] : [] });
    subjects.set(subjectKey, subject);
  }
  if (!subjects.size) throw new Error("Cole pelo menos uma linha com área, nível e pilar.");
  for (const subject of subjects.values()) subject.levels.sort((a, b) => a.level - b.level);
  return { areas: [...areas.values()], subjects: [...subjects.values()] };
}
