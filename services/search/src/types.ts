import type {
  Change as KitChange,
  ChangeEvents,
  Changers as KitChangers,
  Changes as KitChanges,
  Listener as KitListener,
  Middleware as KitMiddleware,
  Options as KitOptions,
} from "@zoobzio/kit";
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
 * What a record is known by: what a search answers with, and what takes
 * a record out. The consumer's own, read off the record by the wiring's
 * `key`; with none, a count that starts at zero, so the records of one
 * load are known by their places among them.
 */
export type Key = string | number;

/**
 * A field of a search: how it is read off a record, and matched. `read`
 * runs as a record is added: what it gives is held, and the record is
 * not. A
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
 * A search as one piece: what `buildIndex` takes, and `searchOf` splits
 * into the config and the wiring of a service. The words of each record
 * the free text is looked for in, none without `text`, the fields a
 * filter names, what a record is known by, and the config's own: the
 * zone, the locale, and the stop words.
 */
export type Definition<R> = Config & Actions<R>;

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
 * What a search holds, as plain JSON: what `snapshot` answers with, a
 * file an app may serve, and what `restore` takes. `size` is how many
 * records there are, and `keys` what each is known by, in their order:
 * left out where each is known by its place. `timeZone` and `locale`
 * are the ones the records were read in. `engine` is the index of their
 * words, `null` where the search has none, and `stops` the words it
 * leaves out, as they are compared.
 */
export type Index = {
  version: number;
  size: number;
  keys?: Key[];
  timeZone: string;
  locale: string;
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
 * records, the order they were added in, the default; by `rank`, the best match of the free text first,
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
 * found in the folder itself, by their keys, in the order they were
 * found, and the `folders` right under it that hold the rest, in the
 * order the field holds them.
 */
export type Listing = {
  records: Key[];
  folders: Folder[];
};

/** A field as a search tells of it: its matcher, and the operators it offers. */
export type Described = Pick<
  IndexField,
  "match" | "operators" | "defaultOperator"
>;

/**
 * Config the consumer provides. Plain data.
 *
 * - `timeZone`: the zone a `date` field's days are days of, and a
 *   `datetime` field's times are read in. Defaults to `UTC`.
 * - `locale`: the one a `text` field's values are sorted in. Defaults to
 *   `en-US`.
 * - `stopWords`: the words too common to tell one record from another,
 *   left out of the index of words, and of what is asked of it. Without
 *   them a search of an English locale leaves out English's, and one of
 *   another locale none; `false` leaves none out.
 *
 * A search that is restored takes all three from what it restores.
 */
export type Config = {
  timeZone?: string;
  locale?: string;
  stopWords?: readonly string[] | false;
};

/**
 * The state container the service reads and writes. The container can be
 * a plain object or a reactive proxy. What the search holds of its
 * records is no part of it: an index is large, so the service holds it
 * beside the container, where no proxy walks it.
 *
 * - `size`: how many records the search holds.
 * - `revision`: counts the changes to them. A view that reads it is told
 *   when what a search would answer may have changed.
 */
export type State = {
  size: number;
  revision: number;
};

export type StateKey = keyof State;

export type Middleware = KitMiddleware<State>;
export type Options = KitOptions<State>;
export type Changes = KitChanges<State>;
export type Change<K extends StateKey = StateKey> = KitChange<State, K>;
export type Changers = KitChangers<State>;

/**
 * The behavior the consumer supplies: how a record is read. All of it
 * runs as a record is added, and none of it is needed by a search that
 * is restored and only asked.
 *
 * - `key`: what a record is known by. Without it a record is known by a
 *   count, from zero.
 * - `text`: the words of a record the free text is looked for in. A
 *   search with none holds no words.
 * - `fields`: the fields a filter names, and a sort.
 */
export type Actions<R> = {
  key?: (record: R) => Key;
  text?: Words<R>;
  fields?: Record<string, Field<R>>;
};

/**
 * The events of a search service, keyed by name.
 *
 * - `change`: a field of the container was written.
 * - `changed`: the records the search holds changed: some were loaded,
 *   added, or removed, or a snapshot was restored.
 */
export type Events = ChangeEvents<State> & {
  changed: [event: { id: string; size: number; revision: number }];
};

export type Event = keyof Events;

export type Listener<E extends Event> = KitListener<Events, E>;

/**
 * The search machine: records read into an index as they are added, and
 * asked what a query would ask a backend.
 */
export type Service<R = unknown> = {
  readonly id: string;
  readonly config: Config;

  readonly size: number;
  readonly revision: number;

  /** The zone and the locale the records are read in. */
  readonly timeZone: string;
  readonly locale: string;
  /** Whether the free text is looked for in the records. */
  readonly text: boolean;
  /** Each field's matcher and operators, by key. */
  readonly fields: Record<string, Described>;

  /**
   * Holds these records, and none of the ones before them. Throws where
   * the wiring does not read a field the search has.
   */
  load(records: readonly R[]): void;
  /**
   * Adds a record, or several. One of a key the search holds takes that
   * one's place. Throws where the wiring does not read a field the
   * search has, as after a `restore` with no wiring.
   */
  add(records: R | readonly R[]): void;
  /** Takes out the record of a key, or of each of several. */
  remove(keys: Key | readonly Key[]): void;
  /** Whether the search holds a record of a key. */
  has(key: Key): boolean;

  /**
   * What the search holds, as plain JSON: a file an app may build ahead
   * and serve.
   */
  snapshot(): Index;
  /**
   * Holds what a snapshot held, and none of what it held before: the
   * records, the fields, the zone, the locale, and the stop words.
   * Throws for a snapshot of another version.
   */
  restore(index: Index): void;

  /**
   * The keys of the records the text and the filters leave, in the order
   * asked for. A filter the search cannot read, an unknown field, an
   * operator its matcher has none of, a value that is no number or no
   * day, leaves none, and so does a text where the search holds no
   * words. What a search found is kept until another is asked or the
   * records change, so the pages or the branches of one search are cut
   * from one answer.
   */
  search(params?: Params, order?: Order): readonly Key[];
  /**
   * Every value the records hold of a field, each once, in order: what a
   * value stage suggests.
   */
  values(key: string): Value[];
  /**
   * One branch of the tree of a `path` field, cut from what a search
   * found: of the keys handed it, the ones of the records in the folder
   * at a path, and the folders right under it that the rest are in or
   * under. It searches nothing. Empty for a field that is no `path`.
   */
  branch(
    key: string,
    path: string | readonly string[],
    records: readonly Key[],
  ): Listing;

  on<E extends Event>(event: E, listener: Listener<E>): () => void;
};

/** A search as `openIndex` answers with one: the service, over a snapshot. */
export type Search = Service;
