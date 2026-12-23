import type {
  Clause,
  Filter,
  Literal,
  Service as Query,
  Suggest,
  Values,
} from "@zoobzio/query";
import type {
  RecordsBundle,
  Service as DatasetService,
} from "@zoobzio/dataset";
import type {
  Config as SyncConfig,
  Service as Sync,
  State as SyncState,
} from "@zoobzio/sync";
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

/** A record of the gallery: the consumer's own, a plain object. */
export type RecordData = object;

/** The name of a property of a record, as the config points at one. */
export type Property<T extends RecordData> = keyof T & string;

/**
 * Column data type: how a view reads what a record holds under the
 * column, as text on a card.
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
 * A column: a property of a record the gallery knows something of. A
 * card draws no column of itself; a view is told which property stands
 * where on a card, and reads the column of that property for how its
 * value is written, by its `type`, and what it is called. The columns
 * are what the gallery sorts by and searches on.
 *
 * An interface, so a layer may widen it by declaration merging (an
 * icon); a property beyond the ones the gallery and its views read is
 * carried onto the column's query field, so the search draws the field
 * as the column does.
 *
 * A column's query field is what the column declares: `operators`,
 * `defaultOperator`, and `values`. The gallery supplies no operators, as
 * it gives an operator no meaning: the consumer reads it from the
 * filters its fetch is handed. It supplies values for a `date` or
 * `datetime` column alone, the days the query's `dateValues` generates
 * from the term in the config's `timeZone`, where the column declares
 * none of its own.
 */
export interface GalleryColumn<T extends RecordData> {
  key: Property<T>;
  label: Text;
  type?: ColumnType;
  /**
   * Whether the records sort by the column. A view lists the sortable
   * columns as its sort options.
   */
  sortable?: boolean;
  /** What the fetch is told the records sort by. Defaults to the key. */
  sortKey?: string;
  /**
   * Whether the column appears in the search autocomplete. Defaults by
   * type: everything except `action` and `image` is filterable.
   */
  filterable?: boolean;
  /**
   * The operators a filter on the column carries. Without them the column
   * has no operator stage.
   */
  operators?: readonly string[];
  /**
   * The operator a filter takes when none is given. It must be one of
   * `operators`, or every filter added without an operator is rejected.
   */
  defaultOperator?: string;
  /**
   * The values the search suggests: a list the term narrows, or a provider
   * the term is given to. Without them the value is free entry, except on
   * a `date` or `datetime` column, which suggests the days the query's
   * `dateValues` generates from the term.
   */
  values?: Values;
}

/** A committed column filter, as the query holds it. */
export type GalleryFilter = Filter;

export type SortDirection = "asc" | "desc";

/** A page of the records: which one, from `0`, and how many it holds. */
export type Pagination = {
  pageIndex: number;
  pageSize: number;
};

/** One sort: the field the records sort by, and whether from the last back. */
export type Sort = {
  id: string;
  desc: boolean;
};

/**
 * What the fetch is handed: the page asked for, the sort, and the search.
 * It is what a table's fetch is handed, member for member, so an endpoint
 * that answers a table answers a gallery. `pagination.pageIndex` is `0`
 * for the first page, and one more for each page added after it;
 * `sorting` holds the one sort of the gallery, or none; `query` is the
 * committed free text, `filters` the committed column filters.
 */
export type FetchParams = {
  pagination: Pagination;
  sorting: Sort[];
  query: string;
  filters: GalleryFilter[];
};

/**
 * One page of records, and the count of every record the search leaves.
 * `since` is the mark the page is whole as of, what the next refresh is
 * asked for changes since; without it the mark is the visitor's clock as
 * the request was made.
 */
export type FetchResult<T extends RecordData> = {
  data: T[];
  rowCount: number;
  since?: string;
};

/**
 * What the refresh is handed: what the fetch of the first page is, and
 * `since`, the mark of the records the gallery holds.
 */
export type RefreshParams = FetchParams & {
  since: string;
};

/**
 * What a refresh answers. Nothing, or `false`: nothing changed, and the
 * gallery keeps its records. `true`: something did, and the gallery
 * fetches the first page again itself. A result: the first page as it
 * now stands. Either way what lands takes the place of the records held:
 * the pages a visitor added after the first are let go.
 */
export type RefreshResult<T extends RecordData> =
  | FetchResult<T>
  | boolean
  | null
  | undefined
  | void;

/**
 * The gallery as a visitor arranged it: the part of the container a
 * saved view holds, the sort, the query's clauses, and the interval of
 * the sync. The records, how many pages of them were added, and the
 * draft are not part of it. Plain data, so it survives JSON.
 */
export type Snapshot = {
  sortField: string | null;
  sortDirection: SortDirection;
  clauses: Clause[];
  interval: number;
};

/**
 * Config the consumer provides. Plain serializable data, except that a
 * column's `values` may be a provider.
 */
