import type { SubjectInfo } from "../data/subjectPillarsData";
export const template =
  "Matéria: Aritmética prática\nPilar 1 — Fundamentos aritméticos\n- Operações básicas\n- Frações";
export function parseCurriculum(text: string, existing: SubjectInfo[]) {
  const subjects: SubjectInfo[] = [],
    errors: string[] = [];
  let subject: SubjectInfo | undefined,
    pillar: SubjectInfo["levels"][number] | undefined;
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const marker = /^(#{1,6}|[-*+•]|\d+[.)])\s+/.exec(raw.trim());
    const line = raw.trim()
      .slice(marker?.[0].length ?? 0)
      .replace(/\*\*/g, "")
      .trim();
    if (!line) continue;
    const labeled =
      /^(mat[ée]ria|pilar|subpilar)\s*(\d+)?\s*[:—–-]\s*(\S.*)$/i.exec(line);
    const isListItem = marker && !marker[1].startsWith("#");
    const canUseListItem =
      isListItem && pillar && !/^(mat[ée]ria|pilar|subpilar)\b/i.test(line);
    const item = labeled
      ? { tag: labeled[1], order: labeled[2], title: labeled[3] }
      : canUseListItem
        ? { tag: "subpilar", order: undefined, title: line }
        : null;
    const fail = (message: string) =>
      errors.push("Linha " + (index + 1) + " · " + message);
    if (!item) {
      fail("Use Matéria:, Pilar ou Subpilar. Listas entram como subpilares após um pilar.");
      pillar = undefined;
      continue;
    }
    const { tag, order, title } = item;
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
      if (!Number.isSafeInteger(level) || level < 1 || subject.levels.some((p) => p.level === level)) {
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
