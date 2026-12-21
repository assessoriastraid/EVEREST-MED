type ImportedLevel = { level: number; title: string; sublevels: string[] };
export type ImportedSubject = { name: string; area: string; levels: ImportedLevel[] };

function separatedCells(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let value = "", quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') { value += '"'; index++; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) { cells.push(value.trim()); value = ""; }
    else value += char;
  }
  cells.push(value.trim());
  return cells;
}

function rowsFromOutline(lines: string[]): string[][] {
  const rows: string[][] = [];
  let area = "", subject = "", level = "", title = "";
  for (const [index, line] of lines.entries()) {
    const areaLine = line.match(/^(?:área|area)\s*:\s*(.+)$/i);
    const subjectLine = line.match(/^(?:matéria|materia|disciplina)\s*:\s*(.+)$/i);
    const levelLine = line.match(/^(?:(?:nível|nivel|pilar)\s*)?(\d{1,2})\s*[.):\-–]\s*(.+)$/i);
    const sublevelLine = line.match(/^(?:[-•*]\s+|(?:subpilar|conteúdo|conteudo)\s*:\s*)(.+)$/i);
    if (areaLine) { area = areaLine[1].trim(); subject = ""; level = ""; title = ""; }
    else if (subjectLine && area) { subject = subjectLine[1].trim(); level = ""; title = ""; }
    else if (levelLine && area && subject) {
      level = levelLine[1]; title = levelLine[2].trim();
      rows.push([area, subject, level, title, ""]);
    } else if (sublevelLine && area && subject && level) rows.push([area, subject, level, title, sublevelLine[1].trim()]);
    else throw new Error(`Linha ${index + 1}: use Área:, Matéria:, 1. Pilar e - Subpilar nessa ordem.`);
  }
  return rows;
}

function compactRows(lines: string[]): string[][] {
  return lines.map((line, index) => {
    const delimiter = ["\t", "|", ";"].find((candidate) => separatedCells(line, candidate).length === 2);
    const cells = delimiter ? separatedCells(line, delimiter) : line.split(/\s{2,}/).map((cell) => cell.trim());
    if (index === 0 && /^(?:pilar|grupo|nível|nivel)$/i.test(cells[0]) && /^(?:subpilar|conteúdo|conteudo)$/i.test(cells[1])) return [];
    if (cells.length !== 2 || !cells[0] || !cells[1]) throw new Error(`Linha ${index + 1}: use Pilar e Subpilar em duas colunas.`);
    const group = cells[0].match(/^(.+?)\s+(\d{1,2})\s*[-–—.:]\s*(.+)$/);
    if (!group) throw new Error(`Linha ${index + 1}: o pilar deve estar no formato "Matéria 05 - Nome do pilar".`);
    const name = group[1].trim();
    return [name, name, group[2], group[3].trim(), cells[1]];
  }).filter((row) => row.length > 0);
}

/** Import an outline, a five-column table or a compact two-column pillar/subpillar table. */
export function parseKnowledgeImport(text: string): { areas: string[]; subjects: ImportedSubject[] } {
  const areas = new Map<string, string>();
  const subjects = new Map<string, ImportedSubject>();
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const outline = /^(?:área|area)\s*:/i.test(lines[0] ?? "");
  const compact = !outline && lines.length > 0 && !["\t", "|", ";", ","].some((candidate) => separatedCells(lines[0], candidate).length === 5);
  const rows = outline ? rowsFromOutline(lines) : compact ? compactRows(lines) : lines.map((line) => {
    const delimiter = ["\t", "|", ";", ","].find((candidate) => separatedCells(line, candidate).length === 5) ?? ",";
    return separatedCells(line, delimiter);
  });
  for (const [index, cells] of rows.entries()) {
    if (index === 0 && /^área$/i.test(cells[0]) && /^mat[eé]ria$/i.test(cells[1])) continue;
    if (cells.length !== 5 || cells.slice(0, 4).some((cell) => !cell) || !outline && !cells[4])
      throw new Error(`Linha ${index + 1}: preencha Área, Matéria, Nível, Pilar e Subpilar.`);
    const [area, name, levelText, title, sublevel] = cells;
    const level = Number(levelText);
    if (!Number.isInteger(level) || level < 1 || level > 10)
      throw new Error(`Linha ${index + 1}: o nível deve ser de 1 a 10.`);
    const areaKey = area.toLocaleLowerCase("pt-BR");
    const subjectKey = name.toLocaleLowerCase("pt-BR");
    areas.set(areaKey, areas.get(areaKey) ?? area);
    const subject = subjects.get(subjectKey) ?? { name, area: areas.get(areaKey)!, levels: [] };
    if (subject.area.toLocaleLowerCase("pt-BR") !== areaKey)
      throw new Error(`Linha ${index + 1}: a matéria ${name} aparece em duas áreas.`);
    const existing = subject.levels.find((item) => item.level === level);
    if (existing && existing.title.toLocaleLowerCase("pt-BR") !== title.toLocaleLowerCase("pt-BR"))
      throw new Error(`Linha ${index + 1}: o nível ${level} de ${name} tem dois títulos diferentes.`);
    if (existing) {
      if (sublevel && !existing.sublevels.some((item) => item.toLocaleLowerCase("pt-BR") === sublevel.toLocaleLowerCase("pt-BR"))) existing.sublevels.push(sublevel);
    } else subject.levels.push({ level, title, sublevels: sublevel ? [sublevel] : [] });
    subjects.set(subjectKey, subject);
  }
  if (!subjects.size) throw new Error("Cole pelo menos uma linha com área, matéria, nível, pilar e subpilar.");
  return { areas: [...areas.values()], subjects: [...subjects.values()] };
}
