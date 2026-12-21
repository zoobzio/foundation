import type { Doc } from "./engine";
import type {
  Filter,
  Folder,
  Index,
  IndexField,
  Order,
  Search,
  Sort,
  Value,
} from "./types";

import MiniSearch from "minisearch";
import {
  SEARCH_DEFAULT_OPERATORS,
  SEARCH_OPERATORS,
  SEARCH_SORT_WALK,
  SEARCH_VERSION,
} from "./constants";
import {
  ENGINE_ASKED,
  ENGINE_SEARCH,
  ENGINE_SEARCH_BEGINNING,
  engineOptions,
  termsOf,
} from "./engine";
import { dayOf, fold, pathOf, term, trailOf } from "./match";

/**
 * A field as it is searched: its values as they are compared, text
 * folded and a time as its day, and under each, by its place, the places
 * of the records that hold it, in order.
 */
type Column = {
  compared: Value[];
  records: number[][];
};

/** A field's column, read off the index. */
const columnOf = (field: IndexField): Column => {
  const records: number[][] = field.values.map(() => []);
  field.rows.forEach((row, record) => {
    for (const place of row) records[place]?.push(record);
  });
  return {
    compared:
      field.match === "text"
        ? field.values.map((value) => fold(String(value)))
        : field.match === "datetime"
          ? field.values.map((value) => dayOf(String(value)))
          : field.values,
    records,
  };
};

/**
 * The first place of sorted values at or past a value, or past it alone:
 * the end where there is none.
 */
const bound = (values: Value[], wanted: Value, past: boolean): number => {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    const value = values[mid];
    if (value !== undefined && (past ? value <= wanted : value < wanted))
      low = mid + 1;
    else high = mid;
  }
  return low;
};

/**
 * The places of a column's values an operator keeps. A `text` column is
 * walked, value by value, never record by record, and so is a `path`
 * column, whose values are the folders that hold a record; the values of
 * the rest are in order, and are cut at the value wanted.
 */
const places = (
  { compared }: Column,
  match: IndexField["match"],
  op: string,
  wanted: Value,
): number[] => {
  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
  if (match === "path") {
    // A path begins with the path of every folder above it.
    const at = String(wanted);
    const below = at === "" ? "" : `${at}/`;
    return compared.flatMap((value, place) =>
      value === at || (op !== "in" && String(value).startsWith(below))
        ? [place]
        : [],
    );
  }
  if (match === "text") {
    const keep =
      op === "contains"
        ? (value: Value) => String(value).includes(String(wanted))
        : (value: Value) => value === wanted;
    return compared.flatMap((value, place) => (keep(value) ? [place] : []));
  }
  switch (op) {
    case "over":
    case "after":
      return range(bound(compared, wanted, true), compared.length);
    case "under":
    case "before":
      return range(0, bound(compared, wanted, false));
    default:
      return range(
        bound(compared, wanted, false),
        bound(compared, wanted, true),
      );
  }
};

/** The sorts an order names, and none for an order that is no sort. */
const sortsOf = (order: Order): readonly Sort[] =>
  typeof order === "string" ? [] : "key" in order ? [order] : order;

/**
 * Opens an index to be searched. The index of the words is loaded as it
 * was built, and each field's column is read the first time a filter
 * names it, so opening costs nothing of a field no one filters on.
 *
 * A search costs what it finds, not what the index holds: the terms of
 * the text are looked up, but for the words the index was built without, each filter reads the records under the values
 * it keeps, and what they have in common is the answer. Only a search
 * that asks nothing, or `is not` alone, walks the records. A sort orders
 * the records found by what each holds of a field, read once a field.
 *
 * Throws for an index of another version.
 */
