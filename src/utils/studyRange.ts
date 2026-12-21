export type StudyRange = { from: string; to: string };

export function inStudyRange(day: string, range: StudyRange) {
  return day >= range.from && day <= range.to;
}
