import type { Described, Field, IndexField, Value } from "./types";

import {
  SEARCH_OPERATORS,
  SEARCH_STOP_WORDS,
  SEARCH_STOP_WORDS_LANGUAGE,
} from "./constants";
import { chronological, fold, hold, pathOf, walked } from "./match";

const quoted = (names: readonly string[]): string =>
  names.map((name) => `"${name}"`).join(", ");

/** A field as a search tells of it. Throws where it is misdefined. */
export const describe = <R>(key: string, field: Field<R>): Described => {
  const match = field.match ?? "text";
  const known = SEARCH_OPERATORS[match];
  if (known === undefined)
    throw new Error(`Search field "${key}" names no matcher: ${String(match)}`);
  const unknown = (field.operators ?? []).filter((op) => !known.includes(op));
  if (unknown.length)
    throw new Error(
      `Search field "${key}" is matched as ${match}, which has no operator ${quoted(unknown)}: it has ${quoted(known)}`,
    );
  const { operators, defaultOperator } = field;
  if (defaultOperator !== undefined && !operators?.includes(defaultOperator))
    throw new Error(
      `Search field "${key}" defaults to an operator it does not offer: "${defaultOperator}"`,
    );
  return {
    match,
    ...(operators?.length && { operators: [...operators] }),
    ...(defaultOperator !== undefined && { defaultOperator }),
  };
};

/**
 * What a record holds of a field: each value as its matcher holds one,
 * and none for a value it cannot read.
 */
export const heldOf = <R>(
  { match }: Described,
  field: Field<R>,
  record: R,
  zone: string,
): Value[] => {
  const value = field.read(record);
  // A path is one value, though it be read as a list of folders.
  const read =
    match === "path" && value != null && typeof value === "object"
      ? pathOf(value.map(String))
      : value;
  return [read]
    .flat()
    .filter((one): one is Value => one != null)
    .map((one) => hold(match, one, zone))
    .filter((one): one is Value => one !== null);
};

/**
 * A field as it is held, over what each record holds of it, in the
 * records' order: every value once, in the order a visitor reads them
 * in, and for each record the places of its values among them.
 */
export const gather = (
  described: Described,
  column: readonly (readonly Value[])[],
  zone: string,
  collator: Intl.Collator,
): IndexField => {
  const { match } = described;
  const unique = [...new Set(column.flat())];
  const values =
    match === "datetime"
      ? chronological(unique.map(String), zone)
      : match === "path"
        ? walked(unique.map(String), collator)
        : unique.sort((a, b) =>
            typeof a === "number" && typeof b === "number"
              ? a - b
              : match === "text"
                ? collator.compare(String(a), String(b))
                : String(a) < String(b)
                  ? -1
                  : 1,
          );
  const places = new Map(values.map((value, place) => [value, place]));
  return {
    ...described,
    values,
    rows: column.map((held) => [
      ...new Set(held.map((value) => places.get(value) ?? -1)),
    ]),
  };
};

/**
 * The words a search leaves out, as they are compared, each once: the
 * config's, or English's where the search reads English.
 */
export const stopsOf = (
  stopWords: readonly string[] | false | undefined,
  locale: string,
): string[] => {
  const english =
    new Intl.Locale(locale).language === SEARCH_STOP_WORDS_LANGUAGE;
  return [
    ...new Set(
      (stopWords === false
        ? []
        : (stopWords ?? (english ? SEARCH_STOP_WORDS : []))
      )
        .map(fold)
        .filter(Boolean),
    ),
  ];
};