export const openIndex = (index: Index): Search => {
  if (index.version !== SEARCH_VERSION)
    throw new Error(
      `A search index of version ${String(index.version)} is not read: rebuild it for version ${SEARCH_VERSION}`,
    );

  // The loader the library's own `loadJSON` parses a string for: the
  // index is parsed already, with the file it came in.
  const stops = new Set(index.stops);
  const engine = index.engine
    ? MiniSearch.loadJS<Doc>(index.engine, engineOptions(stops))
    : null;

  const columns = new Map<string, Column>();
  const column = (key: string, field: IndexField): Column => {
    let held = columns.get(key);
    if (!held) {
      held = columnOf(field);
      columns.set(key, held);
    }
    return held;
  };

  /**
   * What each record is sorted by, under a field and a direction: the
   * place of its least value going up, of its greatest going down, with
   * the sign turned so that less is always first, and past every place
   * for a record of no value. Read the first time a sort names it.
   */
  const ranks = new Map<string, Float64Array>();
  const rankOf = (sort: Sort): Float64Array | null => {
    const field = index.fields[sort.key];
    if (!field) return null;
    const down = sort.direction === "desc";
    const name = `${down ? "-" : "+"}${sort.key}`;
    let held = ranks.get(name);
    if (!held) {
      held = new Float64Array(index.size).fill(Number.POSITIVE_INFINITY);
      for (const [record, row] of field.rows.entries()) {
        if (!row.length) continue;
        held[record] = down ? -Math.max(...row) : Math.min(...row);
      }
      ranks.set(name, held);
    }
    return held;
  };

  /** Every record in the order some sorts give, kept under the sorts. */
  const walks = new Map<string, number[]>();

  /**
   * Records in the order sorts give. A few are sorted as they are; many
   * are picked out of every record in that order, which is kept, so a
   * table paged through unfiltered is sorted once.
   */
  const sorted = (records: number[], sorts: readonly Sort[]): number[] => {
    const keys = sorts
      .map((sort) => rankOf(sort))
      .filter((rank): rank is Float64Array => rank !== null);
    if (!keys.length) return records;
    const compare = (a: number, b: number): number => {
      for (const key of keys) {
        const by = (key[a] ?? 0) - (key[b] ?? 0);
        // Two records of no value differ by nothing, not by NaN.
        if (by !== 0 && !Number.isNaN(by)) return by;
      }
      return a - b;
    };
    if (records.length * SEARCH_SORT_WALK < index.size)
      return records.sort(compare);
    const name = JSON.stringify(
      sorts.map((sort) => [sort.key, sort.direction ?? "asc"]),
    );
    let walk = walks.get(name);
    if (!walk) {
      walk = Array.from({ length: index.size }, (_, record) => record).sort(
        compare,
      );
      walks.set(name, walk);
    }
    if (records.length === index.size) return [...walk];
    const found = new Set(records);
    return walk.filter((record) => found.has(record));
  };

  /**
   * The records a filter names, and whether it keeps them or the rest.
   * Nothing for a filter the index cannot read.
   */
  const read = (
    filter: Filter,
  ): { records: Set<number>; keeps: boolean } | null => {
    const field = index.fields[filter.key];
    if (!field) return null;
    const wanted = term(field.match, filter.value);
    if (wanted === null) return null;
    const op =
      filter.op ??
      field.defaultOperator ??
      SEARCH_DEFAULT_OPERATORS[field.match];
    if (!SEARCH_OPERATORS[field.match].includes(op)) return null;
    const held = column(filter.key, field);
    const negated = op === "is not";
    const records = new Set<number>();
    for (const place of places(held, field.match, negated ? "is" : op, wanted))
      for (const record of held.records[place] ?? []) records.add(record);
    return { records, keeps: !negated };
  };

  const opened: Search = {
    index,
    size: index.size,
    text: engine !== null,
    fields: Object.fromEntries(
      Object.entries(index.fields).map(
        ([key, { match, operators, defaultOperator }]) => [
          key,
          {
            match,
            ...(operators && { operators }),
            ...(defaultOperator !== undefined && { defaultOperator }),
          },
        ],
      ),
    ),

    values: (key) => index.fields[key]?.values ?? [],

    search: ({ text = "", filters = [] } = {}, order = "position") => {
      const kept: Set<number>[] = [];
      const dropped: Set<number>[] = [];
      for (const filter of filters) {
        const found = read(filter);
        if (!found) return [];
        (found.keeps ? kept : dropped).push(found.records);
      }

      // The records the text finds, the best match first.
      // A stop word is not in the index, and is not asked for. A text of
      // nothing else asks for its last, as the beginning of a word.
      let ranked: number[] | null = null;
      const terms = termsOf(text);
      const told = terms.filter((word) => !stops.has(word));
      const asked = told.length ? told : terms.slice(-1);
      if (asked.length) {
        if (!engine) return [];
        ranked = engine
          .search(asked.join(" "), {
            ...(told.length ? ENGINE_SEARCH : ENGINE_SEARCH_BEGINNING),
            ...ENGINE_ASKED,
          })
          .map((result): number => result.id);
      }

      // The fewest candidates first: the rest only take from them.
      kept.sort((a, b) => a.size - b.size);
      const passes = (record: number): boolean =>
        kept.every((records) => records.has(record)) &&
        dropped.every((records) => !records.has(record));

      const sorts = sortsOf(order);
      if (ranked) {
        const found = ranked.filter(passes);
        if (order === "rank") return found;
        found.sort((a, b) => a - b);
        return sorted(found, sorts);
      }
      const [first, ...rest] = kept;
      const candidates = first
        ? [...first]
        : Array.from({ length: index.size }, (_, record) => record);
      return sorted(
        candidates
          .filter(
            (record) =>
              rest.every((records) => records.has(record)) &&
              dropped.every((records) => !records.has(record)),
          )
          .sort((a, b) => a - b),
        sorts,
      );
    },

    branch: (key, path, records) => {
      const field = index.fields[key];
      if (field?.match !== "path") return { records: [], folders: [] };
      const trail =
        typeof path === "string" ? trailOf(path) : trailOf(pathOf(path));
      const at = pathOf(trail);
      const below = at === "" ? "" : `${at}/`;

      // Where each folder held stands to the path: the folder itself,
      // under one of the folders right below it, or elsewhere.
      const stands = field.values.map((value): string | true | null => {
        if (value === at) return true;
        if (!String(value).startsWith(below)) return null;
        return trailOf(String(value))[trail.length] ?? null;
      });

      const here: number[] = [];
      const counts = new Map<string, number>();
      for (const record of records) {
        const stand = stands[field.rows[record]?.[0] ?? -1];
        if (stand === true) here.push(record);
        else if (typeof stand === "string")
          counts.set(stand, (counts.get(stand) ?? 0) + 1);
      }

      // The folders in the order held, each once.
      const folders: Folder[] = [];
      for (const stand of stands) {
        if (typeof stand !== "string") continue;
        const count = counts.get(stand);
        if (count === undefined) continue;
        counts.delete(stand);
        folders.push({ key: stand, path: pathOf([...trail, stand]), count });
      }
      return { records: here, folders };
    },
  };
  return opened;
};
