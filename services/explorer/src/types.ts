import type {
  Clause,
  Filter,
  Literal,
  Service as Query,
  Suggest,
  Values,
} from "@zoobzio/query";
import type {
  Bundle as BaseBundle,
  Field as BaseField,
  Service as DatasetService,
  Searching,
  Trail,
} from "@zoobzio/dataset";
import type {
  Config as SyncConfig,
  Service as Sync,
  State as SyncState,
} from "@zoobzio/sync";
import type {
  Change as KitChange,
  Changers as KitChangers,
  Changes as KitChanges,
  Listener as KitListener,
  Middleware as KitMiddleware,
  Options as KitOptions,
  Text,
} from "@zoobzio/kit";

/**
 * Column data type — drives cell rendering and sort behavior.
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
 * A file column: what the explorer shows beside a node, sorts by, and
 * searches on. An interface, so a layer may widen it by declaration
 * merging (an icon); a property beyond the ones the explorer and its views
 * read is carried onto the column's query field, so the search draws the
 * field as the column does.
 *
 * A column's query field is what the column declares: `operators`,
 * `defaultOperator`, and `values`. The explorer supplies no operators, as
 * it gives an operator no meaning: the consumer reads it from the filters
 * its fetch is handed. It supplies values for a `date` or `datetime`
 * column alone, the days the query's `dateValues` generates from the term
 * in the config's `timeZone`, where the column declares none of its own.
 */
