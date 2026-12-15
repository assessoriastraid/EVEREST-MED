/** Short, non-diagnostic reading of the user's own 1–5 mood records. */
export function moodFeedback(values: readonly number[]) {
  const recorded = values.filter((value) => Number.isFinite(value) && value >= 1 && value <= 5);
  if (!recorded.length) return {
    title: "Seu panorama começa aqui",
    text: "Registre como você se sente para acompanhar seu ritmo mental ao longo dos dias.",
    tone: "neutral" as const,
  };
  const latest = recorded.at(-1)!;
  const average = recorded.reduce((sum, value) => sum + value, 0) / recorded.length;
  if (latest <= 2) return average >= 3 ? {
    title: "Seu ritmo pede atenção",
    text: "Seu último registro ficou abaixo da média recente. Considere uma pausa e uma carga de estudos mais leve hoje.",
    tone: "care" as const,
  } : {
    title: "Dias mais difíceis",
    text: "Seus registros indicam menos disposição recentemente. Ajustar o ritmo e descansar pode ajudar a recuperar o foco.",
    tone: "care" as const,
  };
  if (latest >= 4) return average >= 4 ? {
    title: "Foco em alta",
    text: "Você vem registrando foco e determinação com frequência. Mantenha um ritmo que consiga sustentar.",
    tone: "positive" as const,
  } : {
    title: "Mais foco no último registro",
    text: "Seu último registro ficou acima da média recente. Aproveite essa melhora com um plano equilibrado.",
    tone: "positive" as const,
  };
  return {
    title: "Em equilíbrio",
    text: "Seu último registro ficou no meio da escala. Mantenha um ritmo sustentável e observe como se sente nos próximos dias.",
    tone: "neutral" as const,
  };
}
