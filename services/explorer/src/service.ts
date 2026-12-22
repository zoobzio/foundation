import type {
  Actions,
  Config,
  Event,
  Events,
  ExplorerBranch,
  ExplorerColumn,
  ExplorerFetchParams,
  ExplorerFetchResult,
  ExplorerFolder,
  ExplorerNode,
  Listener,
  Options,
  Service,
  Snapshot,
  SortDirection,
  State,
} from "./types";
import type { Service as Query } from "@zoobzio/query";
import type { Service as Sync } from "@zoobzio/sync";
import type { Emitter, KeyedLoader } from "@zoobzio/kit";

import { entries } from "objectively";
import { QueryService } from "@zoobzio/query";
import { SyncService } from "@zoobzio/sync";
import { makeEmitter, makeKeyedLoader, makeProxy } from "@zoobzio/kit";
import {
  EXPLORER_DEFAULT_CURRENCY,
  EXPLORER_DEFAULT_LOCALE,
  EXPLORER_DEFAULT_TIME_ZONE,
  EXPLORER_ROOT_ID,
  EXPLORER_STATE_FIELDS,
} from "./constants";
import {
  ancestors,
  childId,
  explorerId,
  explorerPath,
  fields,
  fileId,
  prune,
  within,
} from "./util";

/**
 * The headless explorer machine: a folder tree shown in one view, a
 * branch at a time. Owns the branches held, the folders that stand open,
 * the sort, the selection of folders and files, and the query over its
 * columns; delegates data loading to `wiring.fetch`, asked once per
 * branch, and joins the config's action descriptors to the handlers in
 * `wiring`.
 *
 * A branch is in view where every folder above it stands open. A branch
 * is fetched as it comes into view, several at once, each kept apart from
 * the others; a sort, a search, or `fetch` asks every branch in view
 * again.
 *
 * The service reads and writes the `state` container through the `options`
 * middleware. The container can be a plain object or a reactive proxy; the
 * service replaces each member as a whole. Each write emits `change`, and
 * the domain methods emit `updated`, `toggled`, and `filtered`. `on`
 * subscribes.
 *
 * Where the wiring names a `refresh`, the explorer has a sync: it polls
 * the refresh for what changed in each branch in view since that branch
 * was read, on the interval a visitor sets.
 */
export class ExplorerService<T> implements Service<T> {
  readonly columns: ExplorerColumn<T>[];
  readonly fileKey: keyof T;
  readonly actions: Service<T>["actions"];
  readonly folderActions: Service<T>["folderActions"];
  readonly bulkActions: Service<T>["bulkActions"];
  readonly query: Query;
  readonly sync: Sync | undefined;

  private readonly state: State<T>;
  private readonly emitter: Emitter<Events<T>> = makeEmitter();
  /** The order between the fetches and the refreshes of each branch. */
  private readonly loader: KeyedLoader;

  /**
   * Counts the fetches of the whole tree: `loading` is the last one's to
   * lower.
   */
  private run = 0;

  /**
   * Set while a snapshot is restored: it fetches once itself, so the query
   * it writes on the way does not fetch a second time.
   */
  private moving = false;

  constructor(
    public readonly id: string,
    public readonly config: Config<T>,
    state: State<T>,
    private readonly wiring: Actions<T>,
    options: Options<T> = {},
  ) {
    this.state = makeProxy(state, EXPLORER_STATE_FIELDS, options, this.emitter);

    this.columns = config.columns;
    this.fileKey = config.fileKey;
    this.actions = entries(config.actions ?? {}).map(([key, descriptor]) => ({
      ...descriptor,
      key,
      action: (row: T, path: string[]) => this.runAction(key, row, path),
    }));
    this.folderActions = entries(config.folderActions ?? {}).map(
      ([key, descriptor]) => ({
        ...descriptor,
        key,
        action: (folder: ExplorerFolder<T>, path: string[]) =>
          this.runFolderAction(key, folder, path),
      }),
    );
    this.bulkActions = entries(config.bulkActions ?? {}).map(
      ([key, descriptor]) => ({
        ...descriptor,
        key,
        action: (selected: Set<string>, folders: Set<string>) =>
          wiring.bulkActions?.[key]?.(selected, folders),
      }),
    );

    this.query = new QueryService(
      `${id}-query`,
      {
        fields: fields(this.filterableColumns, this.timeZone),
        ...(config.literals && { literals: config.literals }),
      },
      this.state,
    );
    this.query.on("changed", () => this.refilter());

    const { refresh } = wiring;
    this.loader = makeKeyedLoader<ExplorerFetchParams, ExplorerFetchResult<T>>(
      this.state,
      {
        params: (key) => this.params(key),
        fetch: (params) => wiring.fetch(params, this),
        ...(refresh && {
          refresh: (params, since) => refresh({ ...params, since }, this),
        }),
        since: (key) => this.state.branches[key]?.since ?? null,
        land: (key, result, at) => this.land(key, result, at),
        settled: (key) => this.emitUpdated(key),
      },
    );

    this.sync = refresh
      ? new SyncService(`${id}-sync`, config.sync ?? {}, this.state, {
          poll: () => this.poll(),
        })
      : undefined;
  }

