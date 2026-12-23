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
import type { ZodType, input, output } from "zod";

/**
 * The renderers there are, by key: what each draws, as `props`, and every
 * setting it has, as `draw`. Empty here: a layer that draws blocks adds
 * its catalogue by declaration merging, and an app adds its own the same
 * way.
 *
 * ```ts
 * declare module "@zoobzio/blocks" {
 *   interface Renderers {
 *     quote: { props: { text: string }; draw: { align: "start" | "center" } };
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Renderers {}

/**
 * The adapters of the app, by the `type` a block names one with. Empty
 * here: the app adds each by declaration merging, as the type of the
 * adapter it defined, and every block, payload, and draw is typed by it.
 *
 * ```ts
 * declare module "@zoobzio/blocks" {
 *   interface Adapters {
 *     sermon: typeof sermon;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Adapters {}

/**
 * What the blocks are fetched in: what was captured of where they are
 * drawn, the address of a page and the parameters read off it, say.
 * Empty here: the layer that captures it adds its members by declaration
 * merging, and an app adds its own the same way. Data that survives
 * JSON, so a block fetched as a page is built is asked the same of by
 * the visitor.
 *
 * ```ts
 * declare module "@zoobzio/blocks" {
 *   interface Context {
 *     params: Record<string, string>;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Context {}

/** The key of a renderer. */
export type RendererKey = keyof Renderers & string;

/** The `type` of a block: the key of its adapter. */
export type AdapterKey = keyof Adapters & string;

/** What a renderer draws: what an adapter's fetch answers with. */
export type PropsOf<R extends RendererKey> = Renderers[R] extends {
  props: infer P;
}
  ? P
  : never;

/** Every setting of a renderer. */
export type DrawOf<R extends RendererKey> = Renderers[R] extends {
  draw: infer D;
}
  ? D
  : never;

/** The renderer an adapter is tied to. */
export type RendererOf<K extends AdapterKey> = Adapters[K] extends {
  renderer: infer R extends RendererKey;
}
  ? R
  : never;

/** The payload of a block of a type, as it is stored: its schema's input. */
export type PayloadOf<K extends AdapterKey> = Adapters[K] extends {
  schema: infer S extends ZodType;
}
  ? input<S>
  : never;

/**
 * A value with every member optional, all the way down. An array is kept
 * whole: it is replaced, never merged.
 */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

/**
 * How the service treats a block, whatever draws it.
 *
 * - `watch`: whether the block is fetched again when its payload changes.
 * - `failure`: what a block that fails does to a fetch of them all.
 *   `isolate` marks the block and leaves the rest; `throw` marks it, lets
 *   the rest settle, and rejects the fetch.
 */
export type Settings = {
  watch: boolean;
  failure: "isolate" | "throw";
};

/**
 * What an adapter is called where its type is on offer: a `label` and a
 * `description` a builder lists it by. Display only, and each optional:
 * an adapter with no label is listed by its type. An interface, so a
 * layer that draws icons adds one by declaration merging.
 */
export interface AdapterMeta {
  label?: Text;
  description?: Text;
}

/**
 * An adapter: one `type` of block. It is tied to one renderer, reads a
 * block's payload through its schema, and answers it with what the
 * renderer draws. The payload is a query: a slug, a limit, or the content
 * itself, which a fetch then hands straight back. `draw` is the adapter's
 * own settings over the renderer's defaults, which a block overrides in
 * turn. `label` and `description` are what a builder lists it by.
 *
 * `context` is what the adapter reads of the context its blocks are
 * fetched in, as a schema of it: the one parameter of an address, say.
 * An adapter with none is handed nothing of the context, and its blocks
 * are not fetched again as the context changes.
 */
export interface Adapter<
  R extends RendererKey = RendererKey,
  S extends ZodType = ZodType,
  C extends ZodType = ZodType,
