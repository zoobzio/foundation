import type { Doc } from "./engine";
import type { Definition, Field, Index, IndexField, Value } from "./types";

import MiniSearch from "minisearch";
import {
  SEARCH_DEFAULT_LOCALE,
  SEARCH_DEFAULT_TIME_ZONE,
  SEARCH_OPERATORS,
  SEARCH_STOP_WORDS,
  SEARCH_STOP_WORDS_LANGUAGE,
  SEARCH_VERSION,
} from "./constants";
import { engineOptions } from "./engine";
import { chronological, fold, hold, pathOf, walked } from "./match";

const quoted = (names: readonly string[]): string =>
  names.map((name) => `"${name}"`).join(", ");

/** A field as the index holds it, with no values yet. Throws where it is misdefined. */
const describe = <R>(key: string, field: Field<R>): IndexField => {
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
    values: [],
    rows: [],
  };
};

/**
 * Indexes records: reads the words of each into an index of terms, and
 * each field off each into the values the field holds. The index is plain
 * JSON, and holds nothing of the definition's functions: what they gave
 * is in it. A record is known by its place among the records, so the
 * index is searched beside them, in the same order.
 *
 * The words too common to tell one record from another are left out of
 * the index of terms: see `Definition`'s `stopWords`.
 *
 * Throws where a field names a matcher there is none of, an operator its
 * matcher has none of, or a default operator it does not offer.
 */
export const buildIndex = <R>(
  records: readonly R[],
  definition: Definition<R> = {},
): Index => {
  const zone = definition.timeZone ?? SEARCH_DEFAULT_TIME_ZONE;
  const collator = new Intl.Collator(
    definition.locale ?? SEARCH_DEFAULT_LOCALE,
    { numeric: true },
  );

  const fields: Record<string, IndexField> = {};
  for (const [key, field] of Object.entries(definition.fields ?? {})) {
    const held = describe(key, field);
    // A path is one value, though it be read as a list of folders.
    const read = (record: R) => {
      const value = field.read(record);
      return held.match === "path" && value != null && typeof value === "object"
        ? pathOf(value.map(String))
        : value;
    };
    const column = records.map((record) =>
      [read(record)]
        .flat()
        .filter((value): value is Value => value != null)
        .map((value) => hold(held.match, value, zone))
        .filter((value): value is Value => value !== null),
    );
    // Every value once, in the order a visitor reads them in.
    const unique = [...new Set(column.flat())];
    held.values =
      held.match === "datetime"
        ? chronological(unique.map(String), zone)
        : held.match === "path"
          ? walked(unique.map(String), collator)
          : unique.sort((a, b) =>
              typeof a === "number" && typeof b === "number"
                ? a - b
                : held.match === "text"
                  ? collator.compare(String(a), String(b))
                  : String(a) < String(b)
                    ? -1
                    : 1,
            );
    const places = new Map(held.values.map((value, place) => [value, place]));
    held.rows = column.map((values) => [
      ...new Set(values.map((value) => places.get(value) ?? -1)),
    ]);
    fields[key] = held;
  }

  // The words left out: the definition's, or English's where the index
  // reads English. Held as they are compared, each once.
  const locale = definition.locale ?? SEARCH_DEFAULT_LOCALE;
  const english =
    new Intl.Locale(locale).language === SEARCH_STOP_WORDS_LANGUAGE;
  const stops = [
    ...new Set(
      (definition.stopWords === false
        ? []
        : (definition.stopWords ?? (english ? SEARCH_STOP_WORDS : []))
      )
        .map(fold)
        .filter(Boolean),
    ),
  ];

  let engine: Index["engine"] = null;
  const { text } = definition;
  if (text) {
    const index = new MiniSearch<Doc>(engineOptions(new Set(stops)));
    index.addAll(
      records.map((record, id) => ({
        id,
        text: [text(record)]
          .flat()
          .filter((words): words is string => typeof words === "string")
          .join("\n"),
      })),
    );
    engine = index.toJSON();
  }

  return {
    version: SEARCH_VERSION,
    size: records.length,
    engine,
    stops,
    fields,
  };
};
