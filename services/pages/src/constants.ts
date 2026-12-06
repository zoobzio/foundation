import type { StateKey } from "./types";

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const PAGES_STATE_FIELDS: Record<StateKey, null> = {
  tree: null,
  page: null,
  draft: null,
  unread: null,
  conflict: null,
  loading: null,
  opening: null,
  saving: null,
  initialized: null,
};