> extends AdapterMeta {
  renderer: R;
  schema: S;
  /**
   * A Zod schema of what the adapter reads of the context. What it
   * yields is all the fetch is handed, and all a block is fetched again
   * for: a schema names what it reads and no more.
   */
  context?: C;
  draw?: DeepPartial<DrawOf<R>>;
  /**
   * Answers a payload, already through the schema, with what the
   * adapter reads of the context, through its own: `undefined` for an
   * adapter that reads none. May answer at once: a value is awaited as a
   * promise is.
   */
  fetch: (
    payload: output<S>,
    context: output<C>,
  ) => PropsOf<R> | Promise<PropsOf<R>>;
  /**
   * The other way: a block's payload, as it is stored, with what was
   * edited of what the renderer draws written into it. It is handed the
   * members that were edited alone, each as the renderer draws it, and a
   * member that is there and `undefined` was taken away. It answers with
   * the whole payload, which is stored and fetched as any other. An
   * adapter with none is not edited where it is drawn: what its fetch
   * answers with is not what its payload holds, a query's answer, say,
   * and its blocks are edited through their form alone.
   */
  write?: (payload: input<S>, props: Partial<PropsOf<R>>) => input<S>;
}

/**
 * A block with nothing known of its type: what the service reads, and
 * what a block is where the app declares no adapters.
 */
export type AnyBlock = {
  id: string;
  type: string;
  payload: unknown;
  draw?: object;
  settings?: Partial<Settings>;
};

/** A block of one type. */
export type BlockOf<K extends AdapterKey> = {
  id: string;
  /** The discriminator: which adapter answers the payload. */
  type: K;
  /** The query the adapter's fetch is handed. */
  payload: PayloadOf<K>;
  /** Settings of the renderer, over the adapter's and the renderer's own. */
  draw?: DeepPartial<DrawOf<RendererOf<K>>>;
  /** Settings of the service for this block, over the config's. */
  settings?: Partial<Settings>;
};

/**
 * A block: `{ id, type, payload, draw, settings }`, data that survives
 * JSON. The union over the app's adapters, which `type` discriminates.
 */
export type Block = [AdapterKey] extends [never]
  ? AnyBlock
  : { [K in AdapterKey]: BlockOf<K> }[AdapterKey];

/** A block to insert: its id may be left for the service to make. */
export type Draft = Block extends infer B
  ? B extends { id: string }
    ? Omit<B, "id"> & { id?: string }
    : never
  : never;

/** What an update changes of a block: any of all but its id and type. */
export type Patch = Block extends infer B
  ? B extends { id: string }
    ? Partial<Omit<B, "id" | "type">>
    : never
  : never;

/** The adapters as the service is handed them: one under every type. */
export type Registry = [AdapterKey] extends [never]
  ? Record<string, Adapter>
  : { [K in AdapterKey]: Adapters[K] };

/**
 * An adapter on offer: the adapter, under the `type` a block names it
 * with. What a builder lists to add a block from, and reads a block's
 * schema and renderer from.
 */
export type Offer = Adapter & { type: string };

/**
 * Where a block stands. `idle`: never fetched. `pending`: a fetch is out.
 * `ready`: its props are held. `failed`: its last fetch failed.
 */
export type Status = "idle" | "pending" | "ready" | "failed";

/**
 * What a block was last fetched with, each as a value that moves when
 * it does: its payload, and what its adapter read of the context, null
 * for an adapter that reads none.
 */
export type Asked = {
  payload: string;
  context: string | null;
};

/**
 * What the service holds of one block's fetch: data that survives JSON,
 * so a container filled as a page is built carries to the visitor. The
 * props of a block fetched again stay until the new ones land, where it
 * is fetched in the context they were answered in; a failure drops them,
 * and so does a fetch in another context. `error` is the failure's
 * message. `asked` is what the block was last fetched with: it is held
 * here, and not by a service, so every service over the container knows
 * what an entry answers. An entry put there by another hand has none.
 */
export type Entry = {
  status: Status;
  props: unknown;
  error: string | null;
  asked?: Asked;
};

/**
 * A block as a view draws it: the renderer its adapter names, where it
 * stands, the props held for it, and its draw, the block's own over the
 * adapter's. `renderer` is `null` for a type with no adapter.
 */
export type Resolved = {
  id: string;
  type: string;
  renderer: RendererKey | null;
  status: Status;
  props: unknown;
  draw: object;
  error: string | null;
  settings: Settings;
};

