import type { ActiveTab } from "../types";

type WorkspaceLocation = { tab: ActiveTab; topicId: string | null };

type WorkspaceHistory = {
  entries: WorkspaceLocation[];
  index: number;
};

type Navigation =
  | { type: "open"; tab: ActiveTab; topicId?: string }
  | { type: "back" | "forward" };

export const initialWorkspaceHistory: WorkspaceHistory = {
  entries: [{ tab: "dashboard", topicId: null }],
  index: 0,
};

export function workspaceHistory(
  history: WorkspaceHistory,
  action: Navigation,
): WorkspaceHistory {
  const { entries, index } = history;
  if (action.type === "open") {
    const current = entries[index];
    const topicId = action.topicId ?? current.topicId;
    if (current.tab === action.tab && current.topicId === topicId) return history;

    return {
      entries: [...entries.slice(0, index + 1), { tab: action.tab, topicId }],
      index: index + 1,
    };
  }

  const next = index + (action.type === "back" ? -1 : 1);
  return next < 0 || next >= entries.length ? history : { entries, index: next };
}
