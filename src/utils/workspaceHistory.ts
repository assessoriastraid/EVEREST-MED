import type { ActiveTab } from "../types";

export type PillarsPanel = "import" | "chart";

type WorkspaceLocation = {
  tab: ActiveTab;
  topicId: string | null;
  panel?: PillarsPanel;
};

type Navigation =
  | { type: "open"; tab: ActiveTab; topicId?: string | null }
  | { type: "open-pillar-panel"; panel: PillarsPanel }
  | { type: "back" };

export const initialWorkspaceHistory: WorkspaceLocation[] = [
  { tab: "dashboard", topicId: null },
];

export function workspaceHistory(
  history: WorkspaceLocation[],
  action: Navigation,
): WorkspaceLocation[] {
  if (action.type === "back")
    return history.length > 1 ? history.slice(0, -1) : history;

  const current = history[history.length - 1];
  if (action.type === "open-pillar-panel") {
    if (current.tab !== "pillars" || current.panel === action.panel) return history;
    return [...history, { ...current, panel: action.panel }];
  }

  const topicId = action.topicId === undefined ? current.topicId : action.topicId;
  if (current.tab === action.tab && current.topicId === topicId) return history;
  return [...history, { tab: action.tab, topicId }];
}
