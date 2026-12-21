import type { Text } from "@zoobzio/kit";
import type { Field as QueryField, Literal } from "@zoobzio/query";
import type {
  Field as SearchField,
  Index,
  Search,
  Words,
} from "@zoobzio/search";

/**
 * A field as a dataset defines one: a field of the query, and how a
 * search reads it off a record. All of it is read as the dataset is
 * built, never in a browser.
 *
 * - `label`: what the query calls the field.
 * - `read`: the field's value of a record: one, many, or none.
 * - `match`: the matcher that gives its operators their meaning, `text`,
 *   `number`, `date`, `datetime`, or `path`. Defaults to `text`.
 * - `operators`, `defaultOperator`: the ones the field offers, of its
 *   matcher's.
 * - `values`: what the query's value stage suggests. By default a `text`
 *   or a `path` field suggests every value the records hold, and a `date` or
 *   `datetime` field days; `false` leaves the value free entry, and a
 *   list is suggested as given.
 */
export type Field<R> = SearchField<R> & {
  label: Text;
  values?: boolean | readonly string[];
};

/**
 * Where a record is in a tree: its folders from the root down, as a list
 * or written as `@zoobzio/search`'s `pathOf` writes them, `media/logos`.
 * An empty one is the root, and a record with none is nowhere in the
 * tree.
 */
export type Trail<R> = (
  record: R,
) => string | readonly string[] | null | undefined;

/**
 * The tree a dataset's records are in: how a record's place is read, and,
 * with a `label`, a field of the query by that name, so a visitor
 * filters by folder. With no label the index holds the tree all the
 * same, for the service to ask, and the query offers nothing of it. The
 * rest is a field's, of the `path` matcher: `in` and `under`.
 */
export type Path<R> =
  | Trail<R>
  | {
      read: Trail<R>;
      label?: Text;
      operators?: readonly string[];
      defaultOperator?: string;
      values?: boolean | readonly string[];
    };

/**
 * The part of a dataset's definition that says how it is searched, which
 * a service's own definition carries among its members.
 *
 * - `search`: the words of a record the free text is looked for in. The
 *   service names the default; `false` leaves the dataset with no free
 *   text.
 * - `stopWords`: the words too common to tell one record from another,
 *   left out of the search: English's for an English locale, by default,
 *   and none for another; `false` leaves none out.
 * - `fields`: the fields the query filters on, keyed by the identity a
 *   filter carries.
 * - `path`: where each record is in a tree, for a dataset of records in
 *   folders. It is indexed under `DATASET_PATH`, as a field of the
 *   `path` matcher.
 */
export type Searching<R> = {
  search?: false | Words<R>;
  stopWords?: readonly string[] | false;
  fields?: Record<string, Field<R>>;
  path?: Path<R>;
};

/**
 * What a bundle holds of a field beside the index, as plain JSON: what
 * the query calls it, and what its value stage suggests where the
 * definition said: a list, or, as `free`, nothing.
 */
export type Label = {
  label: Text;
  values?: string[];
  free?: boolean;
};

/**
 * What every built dataset holds, whatever its kind, as plain JSON: the
 * kind a build tells its datasets apart by, the version of the kind's
 * form, the instant it was built at, what the query calls each field,
 * and the index a search of the records is answered from. A service's
 * bundle is this and its own: the records, and its config.
 */
export type Bundle<K extends string = string> = {
  kind: K;
  version: number;
  built: string;
  fields: Record<string, Label>;
  index: Index;
};

/**
 * What a service tells the build of a dataset: its kind and the version
 * of its form, the words the free text is looked for in where the
 * definition names none, the zone and the locale the records are read
 * in, and the clock the bundle is stamped by.
 */
export type BuildOptions<R, K extends string> = {
  kind: K;
  version: number;
  words: Words<R>;
  timeZone: string;
  locale: string;
  now?: () => Date;
};

/**
 * What a service tells the opening of a dataset: the kind and the
 * version it reads, the zone a date field's days are suggested in, and
 * the clock today is read from.
 */
export type OpenOptions<K extends string> = {
  kind: K;
  version: number;
  timeZone: string;
  now?: () => Date;
};

/**
 * The part of a service's config an open dataset answers for: the
 * query's fields, none where the dataset has none; no literal where it
 * holds no words, so the query takes no free text; and whether there is
 * anything to search by.
 */
export type Query = {
  fields?: Record<string, QueryField>;
  literals?: Record<string, Literal>;
  searchable: boolean;
};

/**
 * A dataset as it is opened: the index a search is asked of, and the
 * query's config over it.
 */
export type Opened = {
  index: Search;
  query: Query;
};
