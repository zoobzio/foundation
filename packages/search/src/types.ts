import type { AsPlainObject } from "minisearch";

/**
 * How a field is matched: the matcher that gives the field's operators
 * their meaning. `text` compares words, case and accents aside; `number`
 * compares amounts; `date` compares days, `YYYY-MM-DD`, as they read in
 * the index's time zone; `datetime` compares days as `date` does, and
 * holds the time of each value, so a sort orders by the instant; `path`
 * compares places in a tree, folder by folder and to the letter, so a
 * filter keeps what is in a folder, or anywhere under it.
 */
export type Match = "text" | "number" | "date" | "datetime" | "path";

/** One value of a field, as it is read off a record. */
export type Value = string | number;

/**
 * A field of an index: how it is read off a record, and matched. `read`
 * runs as the index is built: what it gives is held in the index. A
 * record may have one value, many, or none; a filter keeps a record where
 * any of them matches.
 *
 * A `path` field reads otherwise: a record is in one place, so what
 * `read` gives is one path, the folders from the root down as a list, or
 * written as `pathOf` writes them, `media/logos`. An empty one is the
 * root, and a record with none is nowhere in the tree.
 *
 * - `match`: the matcher. Defaults to `text`.
 * - `operators`: the matcher's operators the field offers, by name. A
 *   field with none is filtered by the matcher's default.
 */
export type Field<R> = {
  match?: Match;
  read: (record: R) => Value | readonly Value[] | null | undefined;
  operators?: readonly string[];
  defaultOperator?: string;
};

/** The words of a record the free text is looked for in. */
export type Words<R> = (
  record: R,
) => string | readonly (string | null | undefined)[] | null | undefined;

/**
 * How records are indexed: the words of each the free text is looked for
 * in, none without `text`, and the fields a filter names. The zone is the
 * one a `date` field's days are days of and a `datetime` field's times
 * are read in, and the locale the one a `text` field's values are sorted
 * in.
 *
 * `stopWords` are the words too common to tell one record from another:
 * they are left out of the index, and of what is asked of it. Without
 * them an index of an English locale leaves out English's, and one of
 * another locale none; `false` leaves none out.
 */
export type Definition<R> = {
  text?: Words<R>;
  stopWords?: readonly string[] | false;
  fields?: Record<string, Field<R>>;
  timeZone?: string;
  locale?: string;
};

/**
 * A field as an index holds it: its matcher, the operators it offers,
 * every value its records hold, each once and in order, and for each
 * record, by its place, the places of its values among them.
 */
export type IndexField = {
  match: Match;
  operators?: string[];
  defaultOperator?: string;
  values: Value[];
  rows: number[][];
};

/**
 * Records as they were indexed: plain JSON. `size` is how many there
 * were; a record is known by its place among them. `engine` is the index
 * of their words, `null` where the definition named none, and `stops`
 * the words it was built without, as they are compared.
 */
export type Index = {
  version: number;
  size: number;
  engine: AsPlainObject | null;
  stops: string[];
  fields: Record<string, IndexField>;
};

/**
 * A field filter: the field's key, its value, and the operator of a field
 * that offers some. The shape of a filter of `@zoobzio/query`.
 */
export type Filter = {
  key: string;
  op?: string;
  value: string;
};

/**
 * What a search is asked: the free text, and the field filters. Every
 * term of the text must be found, and every filter must pass.
 */
export type Params = {
  text?: string;
  filters?: readonly Filter[];
};

/**
 * A sort by a field: the field's key, and the direction, `asc` without
 * one. A record is sorted by its value of the field, as the field's
 * matcher orders values: a `text` field in the index's locale, a `number`
 * by amount, a `date` by day, a `datetime` by instant. A record of many
 * values is sorted by its least going up and its greatest going down,
 * and one of none comes last either way.
 */
export type Sort = {
  key: string;
  direction?: "asc" | "desc";
};

/**
 * How the records found are ordered: by their `position` among the
 * records, the default; by `rank`, the best match of the free text first,
 * which is their position where there is no text; or by a sort, or
 * several, each breaking the ties of the one before it, and their
 * position breaking the last. A sort by a field the index has none of
 * orders nothing.
 */
export type Order = "position" | "rank" | Sort | readonly Sort[];

/**
 * A folder right under a path that holds what a search found: its own
 * `key`, its `path` from the root, as `pathOf` writes one, and the
 * `count` of the records found in it and under it.
 */
export type Folder = {
  key: string;
  path: string;
  count: number;
};

/**
 * One branch of a tree, cut from what a search found: the `records`
 * found in the folder itself, in the order they were found, and the
 * `folders` right under it that hold the rest, in the order the field
 * holds them.
 */
export type Listing = {
  records: number[];
  folders: Folder[];
};

/**
 * An index opened to be searched.
 *
 * - `size`: how many records it holds.
 * - `text`: whether the free text is looked for in them.
 * - `fields`: each field's matcher and operators, by key.
 * - `search`: the places of the records the text and the filters leave.
 *   A filter the index cannot read, an unknown field, an operator its
 *   matcher has none of, a value that is no number or no day, leaves
 *   none, and so does a text where the index holds no words.
 * - `values`: every value the records hold of a field, each once, in
 *   order: what a value stage suggests.
 * - `branch`: one branch of the tree of a `path` field, cut from what a
 *   search found: of the records handed it, the ones in the folder at a
 *   path, and the folders right under it that the rest are in or under.
 *   It searches nothing, so every branch of one search is cut from one
 *   answer. Empty for a field that is no `path`.
 */
export type Search = {
  readonly index: Index;
  readonly size: number;
  readonly text: boolean;
  readonly fields: Record<
    string,
    Pick<IndexField, "match" | "operators" | "defaultOperator">
  >;
  search(params?: Params, order?: Order): number[];
  values(key: string): Value[];
  branch(
    key: string,
    path: string | readonly string[],
    records: readonly number[],
  ): Listing;
};