  on<E extends Event<T>>(event: E, listener: Listener<T, E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get branches(): Record<string, ExplorerBranch<T>> {
    return this.state.branches;
  }
  get loading(): boolean {
    return this.state.loading;
  }
  get initialized(): boolean {
    return this.state.initialized;
  }
  get pending(): string[] {
    return this.state.pending;
  }
  get expanded(): string[] {
    return this.state.expanded;
  }
  get sortField(): string | null {
    return this.state.sortField;
  }
  get sortDirection(): SortDirection {
    return this.state.sortDirection;
  }
  get selected(): Set<string> {
    return this.state.selected;
  }
  get selectedFolders(): Set<string> {
    return this.state.selectedFolders;
  }
  get fileLabel(): keyof T {
    return this.config.fileLabel ?? this.columns[0]?.key ?? this.fileKey;
  }
  get refreshable(): boolean {
    return this.config.refreshable ?? true;
  }
  get searchable(): boolean {
    return this.config.searchable ?? true;
  }
  get locale(): string {
    return this.config.locale ?? EXPLORER_DEFAULT_LOCALE;
  }
  get currency(): string {
    return this.config.currency ?? EXPLORER_DEFAULT_CURRENCY;
  }
  get timeZone(): string {
    return this.config.timeZone ?? EXPLORER_DEFAULT_TIME_ZONE;
  }

  // --- derived ---------------------------------------------------------

  get nodes(): ExplorerNode<T>[] {
    return this.grow(EXPLORER_ROOT_ID, new Set(this.expanded));
  }

  /** The nodes of a branch: its folders, then its files. */
  private grow(id: string, open: Set<string>): ExplorerNode<T>[] {
    const branch = this.state.branches[id];
    if (!branch) return [];
    const path = explorerPath(id);
    return [
      ...branch.folders.map((folder): ExplorerNode<T> => {
        const key = childId(id, folder.key);
        return {
          key,
          kind: "folder",
          label: folder.label,
          path: [...path, folder.key],
          folder,
          ...(folder.link && { link: folder.link }),
          children: open.has(key) ? this.grow(key, open) : [],
        };
      }),
      ...branch.files.map((row): ExplorerNode<T> => {
        const to = this.config.link?.(row);
        return {
          key: fileId(id, this.keyOf(row)),
          kind: "file",
          label: this.labelOf(row),
          path,
          row,
          ...(to && { link: { to } }),
        };
      }),
    ];
  }

  /**
   * The ids of the branches in view: the root's, then that of each open
   * folder with every folder above it open.
   */
  private get visible(): string[] {
    const open = new Set(this.expanded);
    return [
      EXPLORER_ROOT_ID,
      ...this.expanded.filter((id) =>
        ancestors(id).every(
          (above) => above === EXPLORER_ROOT_ID || open.has(above),
        ),
      ),
    ];
  }

  /** The branches in view that are held. */
  private get shown(): [id: string, branch: ExplorerBranch<T>][] {
    return this.visible.flatMap((id) => {
      const branch = this.state.branches[id];
      return branch ? [[id, branch]] : [];
    });
  }

  get filterableColumns(): ExplorerColumn<T>[] {
    return this.columns.filter(
      (c) => c.filterable ?? (c.type !== "action" && c.type !== "image"),
    );
  }

  get sortableColumns(): ExplorerColumn<T>[] {
    return this.columns.filter((c) => c.sortable);
  }

  get isFiltered(): boolean {
    return this.state.clauses.length > 0;
  }

  get isAllSelected(): boolean {
    const shown = this.shown;
    if (!shown.some(([, b]) => b.folders.length || b.files.length)) {
      return false;
    }
    return shown.every(
      ([id, branch]) =>
        branch.folders.every((folder) =>
          this.selectedFolders.has(childId(id, folder.key)),
        ) && branch.files.every((row) => this.selected.has(this.keyOf(row))),
    );
  }

  get isIndeterminate(): boolean {
    if (!this.hasSelection) return false;
    return !this.isAllSelected;
  }

  get selectAllState(): boolean | "indeterminate" {
    if (this.isIndeterminate) return "indeterminate";
    return this.isAllSelected;
  }

  get hasSelection(): boolean {
    return this.selectionCount > 0;
  }

  get selectionCount(): number {
    return this.selected.size + this.selectedFolders.size;
  }

  get isSelectable(): boolean {
    return this.bulkActions.length > 0;
  }

  get hasActions(): boolean {
    return this.actions.length > 0;
  }

  get hasFolderActions(): boolean {
    return this.folderActions.length > 0;
  }

  get isEmpty(): boolean {
    const root = this.state.branches[EXPLORER_ROOT_ID];
    return (
      this.initialized &&
      !this.loading &&
      !root?.folders.length &&
      !root?.files.length
    );
  }

  keyOf(row: T): string {
    return String(row[this.fileKey]);
  }

  labelOf(row: T): string {
    return String(row[this.fileLabel]);
  }

  branch(id: string): ExplorerBranch<T> | undefined {
    return this.state.branches[id];
  }

  isExpanded(id: string): boolean {
    return this.expanded.includes(id);
  }

  isPending(id: string): boolean {
    return this.pending.includes(id);
  }

  // --- folders ---------------------------------------------------------

  expand(id: string): Promise<void> {
    return this.unfold([id]);
  }

  collapse(id: string): void {
    if (!this.isExpanded(id)) return;
    this.state.expanded = this.expanded.filter((other) => other !== id);
    this.emitToggled(id, false);
  }

  toggle(id: string): void {
    if (this.isExpanded(id)) this.collapse(id);
    else void this.expand(id);
  }

  collapseAll(): void {
    const open = this.expanded;
    if (!open.length) return;
    this.state.expanded = [];
    for (const id of open) this.emitToggled(id, false);
  }

  reveal(path: string[]): Promise<void> {
    return this.unfold(
      path.map((_, index) => explorerId(path.slice(0, index + 1))),
    );
  }

  /**
   * Opens folders, and fetches each branch that brings into view: theirs,
   * and those of the folders under them that were left open.
   */
  private async unfold(ids: string[]): Promise<void> {
    const opened = ids.filter(
      (id) => id !== EXPLORER_ROOT_ID && !this.isExpanded(id),
    );
    if (!opened.length) return;
    this.state.expanded = [...this.expanded, ...opened];
    for (const id of opened) this.emitToggled(id, true);
    await this.load(
      this.visible.filter((id) => opened.some((top) => within(id, top))),
    );
  }

  // --- search ----------------------------------------------------------

  private refilter(): void {
    if (!this.moving) void this.fetch();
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
  }

  sortFieldFor(col: ExplorerColumn<T>): string {
    return col.sortKey ?? String(col.key);
  }

  isSorted(col: ExplorerColumn<T>): boolean {
    return this.sortField === this.sortFieldFor(col);
  }

  // --- selection -------------------------------------------------------

  toggleRow(key: string): void {
    const next = new Set(this.selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.state.selected = next;
  }

  toggleFolder(id: string): void {
    const next = new Set(this.selectedFolders);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.state.selectedFolders = next;
  }

  toggleAll(): void {
    if (this.isAllSelected) {
      this.clearSelection();
      return;
    }
    const shown = this.shown;
    this.state.selected = new Set(
      shown.flatMap(([, branch]) => branch.files.map((row) => this.keyOf(row))),
    );
    this.state.selectedFolders = new Set(
      shown.flatMap(([id, branch]) =>
        branch.folders.map((folder) => childId(id, folder.key)),
      ),
    );
  }

  clearSelection(): void {
    this.state.selected = new Set();
    this.state.selectedFolders = new Set();
  }

  isRowSelected(row: T): boolean {
    return this.selected.has(this.keyOf(row));
  }

  isFolderSelected(id: string): boolean {
    return this.selectedFolders.has(id);
  }

  /**
   * Narrows the selection to the branches held: a file or a folder no
   * listing names any longer (a search hid it, a refresh found it gone,
   * its branch was forgotten) leaves the selection with it. A set that
   * loses nothing is left as it stands.
   */
  private pruneSelection(): void {
    const held = entries(this.state.branches);
    const files = prune(
      this.selected,
      held.flatMap(([, branch]) => branch.files.map((row) => this.keyOf(row))),
    );
    if (files !== this.selected) this.state.selected = files;
    const folders = prune(
      this.selectedFolders,
      held.flatMap(([id, branch]) =>
        branch.folders.map((folder) => childId(id, folder.key)),
      ),
    );
    if (folders !== this.selectedFolders) this.state.selectedFolders = folders;
  }

  // --- actions ---------------------------------------------------------

  runAction(key: string, row: T, path: string[]): void {
    this.wiring.actions?.[key]?.(row, path);
  }

  runFolderAction(
    key: string,
    folder: ExplorerFolder<T>,
    path: string[],
  ): void {
    this.wiring.folderActions?.[key]?.(folder, path);
  }

  runBulkAction(key: string): void {
    this.wiring.bulkActions?.[key]?.(this.selected, this.selectedFolders);
  }

  // --- views -----------------------------------------------------------

  snapshot(): Snapshot {
    return {
      sortField: this.state.sortField,
      sortDirection: this.state.sortDirection,
      clauses: this.state.clauses,
      interval: this.state.interval,
      expanded: this.state.expanded,
    };
  }

  restore(snapshot: Snapshot): void {
    this.state.sortField = snapshot.sortField;
    this.state.sortDirection = snapshot.sortDirection;
    this.state.expanded = [...snapshot.expanded];
    this.sync?.setInterval(snapshot.interval);
    this.moving = true;
    try {
      this.query.replace(snapshot.clauses);
    } finally {
      this.moving = false;
    }
    if (this.initialized) void this.fetch();
    this.emitter.emit("restored", { id: this.id, snapshot: this.snapshot() });
  }

  // --- loading ---------------------------------------------------------

  async init(): Promise<boolean> {
    if (this.initialized) return true;
    this.state.initialized = true;
    await this.fetch();
    return true;
  }

  async fetch(): Promise<void> {
    this.run += 1;
    const run = this.run;
    const visible = this.visible;
    // What was asked before is no longer what is asked for, and a branch
    // out of view is not asked again: it is fetched as it comes back.
    this.loader.drop();
    this.keep(new Set(visible));
    this.state.loading = true;
    try {
      await this.load(visible);
    } finally {
      if (run === this.run) this.state.loading = false;
    }
  }

  /**
   * Fetches branches together. Each lands as it comes back; where any
   * fails, the first failure is thrown once all have settled.
   */
  private load(ids: string[]): Promise<void> {
    return this.together(ids, (id) => this.loader.fetch(id));
  }

  /** The poll of the sync: a refresh of each branch in view, together. */
  private poll(): Promise<void> {
    return this.together(this.visible, (id) => this.loader.refresh(id));
  }

  private async together(
    ids: string[],
    ask: (id: string) => Promise<void>,
  ): Promise<void> {
    const settled = await Promise.allSettled(ids.map(ask));
    for (const result of settled) {
      if (result.status === "rejected") throw result.reason;
    }
  }

  /** What the fetch of a branch is handed, as the container stands. */
  private params(id: string): ExplorerFetchParams {
    return {
      path: explorerPath(id),
      sortField: this.sortField,
      sortDirection: this.sortDirection,
      query: this.query.text,
      filters: this.query.filters,
    };
  }

  /**
   * Whether a folder is still named: each branch held above it lists the
   * next folder of its trail. A branch not held says nothing.
   */
  private named(id: string): boolean {
    const keys = explorerPath(id);
    return [...ancestors(id), id].every((above, index, chain) => {
      const next = chain[index + 1];
      const branch = this.state.branches[above];
      if (next === undefined || !branch) return true;
      return branch.folders.some((folder) => folder.key === keys[index]);
    });
  }

  /**
   * Lands the listing of a branch, and marks it and the sync: the
   * result's own `since`, or `at`, the time its request was made, so a
   * change made while the request was out is not passed over. A folder
   * the listing no longer names is closed and forgotten with all under
   * it. A listing that comes back for a folder no longer named is dropped.
   */
  private land(id: string, result: ExplorerFetchResult<T>, at: string): void {
    if (!this.named(id)) return;
    const since = result.since ?? at;
    // The order of each section is the fetch's to decide.
    this.state.branches = {
      ...this.state.branches,
      [id]: { folders: result.folders, files: result.files, since },
    };
    this.keep();
    this.sync?.mark(since);
  }

  /**
   * Forgets the folders no longer named, and those outside `only` where
   * it is given: their branches, what is out for them, and their place
   * among the open folders (a folder outside `only` stays open). The
   * selection is then narrowed to what is left.
   */
  private keep(only?: Set<string>): void {
    const lost = (id: string) => id !== EXPLORER_ROOT_ID && !this.named(id);
    const held = Object.keys(this.state.branches);
    const dropped = held.filter(
      (id) => lost(id) || (only !== undefined && !only.has(id)),
    );
    if (dropped.length) {
      for (const id of dropped) this.loader.drop(id);
      const gone = new Set(dropped);
      this.state.branches = Object.fromEntries(
        entries(this.state.branches).filter(([id]) => !gone.has(id)),
      );
    }
    const open = this.expanded.filter((id) => !lost(id));
    if (open.length !== this.expanded.length) {
      for (const id of this.expanded) if (lost(id)) this.loader.drop(id);
      this.state.expanded = open;
    }
    this.pruneSelection();
  }

  private emitToggled(id: string, expanded: boolean): void {
    this.emitter.emit("toggled", {
      id: this.id,
      path: explorerPath(id),
      expanded,
    });
  }

  private emitUpdated(id: string): void {
    const branch = this.state.branches[id];
    this.emitter.emit("updated", {
      id: this.id,
      path: explorerPath(id),
      folders: branch?.folders.length ?? 0,
      files: branch?.files.length ?? 0,
    });
  }
}
