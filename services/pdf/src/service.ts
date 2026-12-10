import type {
  Actions,
  Annotation,
  Can,
  Config,
  Context,
  Entry,
  Event,
  Events,
  Failure,
  Listener,
  Match,
  Mode,
  Options,
  Rotation,
  Search,
  Service,
  Size,
  State,
  Status,
} from "./types";
import type { Emitter } from "@zoobzio/kit";
import type { AnyPlugin, Kernel } from "@embedpdf/core";
import type { AnnotationRef } from "@embedpdf/plugin-annotation";
import type { OutlineItemRef } from "@embedpdf/plugin-outline";

import { createKernel } from "@embedpdf/core";
import { AnnotationToken, annotationState } from "@embedpdf/plugin-annotation";
import { InteractionToken } from "@embedpdf/plugin-interaction";
import { OutlineToken, outlineState } from "@embedpdf/plugin-outline";
import { SearchToken, searchState } from "@embedpdf/plugin-search";
import { SelectionToken } from "@embedpdf/plugin-selection";
import { stageState } from "@embedpdf/plugin-stage";
import { StageToken } from "@embedpdf/plugin-stage/contract/host";
import { makeEmitter, makeProxy } from "@zoobzio/kit";
import { PDF_NO_SEARCH, PDF_STATE_FIELDS } from "./constants";
import { createPdfState } from "./state";
import {
  annotations,
  entries,
  failure,
  features,
  listed,
  mark,
  query,
  sameAnnotations,
  sameEntries,
  sameSearch,
  search,
} from "./util";

/**
 * The headless viewer machine. Owns one EmbedPDF kernel, built from the
 * feature set and the consumer's plugins over the engine the consumer
 * lends, with no DOM: the kernel opens the document, walks it, and
 * searches it with nothing drawn, and a view draws the pages through
 * `context.kernel`. Delegates the document's form to `actions`: the
 * reader turns a source into what the kernel opens, the writer turns the
 * document's bytes into the consumer's.
 *
 * The service reads and writes the `state` container through the
 * `options` middleware. The container holds what a view reads of the
 * kernel, never the document: the kernel says when anything of its own
 * changed, and the service writes each field that then differs. Each
 * write emits `change`; the lifecycle emits `loaded`, `failed`, and
 * `closed`. `on` subscribes.
 */
export class PdfService<I, O> implements Service<I, O> {
  public readonly config: Config;
  public readonly context: Context;
  public readonly can: Can;

  private readonly state: State;
  private readonly kernel: Kernel;
  private readonly emitter: Emitter<Events> = makeEmitter();
  /**
   * What moves between calls: the id the kernel knows the open document
   * by, the count of loads, which tells a load that was overtaken, the
   * cancel of the load that is out, and the stop of the kernel's
   * subscription. One object, since the service itself takes no new key.
   */
  private readonly held: {
    document: string | null;
    ticket: number;
    cancel: AbortController | null;
    stop: () => void;
  };
  /** The outline's entries by key, as the last sync read them. */
  private readonly refs = new Map<string, OutlineItemRef>();
  /** The annotations by key, as the last sync read them. */
  private readonly marks = new Map<string, AnnotationRef>();

  constructor(
    public readonly id: string,
    config: Config,
    state: State,
    private readonly actions: Actions<I, O>,
    options: Options = {},
  ) {
    this.config = Object.freeze({ ...config });
    this.state = makeProxy(state, PDF_STATE_FIELDS, options, this.emitter);

    // The feature set's plugins first: a consumer's plugin may lean on
    // any of them.
    const plugins: AnyPlugin[] = [
      ...features(config, actions.stage),
      ...(actions.plugins ?? []),
    ];
    this.kernel = createKernel({
      engine: actions.engine,
      plugins,
      ...actions.host,
    });
    this.context = { kernel: this.kernel, plugins };
    this.can = this.checks();
    this.held = {
      document: null,
      ticket: 0,
      cancel: null,
      stop: this.kernel.subscribe(() => {
        this.sync();
      }),
    };

    // A non-extensible object is never wrapped by a reactive proxy (Vue
    // skips non-extensible targets), so the kernel stays raw however the
    // consumer holds the service. Its plugins compare their own objects
    // by identity, which a proxy would break.
    Object.preventExtensions(this);
  }

