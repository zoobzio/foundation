import type { ColumnType, SortDirection, StateKey } from "./types";

/** Default file sort direction. */
export const EXPLORER_DEFAULT_SORT_DIRECTION: SortDirection = "asc";

/** The id of the root: the branch above every folder. */
export const EXPLORER_ROOT_ID = "";

/** What stands between the folder keys of an id. */
export const EXPLORER_PATH_SEPARATOR = "/";

/** What stands between a folder's id and a file's key in a file node's key. */
export const EXPLORER_FILE_SEPARATOR = "#";

/** The locale cells format in when the config names none. */
export const EXPLORER_DEFAULT_LOCALE = "en-US";

/** The currency code currency cells format in when the config names none. */
export const EXPLORER_DEFAULT_CURRENCY = "USD";

/** The IANA time zone date cells format in when the config names none. */
export const EXPLORER_DEFAULT_TIME_ZONE = "UTC";

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const EXPLORER_STATE_FIELDS: Record<StateKey, null> = {
  branches: null,
  loading: null,
  initialized: null,
  pending: null,
  expanded: null,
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

/** The kind a build tells an explorer dataset by. */
export const EXPLORER_DATASET_KIND = "explorer";

/** The version of the bundle's form. A bundle of another is not opened. */
export const EXPLORER_DATASET_VERSION = 1;

/**
 * The matcher of `@zoobzio/search` a dataset compares a column's values
 * by, for each type of column: what gives the column's operators their
 * meaning, and the order it sorts in. A column of no type is matched as
 * `text`. A type with none is not searched, and does not sort.
 */
export const EXPLORER_DATASET_MATCHES: Record<
  ColumnType,
  "text" | "number" | "date" | "datetime" | null
> = {
  text: "text",
  enum: "text",
  boolean: "text",
  url: "text",
  number: "number",
  currency: "number",
  filesize: "number",
  date: "date",
  datetime: "datetime",
  image: null,
  action: null,
};