export type Config<T extends RecordData> = {
  /** The columns: what the gallery sorts by, searches on, and reads a value's type from. */
  columns: GalleryColumn<T>[];
  /** The property that tells one record from another. Defaults to `id`. */
  key?: Property<T>;
  /** How many records a page holds. Defaults to 10. */
  pageSize?: number;
  /**
   * The sort the gallery starts on: a sort field, and its direction,
   * `asc` without one. Without it the records are in the order the fetch
   * answers with none.
   */
  sort?: { field: string; direction?: SortDirection };
  /**
   * The literals of the query, handed to it as given. Defaults to the
   * query's, the text literal alone; the gallery reads the `text` literal
   * as the fetch's `query`.
   */
  literals?: Record<string, Literal>;
  /** The clauses the query starts from. */
  initialClauses?: Clause[];
  /**
   * Whether a UI renders the search. Defaults to `true`. A hint for the
   * view layer only: the search surface on the service (`query`, the
   * fetch params) stays live for imperative use.
   */
  searchable?: boolean;
  /**
   * Whether a UI renders the refresh, and the sync menu behind it where
   * the service has a sync. Defaults to `true`. A hint for the view layer
   * only: `fetch()` and the sync stay live for imperative use.
   */
  refreshable?: boolean;
  /**
   * The sync's config, handed to it as given: the intervals a visitor may
   * pick from, and the one the gallery starts on. Read only where the
   * actions name a `refresh`.
   */
  sync?: SyncConfig;
  /** The BCP 47 locale a view formats in. Defaults to `en-US`. */
  locale?: string;
  /** The ISO 4217 code a view formats currency in. Defaults to `USD`. */
  currency?: string;
  /**
   * The IANA time zone a view formats dates in, and the one the day a
   * date column's search suggests first, today, is read in. Defaults to
   * `UTC`, so a server and a browser render the same text.
   */
  timeZone?: string;
};

/**
 * The state container the service reads and writes: the records loaded
 * so far, the count of every record the search leaves, how many pages of
 * them are held, the fetch flags, `loading` while the records are
 * fetched anew and `appending` while a further page is, the sort, the
 * query's slice, and the sync's. The container can be a plain object or
 * a reactive proxy; the service replaces each member as a whole.
 */
export type State<T extends RecordData> = SyncState & {
  records: T[];
  rowCount: number;
  pages: number;
  loading: boolean;
  appending: boolean;
  initialized: boolean;
  sortField: string | null;
  sortDirection: SortDirection;
  clauses: Clause[];
  draft: string;
  suggest: Suggest;
};

export type StateKey = keyof State<RecordData>;

export type Middleware<T extends RecordData> = KitMiddleware<State<T>>;
export type Options<T extends RecordData> = KitOptions<State<T>>;
export type Changes<T extends RecordData> = KitChanges<State<T>>;
export type Change<
  T extends RecordData,
  K extends StateKey = StateKey,
> = KitChange<State<T>, K>;
export type Changers<T extends RecordData> = KitChangers<State<T>>;

/**
 * The consumer-supplied behavior: the fetch that loads a page, and the
 * refresh a sync polls.
 */
export type Actions<T extends RecordData> = {
  /**
   * Loads a page: the first, and each one added after it. The records
   * come in the order the sort gives, with the count of all of them.
   */
  fetch: (params: FetchParams, service: Service<T>) => Promise<FetchResult<T>>;
  /**
   * The poll of the gallery's sync: asked what changed since the records
   * the gallery holds were read. With it the gallery has a `sync`, and a
   * visitor may keep the gallery alive on an interval; without it the
   * gallery refreshes by `fetch` alone.
   */
  refresh?: (
    params: RefreshParams,
    service: Service<T>,
  ) => RefreshResult<T> | Promise<RefreshResult<T>>;
};

/**
 * The events of a gallery service, keyed by name.
 *
 * - `change`: a field of the container was written.
 * - `loaded`: a fetch settled, success or failure, a result was loaded, or
 *   a refresh landed the first page.
 * - `appended`: a further page joined the records.
 * - `sorted`: the sort changed.
 * - `filtered`: the query's clauses changed.
 * - `restored`: a snapshot replaced the arrangement.
 */
export type Events<T extends RecordData> = ChangeEvents<State<T>> & {
  loaded: [
    event: { id: string; count: number; rowCount: number; more: boolean },
  ];
  appended: [
    event: {
      id: string;
      count: number;
      added: number;
      rowCount: number;
      more: boolean;
    },
  ];
  sorted: [
    event: {
      id: string;
      sortField: string | null;
      sortDirection: SortDirection;
    },
  ];
  filtered: [event: { id: string; query: string; filters: GalleryFilter[] }];
  restored: [event: { id: string; snapshot: Snapshot }];
};