  on<E extends Event>(event: E, listener: Listener<E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get status(): Status {
    return this.state.status;
  }
  get error(): Failure | null {
    return this.state.error;
  }
  get revision(): number {
    return this.state.revision;
  }
  get pages(): number {
    return this.state.pages;
  }
  get page(): number {
    return this.state.page;
  }
  get zoom(): number {
    return this.state.zoom;
  }
  get mode(): Mode {
    return this.state.mode;
  }
  get rotation(): Rotation {
    return this.state.rotation;
  }
  get tool(): string | null {
    return this.state.tool;
  }
  get selected(): boolean {
    return this.state.selected;
  }
  get search(): Search {
    return this.state.search;
  }
  get outline(): Entry[] {
    return this.state.outline;
  }
  get annotations(): Annotation[] {
    return this.state.annotations;
  }

  /** Tied to the revision, so a reactive container follows a new document. */
  get document(): string | null {
    void this.revision;
    void this.status;
    return this.held.document;
  }

  // --- kernel ----------------------------------------------------------

  /** The id of the document, once it shows. */
  private get shown(): string | null {
    return this.status === "ready" ? this.held.document : null;
  }

  private get stage() {
    const id = this.shown;
    return id ? this.kernel.tryCapability(StageToken, id) : null;
  }

  private get tools() {
    const id = this.shown;
    return id ? this.kernel.tryCapability(InteractionToken, id) : null;
  }

  private get selection() {
    const id = this.shown;
    if (!id || this.config.selection === false) return null;
    return this.kernel.tryCapability(SelectionToken, id);
  }

  private get searcher() {
    const id = this.shown;
    if (!id || this.config.search === false) return null;
    return this.kernel.tryCapability(SearchToken, id);
  }

  private get contentsOf() {
    const id = this.shown;
    if (!id || this.config.outline === false) return null;
    return this.kernel.tryCapability(OutlineToken, id);
  }

  private get annotator() {
    const id = this.shown;
    if (!id || this.config.annotations === false) return null;
    return this.kernel.tryCapability(AnnotationToken, id);
  }

  /** Writes a field where it differs from the one held. */
  private put<K extends keyof State>(
    field: K,
    value: State[K],
    same: (a: State[K], b: State[K]) => boolean = Object.is,
  ): void {
    if (!same(this.state[field], value)) this.state[field] = value;
  }

  /**
   * Reads the kernel into the container: every field a view reads, each
   * written only where it differs, so a change of the kernel that moved
   * nothing a view reads writes nothing. With no document shown, the
   * fields rest where `reset` left them.
   */
  private sync(): void {
    if (!this.shown) return;
    const stage = this.stage;
    if (stage) {
      const view = stageState.read(stage);
      this.put("pages", view.pageCount);
      this.put("page", view.pageCount > 0 ? view.currentPageIndex + 1 : 0);
      this.put("zoom", view.zoomLevel);
      this.put("mode", view.zoomMode);
      this.put("rotation", view.viewRotation);
    }
    this.put("tool", this.tools?.getActiveToolId() ?? null);
    this.put("selected", this.selection?.hasSelection() ?? false);
    const searcher = this.searcher;
    this.put(
      "search",
      searcher ? search(searchState.read(searcher)) : { ...PDF_NO_SEARCH },
      sameSearch,
    );
    const contents = this.contentsOf;
    const outline = contents ? outlineState.read(contents) : null;
    this.refs.clear();
    for (const row of outline?.rows ?? []) {
      this.refs.set(String(row.item.ref.objectNumber), row.item.ref);
    }
    this.put("outline", outline ? entries(outline) : [], sameEntries);
    this.list();
  }

  /**
   * Reads the annotations into the container, the ones the viewer lists,
   * and keeps the ref of each by its key.
   */
  private list(): void {
    const id = this.shown;
    const annotator = this.annotator;
    const records = id && annotator ? annotator.list().filter(listed) : [];
    const selected = new Set(
      annotator
        ? annotationState.read(annotator).selected.map(({ ref }) => mark(ref))
        : [],
    );
    this.marks.clear();
    for (const record of records) this.marks.set(mark(record.ref), record.ref);
    this.put(
      "annotations",
      annotations(
        records,
        (record) => this.kernel.documents.getPageIndex(record.page, id!) + 1,
        selected,
      ),
      sameAnnotations,
    );
  }

  /** Puts every field but the revision back where a fresh container has it. */
  private reset(status: Status, error: Failure | null = null): void {
    const fresh = createPdfState();
    this.refs.clear();
    this.marks.clear();
    this.put("status", status);
    this.put("error", error);
    this.put("pages", fresh.pages);
    this.put("page", fresh.page);
    this.put("zoom", fresh.zoom);
    this.put("mode", fresh.mode);
    this.put("rotation", fresh.rotation);
    this.put("tool", fresh.tool);
    this.put("selected", fresh.selected);
    this.put("search", fresh.search, sameSearch);
    this.put("outline", fresh.outline, sameEntries);
    this.put("annotations", fresh.annotations, sameAnnotations);
  }

  /** Closes a document of the kernel. A document already gone is no failure. */
  private async drop(id: string | null): Promise<void> {
    if (!id || !this.kernel.documents.has(id)) return;
    await this.kernel.documents.close(id).catch(() => undefined);
  }

  // --- document --------------------------------------------------------

  /**
   * Opens a source through the reader. The document that was open is
   * closed first, and a load still out is cancelled: the last one asked
   * for is the one that shows. A failure lands in `status` and `error`
   * and emits `failed`; it does not reject, since a view shows it either
   * way. The reader's own throw does reach the caller, as nothing was
   * asked of the kernel yet.
   */
  async load(source: I): Promise<boolean> {
    const input = this.actions.read(source, this.context);
    const ticket = ++this.held.ticket;
    const cancel = new AbortController();
    this.held.cancel?.abort();
    this.held.cancel = cancel;
    const previous = this.held.document;
    this.held.document = null;
    this.reset("loading");

    let opened: string | null = null;
    try {
      await this.kernel.start();
      await this.drop(previous);
      const result = await this.kernel.documents.open(input, {
        signal: cancel.signal,
      });
      opened = result.document.id;
      if (ticket !== this.held.ticket) {
        await this.drop(opened);
        return false;
      }
      this.held.document = opened;
      if (result.document.status === "locked") {
        this.put("status", "locked");
        return true;
      }
      this.land();
      return true;
    } catch (error) {
      if (ticket !== this.held.ticket) return false;
      // A document that failed keeps its place in the kernel until it is
      // closed; the service holds one document, so it goes.
      for (const info of this.kernel.documents.list()) {
        if (info.status === "error") await this.drop(info.id);
      }
      const reason = failure(error);
      this.reset("error", reason);
      this.emitter.emit("failed", { id: this.id, error: reason });
      return false;
    }
  }

  /** The document shows: a new revision, the kernel read in, `loaded`. */
  private land(): void {
    this.state.status = "ready";
    this.state.revision = this.revision + 1;
    this.sync();
    this.emitter.emit("loaded", {
      id: this.id,
      revision: this.revision,
      pages: this.pages,
    });
  }

  /** Refused where the document is not locked, and on a wrong password. */
  async unlock(password: string): Promise<boolean> {
    const id = this.held.document;
    if (this.status !== "locked" || !id) return false;
    try {
      await this.kernel.documents.unlock(id, { password });
    } catch {
      return false;
    }
    if (this.held.document !== id) return false;
    this.land();
    return true;
  }

  async close(): Promise<void> {
    const id = this.held.document;
    const idle = this.status === "idle";
    this.held.ticket += 1;
    this.held.cancel?.abort();
    this.held.cancel = null;
    this.held.document = null;
    this.reset("idle");
    await this.drop(id);
    if (!idle) this.emitter.emit("closed", { id: this.id });
  }

  /** Rejects where saving is off, and with no document shown. */
  async save(): Promise<O> {
    const id = this.shown;
    if (!id || this.config.save === false) {
      throw new Error(`pdf "${this.id}" has no document to save`);
    }
    const document = await this.kernel.documents.download(id);
    return this.actions.write(document, this.context);
  }

  /** Refused where printing is off, with no document, and with no printer. */
  async print(): Promise<boolean> {
    const id = this.shown;
    if (!id || !this.can.print()) return false;
    await this.kernel.documents.print(id);
    return true;
  }

  // --- checks ----------------------------------------------------------

  /**
   * The `can` reads. Each reads the fields its answer follows before it
   * asks the kernel, so a reactive container tracks them.
   */
  private checks(): Can {
    return {
      next: () => this.page < this.pages && this.stage !== null,
      previous: () => this.page > 1 && this.stage !== null,
      zoomIn: () => {
        void this.zoom;
        return this.stage?.canZoomIn() ?? false;
      },
      zoomOut: () => {
        void this.zoom;
        return this.stage?.canZoomOut() ?? false;
      },
      use: (tool) => {
        void this.tool;
        return this.tools?.canUseTool(tool) ?? false;
      },
      find: () => this.searcher?.canSearch() ?? false,
      annotate: () => this.annotator?.canCreate() ?? false,
      print: () => {
        const id = this.shown;
        if (!id || this.config.print === false) return false;
        return this.kernel.documents.canPrint(id);
      },
      save: () => {
        const id = this.shown;
        if (!id || this.config.save === false) return false;
        return this.kernel.documents.canDownload(id);
      },
    };
  }

  // --- view ------------------------------------------------------------

  /** Refused for a page the document does not have. */
  go(page: number): boolean {
    const stage = this.stage;
    if (!stage || !Number.isInteger(page)) return false;
    if (page < 1 || page > this.pages) return false;
    stage.goToPage(page - 1);
    return true;
  }

  next(): boolean {
    return this.go(this.page + 1);
  }

  previous(): boolean {
    return this.go(this.page - 1);
  }

  /** Refused for a level that is no positive number. */
  scale(to: number | Exclude<Mode, "custom">): boolean {
    const stage = this.stage;
    if (!stage) return false;
    if (typeof to === "number") {
      if (!Number.isFinite(to) || to <= 0) return false;
      stage.zoomTo(to);
    } else {
      stage.zoomTo({ mode: to });
    }
    return true;
  }

  zoomIn(): boolean {
    const stage = this.stage;
    if (!stage?.canZoomIn()) return false;
    stage.zoomIn();
    return true;
  }

  zoomOut(): boolean {
    const stage = this.stage;
    if (!stage?.canZoomOut()) return false;
    stage.zoomOut();
    return true;
  }

  rotate(by: 90 | -90 = 90): boolean {
    const stage = this.stage;
    if (!stage) return false;
    stage.rotateViewBy(by);
    return true;
  }

  /** Refused for a tool the viewer does not have, or cannot use now. */
  use(tool: string): boolean {
    const tools = this.tools;
    if (!tools?.hasTool(tool) || !tools.canUseTool(tool)) return false;
    tools.activateTool(tool);
    return true;
  }

  resize(size: Size): boolean {
    const stage = this.stage;
    if (!stage) return false;
    stage.setViewportSize(size);
    return true;
  }

  // --- text ------------------------------------------------------------

  /**
   * Resolves with zero where search is off, with no document, and for a
   * search a later one replaced.
   */
  async find(text: string, match?: Match): Promise<number> {
    const searcher = this.searcher;
    if (!searcher) return 0;
    if (text === "") {
      searcher.clear();
      return 0;
    }
    const result = await searcher.search(query(text, match));
    return result.status === "complete" ? result.hitCount : 0;
  }

  /** Refused with no hit to move to. */
  hit(to: "next" | "previous" | number): boolean {
    const searcher = this.searcher;
    if (!searcher || this.search.hits === 0) return false;
    if (to === "next") return searcher.nextHit() !== null;
    if (to === "previous") return searcher.previousHit() !== null;
    if (!Number.isInteger(to) || to < 1 || to > this.search.hits) return false;
    return searcher.goToHit(to - 1) !== null;
  }

  deselect(): boolean {
    const selection = this.selection;
    if (!selection?.hasSelection()) return false;
    selection.clear();
    return true;
  }

  // --- outline ---------------------------------------------------------

  /** Resolves `false` where the outline is off, and with no document. */
  async contents(): Promise<boolean> {
    const contents = this.contentsOf;
    if (!contents) return false;
    await contents.ensureLoaded();
    this.sync();
    return true;
  }

  /** Refused for a key the outline does not show. */
  expand(key: string, open?: boolean): boolean {
    const contents = this.contentsOf;
    const ref = this.refs.get(key);
    if (!contents || !ref) return false;
    if (open === undefined) contents.toggle(ref);
    else if (open) contents.expand(ref);
    else contents.collapse(ref);
    return true;
  }

  follow(key: string): boolean {
    const contents = this.contentsOf;
    const ref = this.refs.get(key);
    if (!contents || !ref) return false;
    contents.activate(ref);
    return true;
  }

  // --- annotations -----------------------------------------------------

  /** Refused where annotations are off, and for a key the document lacks. */
  pick(key: string | null): boolean {
    const annotator = this.annotator;
    if (!annotator) return false;
    if (key === null) {
      annotator.selection.clear();
      return true;
    }
    const ref = this.marks.get(key);
    const record = ref ? annotator.get(ref) : null;
    if (!ref || !record) return false;
    annotator.selection.select([ref]);
    this.stage?.reveal(record.page, { rect: record.rect });
    return true;
  }

  /** Resolves `false` for a key the document lacks, and where it is locked. */
  async note(key: string, text: string): Promise<boolean> {
    const annotator = this.annotator;
    const ref = this.marks.get(key);
    if (!annotator || !ref || !annotator.canUpdate(ref)) return false;
    try {
      await annotator.update(ref, { contents: text });
    } catch {
      return false;
    }
    this.sync();
    return true;
  }

  /**
   * Resolves `false` with nothing to delete, and where what was named may
   * not be deleted.
   */
  async erase(key?: string): Promise<boolean> {
    const annotator = this.annotator;
    if (!annotator) return false;
    try {
      if (key === undefined) {
        if (annotator.selection.getSelected().length === 0) return false;
        await annotator.selection.delete();
      } else {
        const ref = this.marks.get(key);
        if (!ref || !annotator.canDelete(ref)) return false;
        await annotator.delete(ref);
      }
    } catch {
      return false;
    }
    this.sync();
    return true;
  }

  // --- lifecycle -------------------------------------------------------

  /**
   * Closes the document and takes the kernel down. The engine is the
   * consumer's, and stays up.
   */
  async destroy(): Promise<void> {
    const open = this.status !== "idle";
    this.held.ticket += 1;
    this.held.cancel?.abort();
    this.held.cancel = null;
    this.held.document = null;
    this.held.stop();
    this.reset("idle");
    await this.kernel.destroy();
    if (open) this.emitter.emit("closed", { id: this.id });
  }
}
