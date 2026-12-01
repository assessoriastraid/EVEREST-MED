export const pacOutcomes = ["correct", "wrong", "blank"] as const;
export type PacOutcome = (typeof pacOutcomes)[number];

export const pacOutcomeLabels: Record<PacOutcome, string> = {
  correct: "Acerto",
  wrong: "Erro",
  blank: "Não respondida",
};

export const pacReasons: Record<PacOutcome, readonly string[]> = {
  correct: [
    "Dominei o conteúdo",
    "Interpretei o enunciado",
    "Apliquei o método certo",
    "Eliminei alternativas",
    "Revisei a resposta",
    "Foi chute",
  ],
  wrong: [
    "Não sabia o conteúdo",
    "Errei a interpretação",
    "Errei o cálculo",
    "Usei o método errado",
    "Faltou atenção",
    "Não deu tempo",
  ],
  blank: [
    "Não deu tempo",
    "Não sabia o conteúdo",
    "Não entendi o enunciado",
    "Travei na resolução",
    "Pulei por estratégia",
    "Fiquei entre alternativas",
  ],
};

export type PacQuestionItem = {
  outcome: PacOutcome;
  reason?: string;
  observation?: string;
  saveToBank?: boolean;
};

export function blankPacQuestions(count: number): PacQuestionItem[] {
  return Array.from({ length: count }, () => ({ outcome: "blank" }));
}

export function pacQuestionTotals(items: readonly PacQuestionItem[]) {
  const correct = items.filter((item) => item.outcome === "correct").length;
  const wrong = items.filter((item) => item.outcome === "wrong").length;
  return { answered: correct + wrong, correct, wrong, blank: items.length - correct - wrong };
}

export function validatePacItems(items: PacQuestionItem[] | undefined, goal: number): PacQuestionItem[] | undefined {
  if (!goal || !Array.isArray(items) || items.length !== goal) return undefined;
  if (items.some((item) => !item || !pacOutcomes.includes(item.outcome))) return undefined;
  return items.map((item) => ({
    outcome: item.outcome,
    reason: item.reason && pacReasons[item.outcome].includes(item.reason) ? item.reason : undefined,
    observation: typeof item.observation === "string" ? item.observation.trim().slice(0, 1000) : undefined,
    saveToBank: item.outcome === "correct" && item.saveToBank === true ? true : undefined,
  }));
}

export const pacQuestionKey = (sessionId: string, step: number, number: number) =>
  `${sessionId}:etapa:${step + 1}:questao:${number}`;

export function pacReasonCounts(items: readonly PacQuestionItem[], outcome: PacOutcome) {
  const counts = new Map<string, number>();
  for (const { outcome: status, reason } of items) {
    if (status === outcome && reason) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return Array.from(counts.entries(), ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}
