import type { ColumnType, StateKey } from "./types";
import type { Match } from "@zoobzio/search";

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const DATASET_STATE_FIELDS: Record<StateKey, null> = {
  loading: null,
  initialized: null,
  built: null,
  error: null,
};

/**
 * The key a dataset's path is indexed under: what a filter by it names.
 * A dataset with a path has no field of the key.
 */
export const DATASET_PATH = "path";

/**
 * The matcher of `@zoobzio/search` a dataset compares a column's values
 * by, for each type of column: what gives the column's operators their
 * meaning, and the order it sorts in. A column of no type is matched as
 * `text`. A type with none is not searched, and does not sort.
 */
export const DATASET_MATCHES: Record<
  ColumnType,
  Exclude<Match, "path"> | null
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
