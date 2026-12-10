import type {
  Change as KitChange,
  ChangeEvents,
  Changers as KitChangers,
  Changes as KitChanges,
  Listener as KitListener,
  Middleware as KitMiddleware,
  Options as KitOptions,
  Step,
} from "@zoobzio/kit";

import type {
  AnyPlugin,
  Engine,
  HostClock,
  HostFetch,
  HostPrinter,
  HostTextMeasurer,
  Kernel,
  OpenSource,
} from "@embedpdf/core";
import type { SearchStatus } from "@embedpdf/plugin-search";
import type { StageConfig, ZoomModeValue } from "@embedpdf/plugin-stage";

/**
 * What the viewer opens: EmbedPDF's own source, the bytes of a file or
 * the address of one. What a reader produces.
 */
export type Source = OpenSource;

/**
 * What the viewer saves: the bytes of the document as it stands. What a
 * writer consumes.
 */
export type Bytes = Uint8Array;

/**
 * Config the consumer provides — pure serializable data: which features
 * the viewer offers. Every feature is on unless turned off. `selection`
 * is selecting the document's text; `search` is finding text in it;
 * `links` makes the document's own links work; `outline` is its table of
 * contents; `annotations` is marking the document up: highlighting its
 * text, drawing and writing on it, and noting it; `print` and `save` are
 * taking the document out of the viewer.
 * Pages, zoom, rotation, and the pointer's tools are not features: a
 * viewer without them shows nothing.
 */
export type Config = {
  selection?: boolean;
  search?: boolean;
  links?: boolean;
  outline?: boolean;
  annotations?: boolean;
  print?: boolean;
  save?: boolean;
};

/**
 * Where the viewer stands with its document: `idle` with none, `loading`
 * while one opens, `locked` where it waits for a password, `ready` once
 * it shows, and `error` where it could not be opened.
 */
export type Status = "idle" | "loading" | "locked" | "ready" | "error";

/**
 * Why a document could not be opened: EmbedPDF's code for it and the
 * message it gave.
 */
export type Failure = {
  code: string;
  message: string;
};

/**
 * How the zoom is decided: one of EmbedPDF's fit modes (`automatic`,
 * `fit-page`, `fit-width`, `fit-all`), or `custom` for a level that was
 * set.
 */
export type Mode = ZoomModeValue | "custom";

/** The view's rotation, clockwise, in degrees. Never written to the document. */
export type Rotation = 0 | 90 | 180 | 270;

/**
 * The search as a view reads it: the text asked for, where the search
 * stands, how many hits it has so far, and the active hit, counted from
 * one, zero with none.
 */
export type Search = {
  query: string;
  status: SearchStatus;
  hits: number;
  hit: number;
};

/**
 * How a search reads its text. Each is off unless turned on.
 */
export type Match = {
  case?: boolean;
  word?: boolean;
  regex?: boolean;
};

/**
 * One row of the outline, the document's table of contents, in the order
 * it reads: its key, its title, how deep it sits, whether it has entries
 * under it and whether they show, and whether it is where the view is.
 */
export type Entry = {
  key: string;
  title: string;
  depth: number;
  parent: boolean;
  open: boolean;
  current: boolean;
};

/**
 * One annotation of the document, in the order the document draws them:
 * its key, the page it is on, counted from one, its kind as the document
 * names it (`highlight`, `ink`, `free-text`, `text` for a note), the text
 * it carries, who wrote it, and whether it is selected. A reply to one, a
 * link, and a form's field are not among them.
 */
export type Annotation = {
  key: string;
  page: number;
  kind: string;
  text: string;
  author: string;
  selected: boolean;
};

/**
 * The box the pages are shown in, in CSS pixels.
 */
export type Size = {
  width: number;
  height: number;
};

/**
 * The state container the service reads and writes: where it stands with
 * its document and why it failed; the revision, which counts every
 * document it has shown; the page count and the current page, counted
 * from one; the zoom, its mode, and the view's rotation; the pointer's
 * tool; whether text is selected; the search; the rows of the outline;
 * and the annotations. The document itself is not here: it lives in the
 * engine, and `save` reads it. The container can be a plain object or a
 * reactive proxy.
 */
export type State = {
  status: Status;
  error: Failure | null;
  revision: number;
  pages: number;
  page: number;
  zoom: number;
  mode: Mode;
  rotation: Rotation;
  tool: string | null;
  selected: boolean;
  search: Search;
  outline: Entry[];
  annotations: Annotation[];
};

export type StateKey = keyof State;

export type Middleware = KitMiddleware<State>;
export type Options = KitOptions<State>;
export type Changes = KitChanges<State>;
export type Change<K extends StateKey = StateKey> = KitChange<State, K>;
export type Changers = KitChangers<State>;

/**
 * What a reader or writer may ask of the viewer, and what a view draws
 * through: the kernel it runs and the plugins it was built with, the
 * feature set's and then the consumer's. Any capability of EmbedPDF is
 * reached through the kernel.
 */
export type Context = {
  kernel: Kernel;
  plugins: AnyPlugin[];
};

/**
 * Ingestion: a source in the consumer's form `I`, as what the viewer
 * opens. Synchronous: the source may itself be a function that fetches,
 * which the viewer calls as it opens.
 */
export type Reader<I> = Step<I, Source, Context>;

/**
 * Consumption: the document's bytes as the consumer's form `O`.
 */
export type Writer<O> = Step<Bytes, O, Context>;

/**
 * A reader and a writer. What the viewer opens and what it saves differ
 * in form (a source in, bytes out), so this is not the kit's codec, which
 * turns around one form; its steps are the kit's all the same, and
 * `compose` chains them.
 */