export interface ExplorerColumn<T> {
  key: keyof T;
  label: Text;
  type?: ColumnType;
  align?: "left" | "center" | "right";
  /**
   * Whether the files sort by the column. A view lists the sortable
   * columns as its sort options.
   */
  sortable?: boolean;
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

/**
 * A committed column filter, as the query holds it. `op` is present for a
 * column that declares operators.
 */
export type ExplorerFilter = Filter;

export type SortDirection = "asc" | "desc";

/**
 * The serializable half of a file/folder/bulk action: how it renders. The
 * behavior half is a handler registered under the same key in `Actions`.
 */
export interface ActionDescriptor {
  label: Text;
}

/**
 * File action — the live shape the service exposes: descriptor joined with
 * its handler, under the config key. `runAction(key, row, path)`
 * dispatches by key. `path` is the trail of the folder the file is in.
 */
export interface FileAction<T> extends ActionDescriptor {
  key: string;
  action: (row: T, path: string[]) => void;
}

/**
 * Folder action — the live shape the service exposes: descriptor joined
 * with its handler, under the config key. `runFolderAction(key, folder,
 * path)` dispatches by key. `path` is the folder's own trail, its key
 * last: one folder key may recur under several parents.
 */
export interface FolderAction<T = unknown> extends ActionDescriptor {
  key: string;
  action: (folder: ExplorerFolder<T>, path: string[]) => void;
}

/**
 * Bulk action over the selection — the live shape the service exposes:
 * descriptor joined with its handler, under the config key.
 * `runBulkAction(key)` dispatches by key over the service's selection: the
 * selected file keys, then the ids of the selected folders, which
 * `explorerPath` reads back into trails.
 */
export interface BulkAction extends ActionDescriptor {
  key: string;
  action: (selected: Set<string>, folders: Set<string>) => void;
}

/**
 * Where a folder lives as a URL. A view renders the label of a folder
 * with a link as an anchor.
 */
export type ExplorerLink = {
  to: string;
  target?: "_blank" | "_self";
};

/**
 * A folder, as a listing names it. Its identity is fixed: consumers map
 * their folder data into `key` and `label`. `key` tells the folder from
 * its siblings and is not empty; the same key may recur under another
 * parent. `values` is what the folder shows under the columns, keyed and
 * formatted as a file's are; `count` is a badge beside the label.
 */
export type ExplorerFolder<T = unknown> = {
  key: string;
  label: string;
  count?: number;
  values?: Partial<T>;
  link?: ExplorerLink;
};

/**
 * Parameters passed to the fetch action: one branch of the tree. `path`
 * is the folder-key trail of the branch from the root (`[]` = root),
 * `sortField` and `sortDirection` the column every branch sorts by,
 * `query` the committed free text, `filters` the committed column
 * filters. The search holds across the tree: every branch in view is
 * asked again with it, and what a branch answers under it (its matches,
 * the folders that lead to one) is the fetch's to decide.
 *
 * The shape is the browser's, so one fetch answers both.
 */
export interface ExplorerFetchParams {
  path: string[];
  sortField: string | null;
  sortDirection: SortDirection;
  query: string;
  filters: ExplorerFilter[];
}

/**
 * The listing of a folder. `since` is the mark the listing is whole as of,
 * what the next refresh of the branch is asked for changes since. Without
 * it the mark is the visitor's clock as the request was made.
 */
export interface ExplorerFetchResult<T> {
  folders: ExplorerFolder<T>[];
  files: T[];
  since?: string;
}

/**
 * What the refresh is handed: what the fetch is, and `since`, the mark of
 * the listing the explorer holds for the branch.
 */
export interface ExplorerRefreshParams extends ExplorerFetchParams {
  since: string;
}

/**
 * What a refresh answers. Nothing, or `false`: nothing changed, and the
 * explorer keeps the branch. `true`: something did, and the explorer
 * fetches the branch again itself. A result: the listing as it now stands,
 * landed as a fetch's is.
 */
export type ExplorerRefreshResult<T> =
  | ExplorerFetchResult<T>
  | boolean
  | null
  | undefined
  | void;

/**
 * A branch the explorer holds: the listing of one folder, in the order
 * the fetch returned it, and the mark it is whole as of.
 */
export type ExplorerBranch<T> = {
  folders: ExplorerFolder<T>[];
  files: T[];
  since: string;
};

/**
 * A folder as a node of the tree. `key` is the folder's id, unique in the
 * tree: what `expand`, `collapse`, and `toggleFolder` take. `path` is its
 * trail, its own key last. `children` is the branch under it where the
 * folder is expanded and its listing held, and empty otherwise.
 */
export type ExplorerFolderNode<T> = {
  key: string;
  kind: "folder";
  label: string;
  path: string[];
  folder: ExplorerFolder<T>;
  link?: ExplorerLink;
  children: ExplorerNode<T>[];
};

/**
 * A file as a node of the tree. `key` is unique in the tree; `label` is
 * the file's `fileLabel` property as text. `path` is the trail of the
 * folder the file is in.
 */
export type ExplorerFileNode<T> = {
  key: string;
  kind: "file";
  label: string;
  path: string[];
  row: T;
  children?: undefined;
};

/**
 * A node of the tree: `kind` tells a folder from a file.
 */
export type ExplorerNode<T> = ExplorerFolderNode<T> | ExplorerFileNode<T>;

/**
 * The explorer as a visitor arranged it: the part of the container a
 * saved view holds, the sort, the query's clauses, the interval of the
 * sync, and the folders that stand open. The listings, the selection, and
 * the draft are not part of it. Plain data, so it survives JSON.
 */
export interface Snapshot {
  sortField: string | null;
  sortDirection: SortDirection;
  clauses: Clause[];
  interval: number;
  expanded: string[];
}

/**
 * Config the consumer provides — pure serializable data. Actions are
 * descriptor records: the key is the action's identity, shared with the
 * handler record in `Actions`. `actions` covers files, `folderActions`
 * folders, and `bulkActions` the selection, files and folders alike:
 * declaring a bulk action is what makes both selectable.
 */
export type Config<T> = {
  columns: ExplorerColumn<T>[];
  fileKey: keyof T;
  /**
   * The property a file's node is labelled by. Defaults to the key of the
   * first column.
   */
  fileLabel?: keyof T;
  actions?: Record<string, ActionDescriptor>;
  folderActions?: Record<string, ActionDescriptor>;
  bulkActions?: Record<string, ActionDescriptor>;
  /**
   * Whether a UI renders the toolbar search. Defaults to `true`. A hint for
   * the view layer only — the search surface on the service (`query`, the
   * fetch params) stays live for imperative use.
   */
  searchable?: boolean;
  /**
   * The literals of the query, handed to it as given. Defaults to the
   * query's, the text literal alone; the explorer reads the `text` literal
   * as the fetch's `query`.
   */
  literals?: Record<string, Literal>;
  /** The clauses the query starts from. */
  initialClauses?: Clause[];
  /**
   * The sync's config, handed to it as given: the intervals a visitor may
   * pick from, and the one the explorer starts on. Read only where the
   * wiring names a `refresh`.
   */
  sync?: SyncConfig;
  /**
   * The BCP 47 locale cells format in. Defaults to `en-US`.
   */
  locale?: string;
  /**
   * The ISO 4217 code currency cells format in. Defaults to `USD`.
   */
  currency?: string;
  /**
   * The IANA time zone date and datetime cells format in, and the one the
   * day a date column's search suggests first, today, is read in. Defaults
   * to `UTC`, so a server and a browser render the same text.
   */
  timeZone?: string;
};

/**
 * The state container the service reads and writes: the branches held,
 * keyed by folder id (the root's is `EXPLORER_ROOT_ID`), the load flags,
 * the ids a fetch is out for, the ids of the folders that stand open, the
 * sort, the selection (file keys in `selected`, folder ids in
 * `selectedFolders`), the query's slice, and the sync's. The container
 * can be a plain object or a reactive proxy. The service replaces each
 * member as a whole, so a proxy tracks every change. `clauses`, `draft`,
 * and `suggest` belong to the explorer's `query` machine, their only
 * writer, and `interval`, `since`, and `syncing` to its `sync`.
 */
export type State<T> = SyncState & {
  branches: Record<string, ExplorerBranch<T>>;
  loading: boolean;
  initialized: boolean;
  pending: string[];
  expanded: string[];
  sortField: string | null;
  sortDirection: SortDirection;
  selected: Set<string>;
  selectedFolders: Set<string>;
  clauses: Clause[];
  draft: string;
  suggest: Suggest;
};

export type StateKey = keyof State<unknown>;

/**
 * The kit's state mechanisms bound to this service's container: per-field
 * middleware, the read/write options, and the change objects.
 */
export type Middleware<T> = KitMiddleware<State<T>>;
export type Options<T> = KitOptions<State<T>>;
export type Changes<T> = KitChanges<State<T>>;
export type Change<T, K extends StateKey = StateKey> = KitChange<State<T>, K>;
export type Changers<T> = KitChangers<State<T>>;

/**
 * The consumer-supplied behavior: the fetch mechanism plus handlers keyed
 * like the config's descriptor records.
 */
export type Actions<T> = {
  fetch: (
    params: ExplorerFetchParams,
    service: Service<T>,
  ) => Promise<ExplorerFetchResult<T>>;
  /**
   * The poll of the explorer's sync, asked once per branch in view: what
   * changed in the folder since the listing held was read. With it the
   * explorer has a `sync`, and a visitor may keep the tree alive on an
   * interval; without it the explorer refreshes by `fetch` alone.
   */
  refresh?: (
    params: ExplorerRefreshParams,
    service: Service<T>,
  ) => ExplorerRefreshResult<T> | Promise<ExplorerRefreshResult<T>>;
  actions?: Record<string, (row: T, path: string[]) => void>;
  folderActions?: Record<
    string,
    (folder: ExplorerFolder<T>, path: string[]) => void
  >;
  bulkActions?: Record<
    string,
    (selected: Set<string>, folders: Set<string>) => void
  >;
};

/**
 * The events of an explorer service, keyed by name. Each value is the
 * argument list of a listener. The service emits after the write lands, so
 * a listener reads the new state.
 *
 * - `change`: any field of the container was written.
 * - `updated`: the fetch of a branch settled, success or failure, or a
 *   refresh landed one. `path` is the branch's trail, `folders`/`files`
 *   the lengths of what it holds.
 * - `toggled`: a folder was expanded or collapsed. `path` is its trail.
 * - `filtered`: the query's clauses changed.
 * - `restored`: a snapshot replaced the arrangement.
 */
export type Events<T> = {
  change: [change: Change<T>];
  updated: [
    event: { id: string; path: string[]; folders: number; files: number },
  ];
  toggled: [event: { id: string; path: string[]; expanded: boolean }];
  filtered: [event: { id: string; query: string; filters: ExplorerFilter[] }];
  restored: [event: { id: string; snapshot: Snapshot }];
};

export type Event<T> = keyof Events<T>;

export type Listener<T, E extends Event<T>> = KitListener<Events<T>, E>;

/**
 * The imperative contract: unwrapped state + derived + the full method
 * surface. `ExplorerService<T>` declares `implements` against this, and
 * the fetch action receives it.
 */
export type Service<T> = {
  readonly id: string;
  readonly config: Config<T>;
  readonly columns: ExplorerColumn<T>[];
  readonly fileKey: keyof T;
  readonly fileLabel: keyof T;
  readonly actions: FileAction<T>[];
  readonly folderActions: FolderAction<T>[];
  readonly bulkActions: BulkAction[];
  readonly searchable: boolean;
  readonly locale: string;
  readonly currency: string;
  readonly timeZone: string;

  /**
   * The query machine over the filterable columns: one field per column,
   * with the operators and values the column declares. It holds across
   * the tree: a change to its clauses fetches every branch in view again.
   */
  readonly query: Query;

  /**
   * The sync machine, where the wiring names a `refresh`: the interval a
   * visitor keeps the tree alive on. A poll asks the refresh once for
   * each branch in view, with that branch's own mark. `undefined` without
   * a refresh.
   */
  readonly sync: Sync | undefined;

  readonly branches: Record<string, ExplorerBranch<T>>;
  /** Whether a fetch of the whole tree is out: `init`, `fetch`, a sort. */
  readonly loading: boolean;
  readonly initialized: boolean;
  /** The ids of the branches a fetch is out for. */
  readonly pending: string[];
  /** The ids of the folders that stand open. */
  readonly expanded: string[];
  readonly sortField: string | null;
  readonly sortDirection: SortDirection;
  /** The keys of the selected files. */
  readonly selected: Set<string>;
  /** The ids of the selected folders. */
  readonly selectedFolders: Set<string>;

  /**
   * The tree: the root's folders, then its files, each folder that stands
   * open carrying the branch under it. What a tree view takes as its
   * items, with `expanded` as its open keys.
   */
  readonly nodes: ExplorerNode<T>[];
  readonly filterableColumns: ExplorerColumn<T>[];
  /** The columns the files sort by: what a view lists as its sort options. */
  readonly sortableColumns: ExplorerColumn<T>[];
  /** Whether the query holds a clause: the tree is a search's result. */
  readonly isFiltered: boolean;
  /** Whether every folder and file in view is selected. */
  readonly isAllSelected: boolean;
  readonly isIndeterminate: boolean;
  readonly selectAllState: boolean | "indeterminate";
  readonly hasSelection: boolean;
  /** How many folders and files are selected. */
  readonly selectionCount: number;
  /**
   * Whether the nodes select, folders and files alike: the config declares
   * a bulk action.
   */
  readonly isSelectable: boolean;
  readonly hasActions: boolean;
  readonly hasFolderActions: boolean;
  /**
   * Whether the root has settled with neither folders nor files. Gated on
   * `initialized` and `loading`, so a view shows the tree, not the empty
   * state, until the first fetch resolves. Under `isFiltered` it is a
   * search with no match rather than an empty root.
   */
  readonly isEmpty: boolean;

  /** The branch held for a folder id, if one is. */
  branch(id: string): ExplorerBranch<T> | undefined;
  isExpanded(id: string): boolean;
  /** Whether a fetch of the branch is out. */
  isPending(id: string): boolean;
  /**
   * Opens a folder, and fetches every branch that brings into view: its
   * own, and those of the folders under it that were left open. A branch
   * held from before shows while its fetch is out. Rejects where a fetch
   * does; the folder stays open, and opening it again asks again.
   */
  expand(id: string): Promise<void>;
  /**
   * Closes a folder. The branches under it are kept, and the folders
   * under it stay as they were, so opening it again restores its shape.
   */
  collapse(id: string): void;
  /** Opens a closed folder and closes an open one. */
  toggle(id: string): void;
  collapseAll(): void;
  /**
   * Opens every folder of a trail, from the root down, so the folder the
   * trail names is in view and open.
   */
  reveal(path: string[]): Promise<void>;

  sortBy(field: string): void;
  sortFieldFor(col: ExplorerColumn<T>): string;
  isSorted(col: ExplorerColumn<T>): boolean;
  keyOf(row: T): string;
  labelOf(row: T): string;
  toggleRow(key: string): void;
  toggleFolder(id: string): void;
  /** Selects every folder and file in view, or none where all are. */
  toggleAll(): void;
  clearSelection(): void;
  isRowSelected(row: T): boolean;
  isFolderSelected(id: string): boolean;
  runAction(key: string, row: T, path: string[]): void;
  runFolderAction(key: string, folder: ExplorerFolder<T>, path: string[]): void;
  runBulkAction(key: string): void;
  init(): Promise<boolean>;
  /**
   * Fetches every branch in view again, and forgets the rest. As the
   * listings land, the selection keeps only what they still show, and a
   * folder a listing no longer names is closed and forgotten with all
   * under it.
   */
  fetch(): Promise<void>;

  /**
   * The arrangement as it stands. Each member is the container's own, so
   * a read inside a reactive scope tracks it.
   */
  snapshot(): Snapshot;
  /**
   * Puts an arrangement in place: the sort, the query's clauses, and the
   * open folders, in one fetch. Before `init` it fetches nothing: the
   * first fetch reads what it left. The clauses go through the query, so
   * one it rejects is left out and `snapshot` then differs from what was
   * restored.
   */
  restore(snapshot: Snapshot): void;

  /**
   * Subscribes a listener to an event. Listeners run in subscription order.
   * An error in a listener propagates to the caller of the write. Returns a
   * function that removes the listener.
   */
  on<E extends Event<T>>(event: E, listener: Listener<T, E>): () => void;
};

/**
 * What a dataset's `load` is handed: the zone and the locale the files
 * are read in.
 */
export type DatasetContext = {
  timeZone: string;
  locale: string;
};

/**
 * A column as a dataset defines one: a column of the explorer, as plain
 * data, and how a search reads it off a file.
 *
 * - `key`: the property of a file the column shows, and the key a filter
 *   on it carries.
 * - `type`: names the matcher the search compares the column's values
 *   by, see `EXPLORER_DATASET_MATCHES`, and its `operators` are that
 *   matcher's.
 * - `values`: what the value stage suggests: by default every value the
 *   files hold of a column matched as text, and days of one matched as a
 *   date; `false` leaves the value free entry, and a list is suggested
 *   as given.
 * - `read`: the column's value of a file as the search holds it: one,
 *   many, or none. By default the property itself. It runs as the
 *   dataset is built, never in a browser, and what a cell shows is the
 *   property whatever it gives.
 *
 * A column is searched and sorted through the dataset's index, so one
 * that is neither filtered on nor sorted by, and one of a type with no
 * matcher, is not in it, and does not sort.
 */
export type DatasetColumn<T> = Omit<ExplorerColumn<T>, "key" | "values"> & {
  key: keyof T & string;
  values?: boolean | readonly string[];
  read?: BaseField<T>["read"];
};

/**
 * What a dataset says of a folder beyond its key: the label it is shown
 * by, its key without one, and where it lives as a URL.
 */
export type DatasetFolder = {
  label?: string;
  link?: ExplorerLink;
};

/**
 * The part of the explorer's config a dataset fixes for every explorer
 * that reads it, as plain data: the property a file is told by, the one
 * its node is labelled by, the columns, and the locale, the currency,
 * and the zone its cells format in. The zone and the locale are the ones
 * the files are searched and sorted in too. `folders` is what the
 * dataset says of its folders, each under its path as it is written,
 * `media/logos`.
 */
export type DatasetConfig<T> = Pick<
  Config<T>,
  "locale" | "currency" | "timeZone"
> & {
  fileKey: keyof T & string;
  fileLabel?: keyof T & string;
  columns: Omit<DatasetColumn<T>, "read">[];
  folders?: Record<string, DatasetFolder>;
};

/**
 * How an app builds an explorer dataset: where its files come from, the
 * folder each is in, and how a search reads them. All of it runs as the
 * app is built.
 *
 * - `load`: fetches the files, every one of them, in the order a branch
 *   with no sort shows them. They are served as JSON, so a `Date`
 *   reaches a browser as the text of one.
 * - `path`: the folder a file is in: its folders from the root down, as
 *   a list or written, `media/logos`. A file with none is in the root.
 *   The tree is the folders the files are in: a folder with no file in
 *   it or under it is not in it.
 * - `columns`: the explorer's columns, each a field of the search where
 *   it is filtered on or sorted by.
 * - `search`: the words of a file the free text is looked for in. By
 *   default what its `text` columns, and its columns of no type, hold;
 *   `false` leaves the dataset with no free text.
 * - `stopWords`: the words too common to tell one file from another,
 *   left out of the search: English's for an English locale, by default,
 *   and none for another; `false` leaves none out.
 */
export type DatasetDefinition<T> = Omit<DatasetConfig<T>, "columns"> &
  Pick<Searching<T>, "search" | "stopWords"> & {
    columns: DatasetColumn<T>[];
    path: Trail<T>;
    load: (context: DatasetContext) => T[] | Promise<T[]>;
  };

/**
 * An explorer dataset as it is defined: the definition, under the kind a
 * build tells its datasets apart by.
 */
export type Dataset<T = Record<string, unknown>> = DatasetDefinition<T> & {
  kind: "explorer";
};

/**
 * A dataset as it is built: plain JSON, a file an app serves beside its
 * pages, as `@zoobzio/dataset` builds one: its kind, its version, the
 * instant it was built at, what the query calls each field, and the
 * index a search is answered from, built over the files in their order
 * and the folder each is in. Its `config` is the explorer's, and its
 * `records` the files, as they were loaded.
 */
export type DatasetBundle<T = Record<string, unknown>> = BaseBundle<
  "explorer",
  T,
  DatasetConfig<T>
>;

/**
 * What building or opening a dataset may be told: the clock it is
 * stamped by, and a date column reads today from.
 */
export type DatasetOptions = {
  now?: () => Date;
};

/**
 * A dataset opened in a browser: the config and the actions of an
 * explorer over it. One dataset opened once serves any number of
 * explorers, each with a container of its own.
 *
 * - `config`: the dataset's own, its columns as the explorer takes them,
 *   each with the operators and the values its search has. An explorer
 *   lays its own settings over it.
 * - `actions`: a `fetch` answered from the bundle, a branch at a time.
 * - `search`: the branch a fetch answers with.
 * - `dataset`: the dataset service that holds the bundle, and keeps what
 *   a search found: the app's own where it was handed one.
 */
export type OpenDataset<T = Record<string, unknown>> = {
  dataset: DatasetService<DatasetBundle<T>>;
  bundle: DatasetBundle<T>;
  config: Config<T>;
  actions: Pick<Actions<T>, "fetch">;
  search(params: ExplorerFetchParams): ExplorerFetchResult<T>;
};