/**
 * What a blocks service holds of what was fetched, as data that survives
 * JSON: every block's entry, by the block's id, and whether the first
 * fetch of them all settled. What `snapshot` answers with and `restore`
 * takes: what was fetched where a page was built, carried to where it is
 * drawn.
 */
export type Snapshot = {
  entries: Record<string, Entry>;
  initialized: boolean;
};

/**
 * Config the consumer provides, pure serializable data: the settings
 * every block starts from.
 */
export type Config = {
  settings?: Partial<Settings>;
};

/**
 * The state container the service reads and writes. The container can be
 * a plain object or a reactive proxy. The service replaces each member as
 * a whole, so a proxy tracks every change.
 *
 * `entries` is keyed by block id; a block with none is `idle`.
 * `blocks` is the list, unless the service was handed a `source`: the
 * list is then the source's, and this one is left as it was made.
 */
export type State = {
  blocks: Block[];
  entries: Record<string, Entry>;
  loading: boolean;
  initialized: boolean;
};

export type StateKey = keyof State;

export type Middleware = KitMiddleware<State>;
export type Options = KitOptions<State>;
export type Changes = KitChanges<State>;
export type Change<K extends StateKey = StateKey> = KitChange<State, K>;
export type Changers = KitChangers<State>;

/**
 * Where the list of blocks is held, where it is not the service's own
 * container: `read` answers with the list as it stands, and `write` is
 * handed the whole list each time the service changes it. What holds
 * the list is then the one place it is held: the service keeps no copy,
 * and holds only what was fetched for each block.
 */
export type Source = {
  read: () => Block[];
  write: (blocks: Block[]) => void;
};

/**
 * The consumer-supplied behavior: the adapters, by type, how a new
 * block is named, the context the blocks are fetched in, and where the
 * list is held, where it is not the container.
 */
export type Actions = {
  adapters: Registry;
  /**
   * Where the list is held, in place of the container's `blocks`: a
   * region of a page's draft, say. The service reads the list off it on
   * each access, so a reactive source makes it reactive, and writes
   * every edit of the list to it. A list that changed under the service
   * is fetched for by `refresh`.
   */
  source?: Source;
  /** The id of a new block. Defaults to `crypto.randomUUID`. */
  key?: () => string;
  /**
   * The context, as it stands when it is asked for: what was captured
   * of it, which need not be all of it. It is read as each block is
   * fetched, and as the service is asked what has moved. Empty without
   * one.
   */
  context?: () => Partial<Context>;
  /**
   * Readies what draws a block, once its props are fetched and before
   * they are held: the block is handed as a view would draw it, with the
   * props that are about to land. The fetch of the block waits on it, so
   * whoever awaits the blocks awaits this too: where a renderer draws
   * from a machine of its own, a table's, say, this is where an app
   * makes it and loads its first page. One that throws fails the block
   * as its `fetch` would.
   */
  prepare?: (block: Resolved) => void | Promise<void>;
};

/**
 * What of a block failed: its `type` names no adapter, its `payload` did
 * not pass the schema, the `context` did not pass its adapter's, or its
 * `fetch` threw.
 */
export type FailureStage = "type" | "payload" | "context" | "fetch";

/**
 * The events of a blocks service, keyed by name. Each value is the
 * argument list of a listener. `id` is the service's; `block` is the
 * block the event is of.
 *
 * - `change`: any field of the container was written.
 * - `initialized`: the first fetch of them all settled.
 * - `loaded`: the list was replaced.
 * - `inserted`, `moved`, `removed`, `updated`: an edit of the list.
 * - `fetched`: a block's props landed.
 * - `failed`: a block failed. `cause` is what was thrown, or the schema's
 *   error.
 */
export type Events = ChangeEvents<State> & {
  initialized: [event: { id: string }];
  loaded: [event: { id: string; blocks: Block[] }];
  inserted: [event: { id: string; block: Block; index: number }];
  moved: [event: { id: string; block: Block; from: number; to: number }];
  removed: [event: { id: string; block: Block; index: number }];
  updated: [event: { id: string; block: Block; before: Block }];
  fetched: [event: { id: string; block: Block; props: unknown }];
  failed: [
    event: { id: string; block: Block; stage: FailureStage; cause: unknown },
  ];
};

