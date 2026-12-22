import type {
  Actions,
  Config,
  Event,
  Events,
  FetchParams,
  FetchResult,
  GalleryColumn,
  Listener,
  Options,
  RecordData,
  Service,
  Snapshot,
  SortDirection,
  State,
} from "./types";
import type { Service as Query } from "@zoobzio/query";
import type { Service as Sync } from "@zoobzio/sync";
import type { Emitter, Loader } from "@zoobzio/kit";

import { QueryService } from "@zoobzio/query";
import { SyncService } from "@zoobzio/sync";
import { makeEmitter, makeLoader, makeProxy } from "@zoobzio/kit";
import {
  GALLERY_DEFAULT_CURRENCY,
  GALLERY_DEFAULT_KEY,
  GALLERY_DEFAULT_LOCALE,
  GALLERY_DEFAULT_PAGE_SIZE,
  GALLERY_DEFAULT_TIME_ZONE,
  GALLERY_STATE_FIELDS,
} from "./constants";
import { fields } from "./util";

/**
 * The headless gallery machine. Owns the records loaded so far, the
 * count of all the search leaves, how many pages of them are held, the
 * sort, and the query over the config's columns; delegates data loading
 * to `actions.fetch`. A record is the consumer's own: the service reads
 * its key by the property the config names, and carries the rest as it
 * found it. What stands where on a card is a view's to say.
 *
 * The first page is fetched, and each page after it is added to the
 * records by `loadMore`. Whatever fetches anew, a sort, a search, a
 * refresh, starts over from the first page: the pages added after it are
 * let go.
 *
 * The service reads and writes the `state` container through the
 * `options` middleware. The container can be a plain object or a
 * reactive proxy; the service replaces each member as a whole. Each
 * write emits `change`, and the domain methods emit `loaded`,
 * `appended`, `sorted`, `filtered`, and `restored`. `on` subscribes.
 */
export class GalleryService<T extends RecordData> implements Service<T> {
  public readonly query: Query;
  public readonly sync: Sync | undefined;

  private readonly state: State<T>;
  private readonly emitter: Emitter<Events<T>> = makeEmitter();
  /**
   * The order between the fetches, the pages added, the loads, and the
   * sync's refreshes: a fetch that settles after a later one began is
   * dropped, as is a page that comes back to records fetched anew, and a
   * refresh is quiet.
   */
  private readonly loader: Loader<FetchResult<T>>;
  /**
   * Set while a snapshot is restored: the restore fetches once itself, so
   * the query it replaces on the way does not fetch a second time.
   */
  private restoring = false;

  constructor(
    public readonly id: string,
    public readonly config: Config<T>,
    state: State<T>,
    private readonly actions: Actions<T>,
    options: Options<T> = {},
  ) {
    this.state = makeProxy(state, GALLERY_STATE_FIELDS, options, this.emitter);

    this.query = new QueryService(
      `${id}-query`,
      {
        fields: fields(config.columns, this.timeZone),
        ...(config.literals && { literals: config.literals }),
      },
      this.state,
    );
    this.query.on("changed", () => this.refilter());

    const { refresh } = actions;
    this.loader = makeLoader<FetchParams, FetchResult<T>>(this.state, {
      params: () => this.params(0),
      fetch: (params) => actions.fetch(params, this),
      ...(refresh && {
        refresh: (params, since) => refresh({ ...params, since }, this),
      }),
      land: (result, at) => this.land(result, at),
      settled: () =>
        this.emitter.emit("loaded", {
          id: this.id,
          count: this.records.length,
          rowCount: this.rowCount,
          more: this.more,
        }),
      next: () => (this.more ? this.params(this.pages) : null),
      append: (result) => this.append(result),
    });

    this.sync = refresh
      ? new SyncService(`${id}-sync`, config.sync ?? {}, this.state, {
          poll: (since) => this.loader.refresh(since),
        })
      : undefined;
  }