export type Event<T extends RecordData> = keyof Events<T>;

export type Listener<T extends RecordData, E extends Event<T>> = KitListener<
  Events<T>,
  E
>;

/**
 * The gallery machine: records in the order of a sort, loaded a page at
 * a time and added to, for a view that draws each as a card and the
 * first of them leading.
 */
export type Service<T extends RecordData> = {
  readonly id: string;
  readonly config: Config<T>;
  readonly columns: GalleryColumn<T>[];
  /** The columns the records sort by: what a view lists as its sort options. */
  readonly sortableColumns: GalleryColumn<T>[];
  /** How many records a page holds. */
  readonly pageSize: number;
  readonly searchable: boolean;
  readonly refreshable: boolean;
  readonly locale: string;
  readonly currency: string;
  readonly timeZone: string;

  /**
   * The sync machine, where the actions name a `refresh`: the interval a
   * visitor keeps the gallery alive on. It polls the refresh with the
   * mark of the records held, and every load marks it anew. `undefined`
   * without a refresh.
   */
  readonly sync: Sync | undefined;

  /**
   * The query machine over the filterable columns. A change to its
   * clauses fetches the records anew, from the first page.
   */
  readonly query: Query;

  /** The records loaded so far, in the order the sort gives. */
  readonly records: T[];
  /** The count of every record the search leaves, loaded or not. */
  readonly rowCount: number;
  /** How many pages of the records are held. */
  readonly pages: number;
  /** Whether a page follows the records held. */
  readonly more: boolean;
  readonly loading: boolean;
  readonly appending: boolean;
  readonly initialized: boolean;
  readonly sortField: string | null;
  readonly sortDirection: SortDirection;

  /** A record's key, as text. */
  keyOf(record: T): string;
  /** The column of a property, where the config names one. */
  column(key: string): GalleryColumn<T> | undefined;
  /** The field the fetch is told a column sorts by: its `sortKey`, or its key. */
  sortFieldFor(column: GalleryColumn<T>): string;
  /** Whether the records sort by a column. */
  isSorted(column: GalleryColumn<T>): boolean;

  /** Fetches the first page once, where the container holds none. */
  init(): Promise<boolean>;
  /**
   * Fetches the records anew, from the first page: the pages added after
   * it are let go.
   */
  fetch(): Promise<void>;
  /**
   * Fetches the page after the records held and adds it to them. Nothing
   * where there is none, before the first fetch, or while a fetch or
   * another page is out. One that comes back after the records were
   * fetched anew is dropped.
   */
  loadMore(): Promise<void>;
  /** Replaces the records with a result, as the first page, with no fetch. */
  load(result: FetchResult<T>): void;

  /**
   * Sorts by a field, from the first up, or the other way where the
   * records sort by it already, and fetches anew from the first page.
   */
  sortBy(field: string): void;

  /**
   * The arrangement as it stands. Each member is the container's own, so
   * a read inside a reactive scope tracks it.
   */
  snapshot(): Snapshot;
  /**
   * Puts an arrangement in place: the sort, the query's clauses, and the
   * sync's interval, from the first page, in one fetch. Before `init` it
   * fetches nothing: the first fetch reads what it left. A clause the
   * query rejects is left out, and `snapshot` then differs from what was
   * restored.
   */
  restore(snapshot: Snapshot): void;

  on<E extends Event<T>>(event: E, listener: Listener<T, E>): () => void;
};

/**
 * What opening a dataset may be told: the clock a date column reads
 * today from.
 */
export type DatasetOptions = {
  now?: () => Date;
};

/**
 * A records dataset opened in a browser: the config and the actions of a
 * gallery over it. One dataset opened once serves any number of
 * galleries, each with a container of its own, and a table beside them.
 *
 * - `config`: the dataset's own, as a gallery names it: the property a
 *   record is told by, and its columns, with the operators and the
 *   values the search of each has. A gallery lays its own settings over
 *   it: the size of a page, the sort it starts on.
 * - `actions`: a `fetch` answered from the bundle, a page at a time.
 * - `search`: the page a fetch answers with.
 * - `dataset`: the dataset service that holds the bundle, and keeps what
 *   a search found: the app's own where it was handed one.
 */
export type OpenDataset<T extends RecordData = RecordData> = {
  dataset: DatasetService<RecordsBundle<T>>;
  bundle: RecordsBundle<T>;
  config: Config<T>;
  actions: Pick<Actions<T>, "fetch">;
  search(params: FetchParams): FetchResult<T>;
};

/**
 * A dataset opened by its head, before its bundle is loaded: the config
 * and the actions of a service over it, as an open dataset's. The
 * `fetch` loads the dataset where it has not loaded.
 */
export type HeadDataset<T extends RecordData = RecordData> = Pick<
  OpenDataset<T>,
  "dataset" | "config" | "actions"
>;
