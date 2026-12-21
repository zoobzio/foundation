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
import type {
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

/** What opening a bundle may be told: the clock a date field reads today from. */
export type OpenOptions = {
  now?: () => Date;
};