  on<E extends Event<T>>(event: E, listener: Listener<T, E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get records(): T[] {
    return this.state.records;
  }
  get rowCount(): number {
    return this.state.rowCount;
  }
  get pages(): number {
    return this.state.pages;
  }
  get more(): boolean {
    return this.pages > 0 && this.pages * this.pageSize < this.rowCount;
  }
  get loading(): boolean {
    return this.state.loading;
  }
  get appending(): boolean {
    return this.state.appending;
  }
  get initialized(): boolean {
    return this.state.initialized;
  }
  get sortField(): string | null {
    return this.state.sortField;
  }
  get sortDirection(): SortDirection {
    return this.state.sortDirection;
  }
  get columns(): GalleryColumn<T>[] {
    return this.config.columns;
  }
  get sortableColumns(): GalleryColumn<T>[] {
    return this.columns.filter((column) => column.sortable === true);
  }
  get pageSize(): number {
    const { pageSize } = this.config;
    return pageSize !== undefined && pageSize > 0
      ? pageSize
      : GALLERY_DEFAULT_PAGE_SIZE;
  }
  get refreshable(): boolean {
    return this.config.refreshable ?? true;
  }
  get searchable(): boolean {
    return this.config.searchable ?? true;
  }
  get locale(): string {
    return this.config.locale ?? GALLERY_DEFAULT_LOCALE;
  }
  get currency(): string {
    return this.config.currency ?? GALLERY_DEFAULT_CURRENCY;
  }
  get timeZone(): string {
    return this.config.timeZone ?? GALLERY_DEFAULT_TIME_ZONE;
  }

  // --- records ---------------------------------------------------------

  keyOf(record: T): string {
    const value: unknown = Reflect.get(
      record,
      this.config.key ?? GALLERY_DEFAULT_KEY,
    );
    return String(value);
  }

  column(key: string): GalleryColumn<T> | undefined {
    return this.columns.find((column) => column.key === key);
  }

  // --- loading ---------------------------------------------------------

  init(): Promise<boolean> {
    return this.loader.init();
  }

  fetch(): Promise<void> {
    return this.loader.fetch();
  }

  loadMore(): Promise<void> {
    return this.loader.more();
  }

  load(result: FetchResult<T>): void {
    this.loader.load(result);
  }

  /** What a fetch is handed, as the container stands, for a page. */
  private params(pageIndex: number): FetchParams {
    const { sortField, sortDirection } = this.state;
    return {
      pagination: { pageIndex, pageSize: this.pageSize },
      sorting:
        sortField === null
          ? []
          : [{ id: sortField, desc: sortDirection === "desc" }],
      query: this.query.text,
      filters: this.query.filters,
    };
  }

  /**
   * Lands the first page in the place of the records held, a fetch's, a
   * load's, or a refresh's alike, and marks the sync with the mark it
   * names, or with `at`, the time its request was made.
   */
  private land(result: FetchResult<T>, at: string): void {
    this.state.records = result.data;
    this.state.rowCount = result.rowCount;
    this.state.pages = 1;
    this.sync?.mark(result.since ?? at);
  }

  /**
   * Adds a further page to the records. The count is the page's own: it
   * is the later reading of how many the search leaves.
   */
  private append(result: FetchResult<T>): void {
    // A record that moved down a page since the one before was read is
    // held already.
    const held = new Set(this.records.map((record) => this.keyOf(record)));
    const added = result.data.filter((record) => !held.has(this.keyOf(record)));
    this.state.records = [...this.records, ...added];
    this.state.rowCount = result.rowCount;
    this.state.pages = this.pages + 1;
    this.emitter.emit("appended", {
      id: this.id,
      count: this.records.length,
      added: added.length,
      rowCount: this.rowCount,
      more: this.more,
    });
  }

  // --- search ----------------------------------------------------------

  /** The query changed what the records are: they are fetched anew. */
  private refilter(): void {
    if (!this.restoring) void this.fetch();
    this.emitter.emit("filtered", {
      id: this.id,
      query: this.query.text,
      filters: this.query.filters,
    });
  }

  // --- sorting ---------------------------------------------------------

  sortBy(field: string): void {
    if (this.sortField === field) {
      this.state.sortDirection = this.sortDirection === "asc" ? "desc" : "asc";
    } else {
      this.state.sortField = field;
      this.state.sortDirection = "asc";
    }
    void this.fetch();
    this.emitter.emit("sorted", {
      id: this.id,
      sortField: this.sortField,
      sortDirection: this.sortDirection,
    });
  }

  sortFieldFor(column: GalleryColumn<T>): string {
    return column.sortKey ?? column.key;
  }

  isSorted(column: GalleryColumn<T>): boolean {
    return this.sortField === this.sortFieldFor(column);
  }

  // --- views -----------------------------------------------------------

  snapshot(): Snapshot {
    return {
      sortField: this.state.sortField,
      sortDirection: this.state.sortDirection,
      clauses: this.state.clauses,
      interval: this.state.interval,
    };
  }

  restore(snapshot: Snapshot): void {
    this.state.sortField = snapshot.sortField;
    this.state.sortDirection = snapshot.sortDirection;
    this.sync?.setInterval(snapshot.interval);
    this.restoring = true;
    try {
      this.query.replace(snapshot.clauses);
    } finally {
      this.restoring = false;
    }
    if (this.initialized) void this.fetch();
    this.emitter.emit("restored", { id: this.id, snapshot: this.snapshot() });
  }
}
