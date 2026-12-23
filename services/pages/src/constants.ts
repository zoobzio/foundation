import type { StateKey } from "./types";

/**
 * The region a framed kind draws before its own: a list of blocks across
 * the top of the page, whatever the kind lays out under it.
 */
export const PAGES_FRAME_HEADER = "header";

/** The region a framed kind draws after its own. */
export const PAGES_FRAME_FOOTER = "footer";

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
