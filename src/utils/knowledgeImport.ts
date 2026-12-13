type ImportedLevel = { level: number; title: string; sublevels: string[] };
export type ImportedSubject = { name: string; area: string; levels: ImportedLevel[] };

function csvCells(line: string): string[] {
  const cells: string[] = [];
  let value = "", quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') { value += '"'; index++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) { cells.push(value.trim()); value = ""; }
    else value += char;
  }
  cells.push(value.trim());
  return cells;
}

/** Import pasted TSV, CSV, or `Área | Matéria | Nível | Pilar | Subpilar`. */
export function parseKnowledgeImport(text: string): { areas: string[]; subjects: ImportedSubject[] } {
  const areas = new Map<string, string>();
  const subjects = new Map<string, ImportedSubject>();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const [index, line] of lines.entries()) {
    const delimiter = line.includes("\t") ? "\t" : line.includes("|") ? "|" : line.includes(";") ? ";" : ",";
    const cells = delimiter === "," ? csvCells(line) : line.split(delimiter).map((cell) => cell.trim());
    if (index === 0 && /^área$/i.test(cells[0]) && /^mat[eé]ria$/i.test(cells[1])) continue;
    if (cells.length !== 5 || cells.some((cell) => !cell))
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
      if (!existing.sublevels.some((item) => item.toLocaleLowerCase("pt-BR") === sublevel.toLocaleLowerCase("pt-BR"))) existing.sublevels.push(sublevel);
    } else subject.levels.push({ level, title, sublevels: [sublevel] });
    subjects.set(subjectKey, subject);
  }
  if (!subjects.size) throw new Error("Cole pelo menos uma linha com área, matéria, nível, pilar e subpilar.");
  return { areas: [...areas.values()], subjects: [...subjects.values()] };
}
