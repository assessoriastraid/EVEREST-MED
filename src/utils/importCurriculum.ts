import type { SubjectInfo } from "../data/subjectPillarsData";
export const template =
  "Matéria: Matemática\nPilar 1 — Fundamentos aritméticos\nSubpilar 1 — Operações básicas\nSubpilar 2 — Frações";
export function parseCurriculum(text: string, existing: SubjectInfo[]) {
  const subjects: SubjectInfo[] = [],
    errors: string[] = [];
  let subject: SubjectInfo | undefined,
    pillar: SubjectInfo["levels"][number] | undefined;
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw
      .trim()
      .replace(/^(?:#{1,6}\s+|[-*+]\s+|\d+[.)]\s+)/, "")
      .replace(/\*\*/g, "")
      .trim();
    if (!line) continue;
    const match =
      /^(mat[ée]ria|pilar|subpilar)\s*(\d+)?\s*[:—–-]\s*(.+)$/i.exec(line);
    const fail = (message: string) =>
      errors.push("Linha " + (index + 1) + " · " + message);
    if (!match) {
      fail("Formato desconhecido");
      pillar = undefined;
      continue;
    }
    const [, tag, order, title] = match;
    if (/^mat/i.test(tag)) {
      pillar = undefined;
      if (
        [...existing, ...subjects].some(
          (s) => s.name.toLocaleLowerCase() === title.toLocaleLowerCase(),
        )
      ) {
        fail("Matéria duplicada");
        subject = undefined;
        continue;
      }
      subject = {
        id: "import-" + index,
        name: title,
        area: "Geral",
        iconName: "BookOpen",
        levels: [],
      };
      subjects.push(subject);
    } else if (tag.toLowerCase() === "pilar") {
      pillar = undefined;
      if (!subject) {
        fail("Informe a matéria antes do pilar");
        continue;
      }
      const level = Number(order || subject.levels.length + 1);
      if (level < 1 || subject.levels.some((p) => p.level === level)) {
        fail("Posição de pilar inválida ou duplicada");
        continue;
      }
      pillar = { level, title, desc: "", sublevels: [] };
      subject.levels.push(pillar);
    } else {
      if (!pillar) {
        fail("Subpilar sem pilar definido");
        continue;
      }
      if (
        pillar.sublevels.some(
          (s) => s.toLocaleLowerCase() === title.toLocaleLowerCase(),
        )
      ) {
        fail("Subpilar duplicado");
        continue;
      }
      pillar.sublevels.push(title);
    }
  }
  return { subjects, errors };
}
