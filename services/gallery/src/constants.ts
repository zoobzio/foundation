import type { SortDirection, StateKey } from "./types";

export const GALLERY_DEFAULT_KEY = "id";
export const GALLERY_DEFAULT_PAGE_SIZE = 10;
export const GALLERY_DEFAULT_SORT_DIRECTION: SortDirection = "asc";
export const GALLERY_DEFAULT_LOCALE = "en-US";
export const GALLERY_DEFAULT_CURRENCY = "USD";
export const GALLERY_DEFAULT_TIME_ZONE = "UTC";

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const GALLERY_STATE_FIELDS: Record<StateKey, null> = {
  records: null,
  rowCount: null,
  pages: null,
  loading: null,
  appending: null,
  initialized: null,
  sortField: null,
  sortDirection: null,
  clauses: null,
  draft: null,
  suggest: null,
  interval: null,
  since: null,
  syncing: null,
};
