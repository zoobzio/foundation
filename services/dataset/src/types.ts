import type {
  Change as KitChange,
  ChangeEvents,
  Changers as KitChangers,
  Changes as KitChanges,
  Listener as KitListener,
  Middleware as KitMiddleware,
  Options as KitOptions,
  Text,
} from "@zoobzio/kit";
import type { Field as QueryField, Literal } from "@zoobzio/query";
import type { TreeFolder } from "./tree";
import type {
  Described,
  Field as SearchField,
  Index,
  Key,
  Listing,
  Order,
  Params,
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
 * The type of a column of a service that shows its records in columns:
 * what names the matcher a dataset compares the column's values by, see
 * `DATASET_MATCHES`.
 */
export type ColumnType =
  | "text"
  | "number"
  | "date"
  | "datetime"
  | "boolean"
  | "enum"
  | "currency"
  | "filesize"
  | "url"
  | "image"
  | "action";

/**
 * A column of a service, as a dataset reads one: what `columnsOf` makes a
 * field of the search of.
 *
 * - `key`: the property of a record the column shows, and the key a
 *   filter on it carries.
 * - `label`: what the query calls it.
 * - `type`: names its matcher. `text` without one.
 * - `indexed`: whether it is filtered on or sorted by. One that is
 *   neither is no field of the search. Defaults to `true`.
 * - `read`: its value of a record as the search holds it. The property
 *   itself by default.
 * - `operators`, `defaultOperator`, `values`: a field's.
 */
export type Column<R> = {
  key: string;
  label: Text;
  type?: ColumnType | undefined;
  indexed?: boolean | undefined;
  read?: SearchField<R>["read"] | undefined;
  operators?: readonly string[] | undefined;
  defaultOperator?: string | undefined;
  values?: boolean | readonly string[] | undefined;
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
 * A built dataset, whatever its kind, as plain JSON: the kind a build
 * tells its datasets apart by, the version of the kind's form, the
 * instant it was built at, what the query calls each field, the index a
 * search of the records is answered from, a snapshot of a
 * `@zoobzio/search`, the records in the order they were indexed, and the
 * part of its service's config it fixes for every service that reads it.
 * A record has no key in the index, so a search knows each by its place
 * among the records. A service's bundle is this, and whatever it holds
 * beside.
 */
export type Bundle<K extends string = string, R = unknown, C = unknown> = {
  kind: K;
  version: number;
  built: string;
  fields: Record<string, Label>;
  index: Index;
  config: C;
  records: R[];
};

/**
 * What a service tells the build of a dataset: its kind and the version
 * of its form, the words the free text is looked for in where the
 * definition names none, the zone and the locale the records are read
 * in, the part of its config the bundle carries, and the clock the
 * bundle is stamped by.
 */
export type BuildOptions<R, K extends string, C> = {
  kind: K;
  version: number;
  words: Words<R>;
  timeZone: string;
  locale: string;
  config: C;
  now?: () => Date;
};

/**
 * The part of a service's config a loaded dataset answers for: the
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
 * Config the consumer provides: the kind of dataset the service reads,
 * and the version of the kind's form. A bundle of another is not loaded.
 * Plain data.
 */
export type Config<K extends string = string> = {
  kind: K;
  version: number;
};

/**
 * The state container the service reads and writes. The container can be
 * a plain object or a reactive proxy. The bundle is no part of it: a
 * dataset is large and never written to, so the service holds it beside
 * the container, where no proxy walks it.
 *
 * - `loading`: whether a fetch of the bundle is out.
 * - `initialized`: whether the first fetch was asked for.
 * - `built`: the instant the bundle held was built at. `null` until one
 *   is loaded.
 * - `error`: why the last fetch loaded nothing. `null` where it did, and
 *   while one is out.
 */
export type State = {
  loading: boolean;
  initialized: boolean;
  built: string | null;
  error: string | null;
};

export type StateKey = keyof State;

export type Middleware = KitMiddleware<State>;
export type Options = KitOptions<State>;
export type Changes = KitChanges<State>;
export type Change<K extends StateKey = StateKey> = KitChange<State, K>;
export type Changers = KitChangers<State>;

/**
 * The behavior the consumer supplies: the fetch of the bundle, the file
 * an app serves, say, and the clock a date field reads today from. `B`
 * is the bundle the service reads: its kind's own.
 */
export type Actions<B extends Bundle = Bundle> = {
  fetch: (service: Service<B>) => B | Promise<B>;
  now?: () => Date;
};

/**
 * The events of a dataset service, keyed by name.
 *
 * - `change`: a field of the container was written.
 * - `loaded`: a bundle was loaded. `built` is its instant, `size` how
 *   many records it holds.
 * - `failed`: a fetch threw or rejected, or answered with a bundle of
 *   another kind or version.
 */
export type Events = ChangeEvents<State> & {
  loaded: [event: { id: string; built: string; size: number }];
  failed: [event: { id: string; error: unknown }];
};

export type Event = keyof Events;

export type Listener<E extends Event> = KitListener<Events, E>;

/**
 * The dataset machine: one bundle, loaded once, and what every service
 * that reads it asks of it.
 */
export type Service<B extends Bundle = Bundle> = {
  readonly id: string;
  readonly config: Config<B["kind"]>;

  readonly loading: boolean;
  readonly initialized: boolean;
  readonly built: string | null;
  readonly error: string | null;
  /** Whether a bundle is loaded: there is something to search. */
  readonly ready: boolean;

  /** The bundle held. `null` until one is loaded. */
  readonly bundle: B | null;
  /** The records of the bundle held, in their order. None until one is loaded. */
  readonly records: readonly B["records"][number][];
  /**
   * The search over the bundle held, a `@zoobzio/search` service
   * restored from its index. `null` until one is loaded.
   */
  readonly index: Search | null;
  /**
   * The query's config over the bundle held: each field the bundle
   * labels, with the operators the index holds for it and the values its
   * value stage suggests. Nothing to search by until one is loaded.
   */
  readonly query: Query;

  /**
   * Loads the bundle, once: every call while the fetch is out waits on
   * the same one, and every call after it answers at once. A fetch that
   * failed is asked for again by the next call. Rejects where the fetch
   * does.
   */
  init(): Promise<boolean>;
  /**
   * Fetches the bundle, again where one is held. A fetch that settles
   * after a later one began is dropped. Rejects where the fetch does, and
   * for a bundle of another kind or version.
   */
  fetch(): Promise<void>;
  /**
   * Loads a bundle the consumer was handed, with no fetch. A fetch that
   * is out is dropped. Throws for a bundle of another kind or version.
   */
  load(bundle: B): void;

  /**
   * The places of the records the free text and the filters leave, in
   * the order asked for, as the search answers. The search keeps what it
   * found until another is asked, so the pages, the batches, or the
   * branches of one search are cut from one answer. None until a bundle
   * is loaded.
   */
  search(params?: Params, order?: Order): readonly Key[];
  /** The records at places a search found, in the order given. */
  read(places: readonly Key[]): B["records"][number][];
  /**
   * One branch of the dataset's tree, cut from what a search found: of
   * the places handed it, the ones in the folder at a path, and the
   * folders right under it that the rest are in or under. It searches
   * nothing. Empty for a dataset with no path.
   */
  branch(path: string | readonly string[], found: readonly Key[]): Listing;

  on<E extends Event>(event: E, listener: Listener<E>): () => void;
};

/**
 * A dataset as a service that reads it opens one: the dataset service,
 * and the bundle, the index, and the query's config it held as it was
 * opened.
 */
export type Opened<B extends Bundle = Bundle> = {
  dataset: Service<B>;
  bundle: B;
  index: Search;
  query: Query;
};

/**
 * The head of a built dataset, as plain JSON: all of the bundle but its
 * records and the index of them, and what the index tells of itself,
 * which is whether it holds words, the zone it reads times in, and each
 * field's matcher and operators. It is small where a bundle is not, so an
 * app holds the head of each of its datasets from the start, and a
 * service over one is made, with its columns and its search, before the
 * bundle is loaded, or where it never is.
 */
export type Head<B extends Bundle = Bundle> = Omit<B, "records" | "index"> & {
  text: boolean;
  timeZone: string;
  described: Record<string, Described>;
};

/**
 * A dataset as a service that reads it opens one by its head: the
 * dataset service, which need not have loaded, and the query's config
 * over the head. A field's values are asked of the dataset as they are
 * wanted, so the first of them loads it.
 */
export type OpenedHead<B extends Bundle = Bundle> = {
  dataset: Service<B>;
  head: Head<B>;
  query: Query;
};

/** What opening a bundle may be told: the clock a date field reads today from. */
export type OpenOptions = {
  now?: () => Date;
};

/**
 * What a kind of dataset's `load` is handed: the zone and the locale
 * the records are read in.
 */
export type Context = {
  timeZone: string;
  locale: string;
};

/**
 * What building a dataset of a kind may be told: the clock the bundle is
 * stamped by.
 */
export type KindOptions = {
  now?: () => Date;
};

/**
 * A column of a dataset whose records are shown in columns, as its
 * definition names one: plain data, and how a search reads it off a
 * record. An interface, so a layer may widen it by declaration merging,
 * as it widens a service's own column: what a dataset holds of a column
 * is handed to the service that reads it.
 *
 * - `key`: the property of a record the column shows, and the key a
 *   filter on it carries.
 * - `label`: what the column is called.
 * - `type`: what a cell of it shows, and the matcher the search
 *   compares its values by, see `DATASET_MATCHES`. `text` without one.
 * - `align`: where a cell of it stands.
 * - `sortable`: whether the records sort by it. `sortKey` is what a
 *   sort by it is called, the key without one.
 * - `filterable`: whether the query filters on it. Every column but an
 *   `image` and an `action` one, unless it says otherwise.
 * - `operators`, `defaultOperator`: the ones a filter on it carries, of
 *   its matcher's.
 * - `values`: what the value stage suggests: by default every value the
 *   records hold of a column matched as text, and days of one matched as
 *   a date; `false` leaves the value free entry, and a list is
 *   suggested as given.
 * - `read`: the column's value of a record as the search holds it: one,
 *   many, or none. By default the property itself. It runs as the
 *   dataset is built, never in a browser, and what a cell shows is the
 *   property whatever it gives.
 *
 * A column is searched and sorted through the dataset's index, so one
 * that is neither filtered on nor sorted by, and one of a type with no
 * matcher, is not in it, and does not sort.
 */
export interface DataColumn<T> {
  key: keyof T & string;
  label: Text;
  type?: ColumnType;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  sortKey?: string;
  filterable?: boolean;
  operators?: readonly string[];
  defaultOperator?: string;
  values?: boolean | readonly string[];
  read?: SearchField<T>["read"];
}

/** A column as a bundle holds it: the defined one, without its function. */
export type HeldColumn<T> = Omit<DataColumn<T>, "read">;

/**
 * What a records dataset fixes for every service that reads it, as plain
 * data: the property a record is told by, the columns, and the locale,
 * the currency, and the zone its values are read and shown in.
 */
export type RecordsConfig<T> = {
  key: keyof T & string;
  columns: HeldColumn<T>[];
  locale?: string;
  currency?: string;
  timeZone?: string;
};

/**
 * How an app builds a records dataset: records shown in columns, a
 * table's rows, say. All of it runs as the app is built.
 *
 * - `load`: fetches the records, every one of them, in the order they
 *   are shown in with no sort. They are served as JSON, so a `Date`
 *   reaches a browser as the text of one.
 * - `key`: the property a record is told by.
 * - `columns`: the columns, each a field of the search where it is
 *   filtered on or sorted by.
 * - `search`: the words of a record the free text is looked for in. By
 *   default what its `text` columns, and its columns of no type, hold;
 *   `false` leaves the dataset with no free text.
 * - `stopWords`: the words left out of the search, see `Searching`.
 */
export type RecordsDefinition<T> = Omit<RecordsConfig<T>, "columns"> &
  Pick<Searching<T>, "search" | "stopWords"> & {
    columns: DataColumn<T>[];
    load: (context: Context) => T[] | Promise<T[]>;
  };

/** A records dataset as it is defined: the definition, under its kind. */
export type RecordsDataset<T = Record<string, unknown>> =
  RecordsDefinition<T> & { kind: "records" };

/** A records dataset as it is built. */
export type RecordsBundle<T = Record<string, unknown>> = Bundle<
  "records",
  T,
  RecordsConfig<T>
>;

/**
 * What a directory dataset fixes for every service that reads it: a
 * records dataset's, the property a file is called by, its key without
 * one, the property that holds where a file leads, and what is said of
 * the folders, each under its path as the index holds it, `media/logos`.
 */
export type DirectoryConfig<T> = RecordsConfig<T> & {
  label?: keyof T & string;
  link?: keyof T & string;
  folders?: Record<string, TreeFolder>;
};

/**
 * How an app builds a directory dataset: records in folders, the files
 * of an explorer or a browser, say. A records dataset's definition, and:
 *
 * - `path`: the folder a record is in: its folders from the root down,
 *   as a list or written, `media/logos`. A record with none is in the
 *   root. The tree is the folders the records are in: a folder with no
 *   record in it or under it is not in it.
 * - `label`: the property a record is called by.
 * - `link`: the property that holds where a record leads, a URL as the
 *   load wrote it. A reader draws a record that has one as a link to it.
 * - `folders`: what is said of a folder beyond its key, under its path
 *   as it is written: its `label`, its key without one, and its `link`.
 */
export type DirectoryDefinition<T> = Omit<DirectoryConfig<T>, "columns"> &
  Pick<Searching<T>, "search" | "stopWords"> & {
    columns: DataColumn<T>[];
    path: Trail<T>;
    load: (context: Context) => T[] | Promise<T[]>;
  };

/** A directory dataset as it is defined: the definition, under its kind. */
export type DirectoryDataset<T = Record<string, unknown>> =
  DirectoryDefinition<T> & { kind: "directory" };

/** A directory dataset as it is built. */
export type DirectoryBundle<T = Record<string, unknown>> = Bundle<
  "directory",
  T,
  DirectoryConfig<T>
>;

/**
 * What a series dataset fixes for every service that reads it, as plain
 * data: the properties a record is read by, and the zone and the locale
 * it is read in.
 *
 * - `key`: the property a record is told by. `id` without one.
 * - `at`: the property that holds its time: an ISO 8601 date-time, a
 *   count of milliseconds since the epoch, or a `Date`. `at` without
 *   one.
 * - `end`: the property that holds the time it ends at, for a record
 *   that lasts.
 * - `label`: the property it is called by. Its key without one.
 * - `link`: the property that holds where it leads, a URL as the load
 *   wrote it. A reader draws a record that has one as a link to it.
 */
export type SeriesConfig<T> = {
  key?: keyof T & string;
  at?: keyof T & string;
  end?: keyof T & string;
  label?: keyof T & string;
  link?: keyof T & string;
  timeZone?: string;
  locale?: string;
};

/**
 * How an app builds a series dataset: records in time, a timeline's or a
 * calendar's, say. All of it runs as the app is built.
 *
 * - `load`: fetches the records, every one of them, in any order: the
 *   build puts them in the order of their times, the earliest first,
 *   records of one time as they were loaded, and a record whose time
 *   does not read as one after the rest.
 * - `search`: the words of a record the free text is looked for in. By
 *   default what it is called by; `false` leaves the dataset with no
 *   free text.
 * - `stopWords`, `fields`: see `Searching`.
 */
export type SeriesDefinition<T> = SeriesConfig<T> &
  Pick<Searching<T>, "search" | "stopWords" | "fields"> & {
    load: (context: Context) => T[] | Promise<T[]>;
  };

/** A series dataset as it is defined: the definition, under its kind. */
export type SeriesDataset<T = Record<string, unknown>> = SeriesDefinition<T> & {
  kind: "series";
};

/**
 * A series dataset as it is built. Its records are in the order of their
 * times, and `timed` is how many of them have one: the rest, which come
 * after, have none that reads.
 */
export type SeriesBundle<T = Record<string, unknown>> = Bundle<
  "series",
  T,
  SeriesConfig<T>
> & { timed: number };
