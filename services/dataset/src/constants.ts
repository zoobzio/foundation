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

/** The zone and the locale a dataset is read in where its definition names none. */
export const DATASET_DEFAULT_TIME_ZONE = "UTC";
export const DATASET_DEFAULT_LOCALE = "en-US";

/**
 * A records dataset, as a dataset service is told of one: the kind a
 * build tells it by, and the version of its form.
 */
export const RECORDS_DATASET = { kind: "records", version: 1 } as const;

/** A directory dataset, as a dataset service is told of one. */
export const DIRECTORY_DATASET = { kind: "directory", version: 1 } as const;

/** A series dataset, as a dataset service is told of one. */
export const SERIES_DATASET = { kind: "series", version: 1 } as const;

/** The properties a series reads a record by where its definition names none. */
export const SERIES_DEFAULT_KEY = "id";
export const SERIES_DEFAULT_AT = "at";
