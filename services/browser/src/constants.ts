import type { SortDirection, StateKey } from "./types";

/** Default file sort direction. */
export const BROWSER_DEFAULT_SORT_DIRECTION: SortDirection = "asc";

/** The key of the root crumb: the trail's first entry, above every folder. */
export const BROWSER_ROOT_KEY = "";

/** The label of the root crumb when the config names none. */
export const BROWSER_DEFAULT_ROOT_LABEL = "Home";

/** The locale cells format in when the config names none. */
export const BROWSER_DEFAULT_LOCALE = "en-US";

/** The currency code currency cells format in when the config names none. */
export const BROWSER_DEFAULT_CURRENCY = "USD";

/** The IANA time zone date cells format in when the config names none. */
export const BROWSER_DEFAULT_TIME_ZONE = "UTC";

/** The kind a build tells a browser dataset by. */
export const BROWSER_DATASET_KIND = "browser";

/** The version of the bundle's form. A bundle of another is not opened. */
export const BROWSER_DATASET_VERSION = 1;

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const BROWSER_STATE_FIELDS: Record<StateKey, null> = {
  folders: null,
  files: null,
  loading: null,
  initialized: null,
  path: null,
  sortField: null,
  sortDirection: null,
  selected: null,
  selectedFolders: null,
  clauses: null,
  draft: null,
  suggest: null,
  interval: null,
  since: null,
  syncing: null,
};