export type Event = keyof Events;

export type Listener<E extends Event> = KitListener<Events, E>;

/**
 * The imperative contract: unwrapped state, what derives from it, and the
 * method surface. `BlocksService` declares `implements` against this.
 */
export type Service = {
  readonly id: string;
  readonly config: Config;
  /** The settings every block starts from: the config's over the defaults. */
  readonly settings: Settings;
  /**
   * The adapters on offer, in the order the service was handed them. The
   * list and each offer in it are frozen, so a reactive proxy never wraps
   * an adapter's schema.
   */
  readonly roster: readonly Offer[];
  /**
   * The context the blocks are fetched in, as it stands: what the
   * actions' `context` answers with, read on each access, so a reactive
   * source makes it reactive. Empty without one.
   */
  readonly context: Partial<Context>;

  readonly blocks: Block[];
  readonly entries: Record<string, Entry>;
  readonly loading: boolean;
  readonly initialized: boolean;

  /**
   * The blocks as a view draws them, in order. Derived on each access
   * from the container, so a reactive container makes it reactive.
   */
  readonly resolved: Resolved[];

  /** The block under an id. */
  find(id: string): Block | undefined;

  /**
   * Fetches them all once. Where the container was initialized, nothing
   * is fetched but a block that was fetched in another context: one
   * whose adapter reads of the context something that has moved.
   */
  init(): Promise<boolean>;

  /**
   * Fetches one block, or all of them at once. Each payload goes through
   * its adapter's schema and to its fetch; each answer lands as it comes.
   * An answer a later fetch of the same block overtook is dropped.
   * Resolves when all have settled, and rejects where a block whose
   * `failure` is `throw` failed, with what it failed with.
   */
  fetch(id?: string): Promise<void>;

  /**
   * Fetches the blocks that were never fetched, and those whose payload,
   * or what their adapter reads of the context, is not what they were
   * last fetched with: one block, or each of them. What a watcher calls.
   * Asked of them all, it drops what is held of a block no longer in the
   * list: what a list held by a `source` leaves behind as it changes.
   */
  refresh(id?: string): Promise<void>;

  /**
   * What is held of what was fetched, as it stands: the entries
   * themselves, not a copy of them.
   */
  snapshot(): Snapshot;
  /**
   * Holds what another service fetched, with nothing fetched here: the
   * entry of each block that is held, where it answers what the block
   * would be fetched with now, its payload and what its adapter reads of
   * the context, and the block holds no answer to that already. An entry
   * of a block that is not held, of another payload, or of another
   * context is left out, and so is one whose fetch was still out. The
   * service is initialized where the snapshot was.
   */
  restore(snapshot: Snapshot): void;

  /**
   * Replaces the list. A block that stays, by id, keeps what was fetched
   * for it; nothing is fetched.
   */
  load(blocks: Block[]): void;

  /**
   * Adds a block at an index, at the end without one. A draft with no id
   * is given one. A block that is watched is fetched.
   */
  insert(draft: Draft, index?: number): Block;

  /** Moves a block to an index. Whether it moved. */
  move(id: string, index: number): boolean;

  /** Takes a block out, and what was fetched for it. Whether it was held. */
  remove(id: string): boolean;

  /**
   * Changes a block's payload, draw, or settings: each given replaces the
   * one held. A watched block whose payload changed is fetched again.
   * Whether the block was held.
   */
  update(id: string, patch: Patch): boolean;

  /**
   * Writes what was edited of what a block draws into its payload,
   * through its adapter's `write`, and stores the payload as `update`
   * does. `props` is the members that were edited, each as the block's
   * renderer draws it. Whether it was written: not for a block that is
   * not held, and not where its adapter has no `write`.
   */
  write(id: string, props: object): boolean;

  /**
   * Subscribes a listener to an event. Listeners run in subscription order.
   * Returns a function that removes the listener.
   */
  on<E extends Event>(event: E, listener: Listener<E>): () => void;
};
