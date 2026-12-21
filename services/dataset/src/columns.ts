import type { Column, Field } from "./types";
import type { Words } from "@zoobzio/search";

import { DATASET_MATCHES } from "./constants";

/** One value of a column, as a search holds it. */
type Held = string | number;

/** The value of a property of a record, by the property's name. */
export const valueOf = (record: unknown, property: string): unknown =>
  record !== null && typeof record === "object"
    ? Object.entries(record).find(([name]) => name === property)?.[1]
    : undefined;

/**
 * A value of a record as a search holds it: text and a number as they
 * are, a boolean and a `Date` as the text of one, and nothing for the
 * rest.
 */
const held = (value: unknown): Held | null =>
  typeof value === "string" || typeof value === "number"
    ? value
    : typeof value === "boolean"
      ? String(value)
      : value instanceof Date
        ? value.toISOString()
        : null;

/** What a column holds of a record where it names no `read`: the property. */
const propertyOf =
  (property: string) =>
  (record: unknown): Held | Held[] | null => {
    const value = valueOf(record, property);
    return Array.isArray(value)
      ? value.map(held).filter((one): one is Held => one !== null)
      : held(value);
  };

/**
 * Reads the columns of a service as a dataset is searched by them: the
 * `fields` of its definition, and the `words` the free text is looked
 * for in where the definition names none.
 *
 * Each column that is `indexed` is a field, matched as its type is, see
 * `DATASET_MATCHES`: `text` for a column of no type, and none for a type
 * with no matcher, which is no field. A column reads the property it is
 * keyed by where it names no `read`. The words of a record are what its
 * columns of text hold, and its columns of no type.
 */
export const columnsOf = <R>(
  columns: readonly Column<R>[],
): { fields: Record<string, Field<R>>; words: Words<R> } => {
  const fields: Record<string, Field<R>> = {};
  for (const column of columns) {
    const match =
      column.indexed === false ? null : DATASET_MATCHES[column.type ?? "text"];
    if (match === null) continue;
    const { key, label, read, operators, defaultOperator, values } = column;
    fields[key] = {
      label,
      match,
      read: read ?? propertyOf(key),
      ...(operators !== undefined && { operators }),
      ...(defaultOperator !== undefined && { defaultOperator }),
      ...(values !== undefined && { values }),
    };
  }

  const worded = columns
    .filter(({ type }) => (type ?? "text") === "text")
    .map(({ key, read }) => read ?? propertyOf(key));
  const words = (record: R) =>
    worded
      .flatMap((read) => [read(record)].flat())
      .filter((word) => word != null)
      .map((word) => String(word));

  return { fields, words };
};
