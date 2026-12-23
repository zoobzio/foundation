import type { AnyBlock, Block } from "@zoobzio/blocks";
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
 * The kinds of page the app has, by the `kind` a page names one with.
 * Empty here: the app adds each by declaration merging, as the type of
 * the kind it defined, and every page and its config is typed by it.
 *
 * ```ts
 * declare module "@zoobzio/pages" {
 *   interface Kinds {
 *     stack: typeof stack;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Kinds {}

/** The `kind` of a page: the key of the variant it is made as. */
export type KindKey = keyof Kinds & string;

/**
 * What a kind is called where it is on offer: a `label` and a
 * `description` a builder lists it by. Display only, and each optional:
 * a kind with no label is listed by its key. An interface, so a layer
 * that draws icons adds one by declaration merging.
 */
export interface KindMeta {
  label?: Text;
  description?: Text;
}

/**
 * A kind: one variant of page. It reads a page's `config` through its
 * schema, and names the regions it has: the parts of the page that each
 * hold a list of blocks, in the order a builder lists them. How it lays
 * them out is a component's, in the layer that draws.
 */
export interface Kind<
  S extends ZodType = ZodType,
  R extends string = string,
> extends KindMeta {
  /** A Zod schema of the page's config. */
  schema: S;
  /** The names of the regions the kind draws. */
  regions: readonly R[];
}

/** The config of a page of a kind, as it is stored: its schema's input. */
export type ConfigOf<K extends KindKey> = Kinds[K] extends {
  schema: infer S extends ZodType;
}
  ? input<S>
  : never;

/** The config of a page of a kind, as it is read: its schema's output. */
export type SettingsOf<K extends KindKey> = Kinds[K] extends {
  schema: infer S extends ZodType;
}
  ? output<S>
  : never;

/** The name of a region a kind draws. */
export type RegionOf<K extends KindKey> = Kinds[K] extends {
  regions: readonly (infer R extends string)[];
}
  ? R
  : never;

/**
 * The blocks of a page: a list under the name of each region that holds
 * one, as `@zoobzio/blocks` holds a list. The names are open: a list
 * under a name the page's kind does not draw is kept, and not drawn.
 */
export type Regions = Record<string, Block[]>;

/** The blocks of a page with nothing known of their types. */
export type AnyRegions = Record<string, AnyBlock[]>;

/**
 * What a page is made of with nothing known of its kind: what the
 * service reads, and what content is where the app declares no kinds.
 */
export type AnyContent = {
  kind: string;
  config: Record<string, unknown>;
  regions: AnyRegions;
};

/** What a page of one kind is made of. */
export type ContentOf<K extends KindKey> = {
  /** The discriminator: which kind reads the config and draws the page. */
  kind: K;
  /** The kind's own settings. */
  config: ConfigOf<K>;
  regions: Regions;
};

/**
 * What a page is made of: `{ kind, config, regions }`, data that
 * survives JSON. The union over the app's kinds, which `kind`
 * discriminates.
 */
export type Content = [KindKey] extends [never]
  ? AnyContent
  : { [K in KindKey]: ContentOf<K> }[KindKey];

/** Whether a page is written still, or let onto the site. */
export type Status = "draft" | "published";

/**
 * What a page is known by and where it stands: what a node of the tree
 * says of it, and a page read whole says too. `path` is its address, the
 * slugs from the root down to it. `revision` counts the writes of what it
 * is made of. The root is the page whose `parentId` is null.
 */
export type Placed = {
  id: string;
  parentId: string | null;
  slug: string;
  position: number;
  path: string;
  title: string;
  description: string | null;
  nav: boolean;
  status: Status;
  kind: string;
  revision: number;
};

/** A page in the tree, with the pages under it, in their order. */
export type Node = Placed & { children: Node[] };

/**
 * The page an address answers to, and what the address says of it: the
 * value under the name of each parameter its path holds, a segment each,
 * as the address held it. Empty for a page whose path holds none.
 */
export type Match = {
  node: Node;
  params: Record<string, string>;
};

/** A page read whole, with nothing known of its kind. */
export type AnyPage = Placed & AnyContent;

/** A page read whole: where it stands, and what it is made of. */
export type Page = Content extends infer C
  ? C extends AnyContent
    ? Omit<Placed, "kind"> & C
    : never
  : never;

/** What a new page is made with. A member left out is the service's to fill. */
export type Draft = {
  /** The page it is made under. */
  parentId: string;
  slug: string;
  title: string;
  description?: string | null;
  nav?: boolean;
  /** The kind it is made as: the config's `kind` where none is given. */
  kind?: string;
  config?: Record<string, unknown>;
  regions?: AnyRegions;
};

/** What a page is known by, as a write carries it. */
export type Body = {
  slug: string;
  title: string;
  description: string | null;
  nav: boolean;
};

/** Where a page is moved to: under which page, and at which index. */
export type Move = {
  parentId: string;
  /** Where it is to stand among the pages there. After them all without. */
  index?: number | null;
};

/**
 * What a write of a page's content carries: the three, and the revision
 * it is written over. Null writes over whatever is held.
 */
export type Write = AnyContent & { revision: number | null };

/**
 * What a `write` answers with when the page has been written since the
 * revision it named: nothing was written, and `revision` is the one the
 * page has come to.
 */
export type Stale = { stale: true; revision: number };

/**
 * What of the open page cannot be read: its `kind` names none the app
 * has, or its `config` did not pass the kind's schema.
 */
export type Unread = {
  stage: "kind" | "config";
  /** What the failure says. */
  error: string;
};

/**
 * A page as it is read through its kind. Readable: the kind, the config
 * through the kind's schema, and the regions the kind draws, each a
 * list, in the kind's order, with `held` the lists it does not draw. Or
 * not: the stage that failed, and the cause.
 */
export type Reading =
  | {
      ok: true;
      kind: Offer;
      config: unknown;
      regions: AnyRegions;
      held: AnyRegions;
    }
  | { ok: false; stage: Unread["stage"]; cause: unknown };

/** The kinds as the service is handed them: one under every key. */
export type Registry = [KindKey] extends [never]
  ? Record<string, Kind>
  : { [K in KindKey]: Kinds[K] };

/**
 * A kind on offer: the kind, under the `key` a page names it with. What
 * a builder lists to make a page from, and reads a page's schema and
 * regions from.
 */
export type Offer = Kind & { key: string };

/**
 * Config the consumer provides, pure serializable data.
 */
export type Config = {
  /** The kind a new page is made as, where its draft names none. */
  kind?: string;
};

/**
 * The state container the service reads and writes. The container can be
 * a plain object or a reactive proxy. The service replaces each member as
 * a whole, so a proxy tracks every change. Everything in it survives
 * JSON.
 *
 * - `tree`: the root, with every page under the page it is under.
 * - `page`: the open page, as it was last read or saved.
 * - `draft`: what the open page is made of, as it is being edited.
 * - `unread`: what of the open page the app cannot read, if anything.
 * - `conflict`: the revision the open page has come to, where a save
 *   found it written since the one that was read.
 */
export type State = {
  tree: Node | null;
  page: AnyPage | null;
  draft: AnyContent | null;
  unread: Unread | null;
  conflict: number | null;
  loading: boolean;
  opening: boolean;
  saving: boolean;
  initialized: boolean;
};

export type StateKey = keyof State;

export type Middleware = KitMiddleware<State>;
export type Options = KitOptions<State>;
export type Changes = KitChanges<State>;
export type Change<K extends StateKey = StateKey> = KitChange<State, K>;
export type Changers = KitChangers<State>;

/**
 * The consumer-supplied behavior: the kinds, by key, and the storage,
 * which the service calls and holds the answers of. Each answers with
 * the page as it now is, as an API over the pages does.
 */
export type Actions = {
  kinds: Registry;
  /** The tree: the root, with every page under the page it is under. */
  tree: (service: Service) => Promise<Node>;
  /** One page, whole. */
  fetch: (id: string, service: Service) => Promise<AnyPage>;
  /** Makes a page: a draft, after the pages beside it. */
  create: (draft: Required<Draft>, service: Service) => Promise<AnyPage>;
  /** Writes what a page is known by. */
  update: (id: string, body: Body, service: Service) => Promise<AnyPage>;
  /**
   * Writes what a page is made of, over a revision. Answers with a
   * `Stale` where the page has been written since, and nothing was
   * written.
   */
  write: (
    id: string,
    write: Write,
    service: Service,
  ) => Promise<AnyPage | Stale>;
  publish: (id: string, service: Service) => Promise<AnyPage>;
  unpublish: (id: string, service: Service) => Promise<AnyPage>;
  /** Moves a page, with every page under it. */
  move: (id: string, move: Move, service: Service) => Promise<AnyPage>;
  remove: (id: string, service: Service) => Promise<void>;
};

/** The stage of the lifecycle a failure came from. */
export type FailureStage =
  | "tree"
  | "open"
  | "kind"
  | "config"
  | "save"
  | "create"
  | "update"
  | "publish"
  | "move"
  | "remove";

/**
 * The events of a pages service, keyed by name. Each value is the
 * argument list of a listener. `id` is the service's; `page` is the page
 * the event is of. The service emits after the write lands, so a
 * listener reads the new state.
 *
 * - `change`: any field of the container was written.
 * - `initialized`: the tree loaded for the first time.
 * - `loaded`: the tree was read, the first time or again.
 * - `opened`, `closed`: the open page changed.
 * - `edited`: the draft of the open page was written.
 * - `reverted`: the draft was put back to what was saved.
 * - `saved`: the draft was stored, and the page is at a new revision.
 * - `stale`: a save found the page written since the revision that was
 *   read. Nothing was stored. `revision` is the one it has come to.
 * - `created`, `updated`, `moved`, `removed`, `published`,
 *   `unpublished`: a page of the tree changed.
 * - `failed`: something failed. A page that cannot be read is a `kind`
 *   or a `config`; an action that threw is its stage, and is rethrown to
 *   the caller after the event. `cause` carries what was thrown, or the
 *   schema's error.
 */
export type Events = ChangeEvents<State> & {
  initialized: [event: { id: string; tree: Node }];
  loaded: [event: { id: string; tree: Node }];
  opened: [event: { id: string; page: AnyPage }];
  closed: [event: { id: string; page: AnyPage }];
  edited: [event: { id: string; page: AnyPage; draft: AnyContent }];
  reverted: [event: { id: string; page: AnyPage }];
  saved: [event: { id: string; page: AnyPage }];
  stale: [event: { id: string; page: AnyPage; revision: number }];
  created: [event: { id: string; page: AnyPage }];
  updated: [event: { id: string; page: AnyPage }];
  moved: [event: { id: string; page: AnyPage }];
  removed: [event: { id: string; page: Placed }];
  published: [event: { id: string; page: AnyPage }];
  unpublished: [event: { id: string; page: AnyPage }];
  failed: [
    event: {
      id: string;
      stage: FailureStage;
      cause: unknown;
      /** The page the failure is of, where it is of one. */
      page?: string;
    },
  ];
};

export type Event = keyof Events;

export type Listener<E extends Event> = KitListener<Events, E>;

/** Goes ahead with an action that would lose the edits of the open page. */
export type Force = { force?: boolean };

/**
 * The imperative contract: unwrapped state, what derives from it, and the
 * method surface. `PagesService` declares `implements` against this, and
 * the actions receive it.
 */
export type Service = {
  readonly id: string;
  readonly config: Config;
  /**
   * The kinds on offer, in the order the service was handed them. The
   * list and each offer in it are frozen, so a reactive proxy never wraps
   * a kind's schema.
   */
  readonly roster: readonly Offer[];

  readonly tree: Node | null;
  readonly page: Page | null;
  readonly draft: Content | null;
  readonly unread: Unread | null;
  readonly conflict: number | null;
  readonly loading: boolean;
  readonly opening: boolean;
  readonly saving: boolean;
  readonly initialized: boolean;

  /** Every page of the tree, in its order: a page, then those under it. */
  readonly nodes: Node[];
  /**
   * Whether the draft has moved off what was saved. `false` with no page
   * open. Derived on each access, so a reactive container makes it
   * reactive.
   */
  readonly drifted: boolean;
  /**
   * The draft read through its kind: the kind, the config through its
   * schema, the regions it draws, and those it holds and does not draw.
   * Null with no page open.
   */
  readonly reading: Reading | null;

  /** The node under an id. */
  find(id: string): Node | undefined;
  /** The node at a path. A slash at the end of the path is not part of it. */
  at(path: string): Node | undefined;
  /**
   * The node an address answers to, and the parameters read off it. A
   * page whose slug is a parameter, `:id`, answers to any one segment
   * there, and a page of that very slug beside it is taken first.
   */
  match(path: string): Match | undefined;
  /** The nodes from the root down to a page, the page last. */
  trail(id: string): Node[];
  /** Whether a page is on the site: it and every page above it are published. */
  live(id: string): boolean;

  /** Loads the tree once: nothing where the container was initialized. */
  init(): Promise<boolean>;
  /** Reads the tree again. */
  load(): Promise<void>;

  /**
   * Opens a page: reads it whole, and starts a draft from it. Left as it
   * is while the open page has drifted, unless forced.
   *
   * @returns Whether the page was opened.
   */
  open(id: string, options?: Force): Promise<boolean>;
  /**
   * Closes the open page. Left open while it has drifted, unless forced.
   *
   * @returns Whether no page is open.
   */
  close(options?: Force): boolean;
  /**
   * Reads the open page again, and starts the draft over from it: what a
   * conflict is settled by, where the edits are to be dropped.
   */
  refresh(): Promise<void>;

  /** Writes any of the draft's kind, config, and regions, each whole. */
  edit(patch: Partial<Content>): void;
  /** Writes the list of one region of the draft. */
  fill(region: string, blocks: Block[]): void;
  /**
   * Makes the draft another kind. Its regions are kept, those the kind
   * does not draw among them, and its config starts over.
   */
  recast(kind: string): void;
  /** Puts the draft back to what was saved. */
  revert(): void;

  /**
   * Stores the draft, over the revision that was read. Nothing is stored
   * where the draft cannot be read through its kind, or where the page
   * has been written since: `unread` or `conflict` says which. With
   * `overwrite` it is stored over whatever is held.
   *
   * @returns Whether the draft was stored.
   */
  save(options?: { overwrite?: boolean }): Promise<boolean>;

  /** Makes a page, and reads the tree again. */
  create(draft: Draft): Promise<Page>;
  /** Writes what a page is known by, and reads the tree again. */
  update(id: string, body: Body): Promise<Page>;
  publish(id: string): Promise<Page>;
  unpublish(id: string): Promise<Page>;
  /** Moves a page, with every page under it, and reads the tree again. */
  move(id: string, move: Move): Promise<Page>;
  /** Removes a page, closes it where it is open, and reads the tree again. */
  remove(id: string): Promise<void>;

  /**
   * Subscribes a listener to an event. Listeners run in subscription order.
   * Returns a function that removes the listener.
   */
  on<E extends Event>(event: E, listener: Listener<E>): () => void;
};
