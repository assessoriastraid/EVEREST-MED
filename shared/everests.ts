export type Everest = {
  id: string;
  objective: string;
  data: Record<string, unknown>;
};

export type EverestAccount = {
  everestyVersion: 1;
  customTemplates?: import("../src/utils/learningGoals").LearningTemplate[];
  profileName?: string;
  draft?: import("../src/utils/journey").Draft;
  draftEverestId?: string;
  activeId: string | null;
  everests: Everest[];
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isEverestAccount(value: unknown): value is EverestAccount {
  if (
    !isRecord(value) ||
    value.everestyVersion !== 1 ||
    !Array.isArray(value.everests)
  )
    return false;
  const ids = new Set<string>();
  for (const item of value.everests) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      ids.has(item.id) ||
      typeof item.objective !== "string" ||
      !item.objective.trim() ||
      !isRecord(item.data) ||
      !Array.isArray(item.data.topics)
    )
      return false;
    ids.add(item.id);
  }
  return (
    (value.activeId === null ||
      (typeof value.activeId === "string" && ids.has(value.activeId))) &&
    (value.draftEverestId === undefined ||
      (typeof value.draftEverestId === "string" &&
        ids.has(value.draftEverestId)))
  );
}

export function isStudySnapshot(value: unknown) {
  return (
    isEverestAccount(value) ||
    (isRecord(value) &&
      !("everestyVersion" in value) &&
      Array.isArray(value.topics))
  );
}
