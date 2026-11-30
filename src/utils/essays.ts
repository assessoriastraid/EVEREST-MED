import type { EssayRecord } from "../hooks/useStudyData";
import type { EssayDraft } from "../types";

export function normalizeEssay(row: EssayRecord): EssayRecord {
  if (Array.isArray(row.feedback)) return row;
  const old = row as unknown as EssayDraft;
  const scores = [old.feedbackC1, old.feedbackC2, old.feedbackC3, old.feedbackC4, old.feedbackC5];
  return {
    ...row,
    theme: old.theme || old.title || "Redação",
    scores: scores.every((score): score is number => typeof score === "number") ? scores : null,
    feedback: Array(5).fill(""),
    notes: old.feedbackDetails ?? "",
  };
}
