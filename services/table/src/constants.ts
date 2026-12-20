import type { ColumnType, Permission, StateKey, TableSlices } from "./types";

export const TABLE_DEFAULT_LOCALE = "en-US";
export const TABLE_DEFAULT_CURRENCY = "USD";
export const TABLE_DEFAULT_TIME_ZONE = "UTC";

/**
 * What each permission is where the config's `permissions` do not say:
 * every one is granted, so a permission is set to take something away.
 */
export const TABLE_DEFAULT_PERMISSIONS: Record<Permission, boolean> = {
  search: true,
  sort: true,
  multiSort: true,
  select: true,
  actions: true,
  bulkActions: true,
  hide: true,
  reorder: true,
  resize: true,
  pin: true,
  pageSize: true,
  refresh: true,
};

/**
 * The slices of the TanStack table the container holds, by name.
 */
export const TABLE_SLICES: Record<keyof TableSlices, null> = {
  pagination: null,
  sorting: null,
  rowSelection: null,
  columnOrder: null,
  columnPinning: null,
  columnVisibility: null,
  columnSizing: null,
};

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const TABLE_STATE_FIELDS: Record<StateKey, null> = {
  ...TABLE_SLICES,
  data: null,
  rowCount: null,
  loading: null,
  initialized: null,
  clauses: null,
  draft: null,
  suggest: null,
  interval: null,
  since: null,
  syncing: null,
};

/** The kind a build tells a table dataset by. */
export const TABLE_DATASET_KIND = "table";

/** The version of the bundle's form. A bundle of another is not opened. */
export const TABLE_DATASET_VERSION = 1;

/**
 * The matcher of `@zoobzio/search` a dataset compares a column's values
 * by, for each type of column: what gives the column's operators their
 * meaning, and the order it sorts in. A column of no type is matched as
 * `text`. A type with none is not searched, and does not sort.
 */
export const TABLE_DATASET_MATCHES: Record<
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