export type Codec<I, O = Bytes> = {
  read: Reader<I>;
  write: Writer<O>;
};

/**
 * What the place the viewer runs in lends it: the clock its motion runs
 * on, the print dialog, the measuring of text, and the fetch a `url`
 * source downloads through. A browser passes `@embedpdf/web`'s; with
 * none, motion runs on timers, nothing prints, and the global `fetch`
 * downloads.
 */
export type Host = {
  clock?: HostClock;
  printer?: HostPrinter;
  measurer?: HostTextMeasurer;
  fetch?: HostFetch;
};

/**
 * The consumer-supplied behavior: the reader and writer; the engine, one
 * for the whole app, which the viewer borrows and never destroys; the
 * host; EmbedPDF's own settings of the stage (layout, spread, gaps,
 * alignment), passed through untouched; and any EmbedPDF plugins beyond
 * the feature set.
 */
export type Actions<I, O> = Codec<I, O> & {
  engine: Engine;
  host?: Host;
  stage?: StageConfig;
  plugins?: AnyPlugin[];
};

/**
 * Whether each command would apply as the viewer stands, mirroring the
 * commands by name. What a toolbar reads to disable a tool. Each read is
 * tied to the fields it depends on, so a reactive container recomputes it
 * as they move.
 */
export type Can = {
  next(): boolean;
  previous(): boolean;
  zoomIn(): boolean;
  zoomOut(): boolean;
  use(tool: string): boolean;
  find(): boolean;
  annotate(): boolean;
  print(): boolean;
  save(): boolean;
};

/**
 * The events of a pdf service, keyed by name.
 *
 * - `change`: a field of the container was written.
 * - `loaded`: a document opened and shows. `revision` is the new revision.
 * - `failed`: a document could not be opened.
 * - `closed`: the document was closed.
 */
export type Events = ChangeEvents<State> & {
  loaded: [event: { id: string; revision: number; pages: number }];
  failed: [event: { id: string; error: Failure }];
  closed: [event: { id: string }];
};

export type Event = keyof Events;

export type Listener<E extends Event> = KitListener<Events, E>;

/**
 * The viewer machine: one document, opened through the reader, saved
 * through the writer, walked through the commands.
 */
export type Service<I, O> = {
  readonly id: string;
  readonly config: Config;
  readonly context: Context;

  readonly status: Status;
  readonly error: Failure | null;
  readonly revision: number;
  readonly pages: number;
  readonly page: number;
  readonly zoom: number;
  readonly mode: Mode;
  readonly rotation: Rotation;
  readonly tool: string | null;
  readonly selected: boolean;
  readonly search: Search;
  readonly outline: Entry[];
  readonly annotations: Annotation[];

  /** The id the kernel knows the open document by, for a view's own calls. */
  readonly document: string | null;

  /** Whether each command would apply as the viewer stands. */
  readonly can: Can;

  /**
   * Opens a source through the reader, in place of the document that is
   * open. Resolves `true` once it shows or waits for its password, and
   * `false` where it failed, which `status` and `error` then say, or
   * where a later `load` or a `close` overtook it.
   */
  load(source: I): Promise<boolean>;
  /** Opens a locked document with its password. `false` on a wrong one. */
  unlock(password: string): Promise<boolean>;
  /** Closes the document. The viewer is `idle` again. */
  close(): Promise<void>;
  /** The document in the consumer's form, through the writer. */
  save(): Promise<O>;
  /** Hands the document to the host's print dialog. */
  print(): Promise<boolean>;

  /** Goes to a page, counted from one. Refused outside the document. */
  go(page: number): boolean;
  next(): boolean;
  previous(): boolean;
  /** Sets the zoom: a level (`1` is actual size) or a fit mode. */
  scale(to: number | Exclude<Mode, "custom">): boolean;
  zoomIn(): boolean;
  zoomOut(): boolean;
  /** Turns the view a quarter, clockwise unless `-90`. */
  rotate(by?: 90 | -90): boolean;
  /**
   * Makes a tool the pointer's: `pointer` selects, `pan` drags the view,
   * and each of the annotation tools (`highlight`, `ink`, `note`, …) makes
   * what it is named for where the pointer next works.
   */
  use(tool: string): boolean;
  /** Tells the stage the box it is shown in. A view's stage does this itself. */
  resize(size: Size): boolean;

  /**
   * Searches the document, in place of the search that stands. Resolves
   * with the number of hits. An empty text clears the search.
   */
  find(text: string, match?: Match): Promise<number>;
  /** Moves to a hit and brings it into view: the next, the previous, or one counted from one. */
  hit(to: "next" | "previous" | number): boolean;
  /** Clears the selection of text. */
  deselect(): boolean;

  /** Reads the outline, once. Its rows land in `outline`. */
  contents(): Promise<boolean>;
  /** Shows or hides the entries under one; with no `open`, the other of what it is. */
  expand(key: string, open?: boolean): boolean;
  /** Goes where an entry of the outline points. */
  follow(key: string): boolean;

  /**
   * Selects an annotation and brings it into view; `null` selects none.
   * Refused for a key the document does not have.
   */
  pick(key: string | null): boolean;
  /** Sets the text an annotation carries. `false` where it may not be changed. */
  note(key: string, text: string): Promise<boolean>;
  /**
   * Deletes an annotation, with its replies; with no key, the ones
   * selected. `false` where there is none, or it may not be deleted.
   */
  erase(key?: string): Promise<boolean>;

  destroy(): Promise<void>;

  on<E extends Event>(event: E, listener: Listener<E>): () => void;
};
