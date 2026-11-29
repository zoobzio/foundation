import type { ExplorerEmits } from "../types/components/explorer";

/** The service events the explorer relays as emits. Each is a declared emit. */
export const EXPLORER_EVENTS = [
  "updated",
  "toggled",
  "filtered",
] as const satisfies readonly (keyof ExplorerEmits<unknown>)[];

export const EXPLORER_REFRESH_LABEL = "Refresh";
export const EXPLORER_SORT_LABEL = "Sort";
export const EXPLORER_ACTIONS_LABEL = "Actions";
export const EXPLORER_EMPTY_TEXT = "Nothing here";
export const EXPLORER_NO_MATCHES_TEXT = "No matches";
export const EXPLORER_CLEAR_SELECTION_LABEL = "Clear";

export const EXPLORER_SEARCH_PLACEHOLDER = "Search...";
