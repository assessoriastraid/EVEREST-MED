import type { StudyData } from "../hooks/useStudyData";
import { dateKey, parseStudyDate } from "./dates";
import { inStudyRange, type StudyRange } from "./studyRange";

type RetentionData = Pick<
  StudyData,
  "fiveStepSessions" | "reviewLog" | "reviewIntervals"
>;
type Checkpoint = { id: string; topicId: string; name: string; due: string };
export function masteryEvidence(data: RetentionData, range?: StudyRange) {
  const evidence = new Map<string, boolean>();
  const events: {
    topicId: string;
    day: string;
    time: number;
    valid: boolean;
  }[] = [];
  for (const s of [...data.fiveStepSessions].reverse()) {
    if (!s.interrupted)
      events.push({
        topicId: s.topicId,
        day: s.date ?? "",
        time: s.recordedAt ?? 0,
        valid: s.passedValidation,
      });
  }
  for (const review of [...(data.reviewLog ?? [])].reverse()) {
    if (review.outcome === "revalidate")
      events.push({
        topicId: review.topicId,
        day: review.date,
        time: review.recordedAt ?? 0,
        valid: false,
      });
  }
  events.sort((a, b) => a.day.localeCompare(b.day) || a.time - b.time);
  for (const event of events) if (!range || inStudyRange(event.day, range)) evidence.set(event.topicId, event.valid);
  return evidence;
}

export function reviewQueue(data: RetentionData) {
  const queue: Checkpoint[] = [];
  for (const s of data.fiveStepSessions) {
    if (!s.passedValidation || s.interrupted || !s.date) continue;
    for (const interval of s.reviewIntervals ??
      data.reviewIntervals ?? [7, 30]) {
      const due = parseStudyDate(s.date);
      if (!Number.isFinite(due.getTime())) continue;
      due.setDate(due.getDate() + interval);
      queue.push({
        id: s.id + "-" + interval,
        topicId: s.topicId,
        name: s.topicName,
        due: dateKey(due),
      });
    }
  }
  for (const review of data.reviewLog ?? []) {
    if (review.due)
      queue.push({
        id: review.id + "-next",
        topicId: review.topicId,
        name: review.topicName ?? "",
        due: review.due,
      });
  }
  queue.sort((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
  const closed = new Set(
    (data.reviewLog ?? []).flatMap((r) => (r.checkpoint ? [r.checkpoint] : [])),
  );
  for (const review of [...(data.reviewLog ?? [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  )) {
    if (review.checkpoint) continue;
    const earliest = queue.find(
      (q) =>
        q.topicId === review.topicId &&
        q.due <= review.date &&
        q.id !== review.id + "-next" &&
        !closed.has(q.id),
    );
    if (earliest) closed.add(earliest.id);
  }
  return queue.filter((q) => !closed.has(q.id));
}
