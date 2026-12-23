import type {
  Actions,
  Adapter,
  AnyBlock,
  Asked,
  Block,
  Config,
  Context,
  Draft,
  Entry,
  Event,
  Events,
  FailureStage,
  Listener,
  Offer,
  Options,
  Patch,
  Resolved,
  Snapshot,
  Service,
  Settings,
  State,
} from "./types";
import type { Emitter } from "@zoobzio/kit";

import { makeEmitter, makeProxy } from "@zoobzio/kit";
import {
  BLOCKS_DEFAULT_SETTINGS,
  BLOCKS_IDLE_ENTRY,
  BLOCKS_STATE_FIELDS,
} from "./constants";
import { merge, messageOf, signature, typed, writerOf } from "./util";

/** What a block that failed rejects a fetch with, where it does. */
type Failure = { cause: unknown };

/** The context through an adapter's schema, or what the schema refused. */
type Read =
  | { success: true; data: unknown }
  | { success: false; error: unknown };

/**
 * What a context its adapter's schema refused is asked as: no JSON, so
 * no context that was read is taken for it.
 */
const UNREAD = "!";

/**
 * The headless blocks machine. Owns the list of blocks, unless a
 * `source` holds it, what was fetched for each, and where each stands; delegates the answer to a block's
 * payload to the adapter its `type` names. A block is a query: the
 * service reads its payload through the adapter's schema, hands it to the
 * adapter's fetch, and holds what comes back as the props of the renderer
 * the adapter is tied to. It draws nothing, and knows a renderer by its
 * key alone.
 *
 * The service reads and writes the `state` container through the `options`
 * middleware. The container can be a plain object or a reactive proxy; the
 * service replaces each member as a whole. Each write emits `change`, and
 * the methods emit their own events. `on` subscribes.
 */
export class BlocksService implements Service {
  public readonly config: Config;
  public readonly settings: Settings;
  public readonly roster: readonly Offer[];
  /**
   * The actions, shallow-frozen, so a reactive proxy never wraps an
   * adapter's schema however the consumer holds the service.
   */
  private readonly wiring: Actions;

  private readonly state: State;
  private readonly emitter: Emitter<Events> = makeEmitter();
  /**
   * The fetch each block was last asked for, by block id: an answer that
   * comes back to another is of a payload no longer held, or of a block
   * that is gone.
   */
  private readonly tokens = new Map<string, number>();
  private count = 0;
  private out = 0;

  constructor(
    public readonly id: string,
    config: Config,
    state: State,
    wiring: Actions,
    options: Options = {},
  ) {
    this.config = Object.freeze({ ...config });
    this.wiring = Object.freeze({ ...wiring });
    this.settings = merge(BLOCKS_DEFAULT_SETTINGS, config.settings);
    const adapters: Record<string, Adapter> = this.wiring.adapters;
    this.roster = Object.freeze(
      Object.entries(adapters).map(([type, adapter]) =>
        Object.freeze({ ...adapter, type }),
      ),
    );
    this.state = makeProxy(state, BLOCKS_STATE_FIELDS, options, this.emitter);
  }

  on<E extends Event>(event: E, listener: Listener<E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get blocks(): Block[] {
    return this.wiring.source ? this.wiring.source.read() : this.state.blocks;
  }
  get entries(): Record<string, Entry> {
    return this.state.entries;
  }
  get loading(): boolean {
    return this.state.loading;
  }
  get initialized(): boolean {
    return this.state.initialized;
  }

  get context(): Partial<Context> {
    return this.wiring.context?.() ?? {};
  }

  /** The blocks with nothing assumed of their types. */
  private get held(): AnyBlock[] {
    return this.blocks;
  }

  /** Writes the list where it is held: the source, or the container. */
  private put(blocks: AnyBlock[]): void {
    if (this.wiring.source) this.wiring.source.write(typed(blocks));
    else this.state.blocks = typed(blocks);
  }

  private enter(id: string, entry: Entry): void {
    this.state.entries = { ...this.state.entries, [id]: entry };
  }

  /** Whether anything is held of a block no longer in the list. */
  private get stale(): boolean {
    const ids = new Set(this.held.map((block) => block.id));
    return Object.keys(this.state.entries).some((id) => !ids.has(id));
  }

  /** Drops what is held of the blocks no longer in the list. */
  private prune(): void {
    const ids = new Set(this.held.map((block) => block.id));
    const entries: Record<string, Entry> = {};
    for (const [id, entry] of Object.entries(this.state.entries)) {
      if (ids.has(id)) entries[id] = entry;
    }
    this.state.entries = entries;
    for (const id of this.tokens.keys()) {
      if (!ids.has(id)) this.tokens.delete(id);
    }
  }

  // --- derived ---------------------------------------------------------

  private adapterOf(type: string): Adapter | undefined {
    const adapters: Record<string, Adapter | undefined> = this.wiring.adapters;
    return Object.hasOwn(adapters, type) ? adapters[type] : undefined;
  }

  private settingsOf(block: AnyBlock): Settings {
    return merge(this.settings, block.settings);
  }

  /**
   * The context as an adapter reads it, through its schema: null for an
   * adapter that reads none, and for no adapter.
   */
  private read(adapter: Adapter | undefined): Read | null {
    return adapter?.context ? adapter.context.safeParse(this.context) : null;
  }

  /** What a block is fetched with, as the context stands. */
  private asking(
    block: AnyBlock,
    read: Read | null = this.read(this.adapterOf(block.type)),
  ): Asked {
    let context: string | null = null;
    if (read) context = read.success ? signature(read.data) : UNREAD;
    return { payload: signature(block.payload), context };
  }

  /**
   * Whether a block was fetched in another context: what its adapter
   * reads of the context is not what its entry answers.
   */
  private displaced(block: AnyBlock): boolean {
    const asked = this.state.entries[block.id]?.asked;
    return asked !== undefined && asked.context !== this.asking(block).context;
  }

  /**
   * Whether what is held for a block is not what it would be fetched
   * with: it was never fetched, or its payload or its context has moved.
   * An entry that says nothing of what it answers is taken as it stands.
   */
  private moved(block: AnyBlock): boolean {
    const entry = this.state.entries[block.id];
    if (!entry) return true;
    if (!entry.asked) return entry.status === "idle";
    const asking = this.asking(block);
    return (
      entry.asked.payload !== asking.payload ||
      entry.asked.context !== asking.context
    );
  }

  get resolved(): Resolved[] {
    const entries = this.state.entries;
    return this.held.map((block) =>
      this.resolve(block, entries[block.id] ?? BLOCKS_IDLE_ENTRY),
    );
  }

  /** A block as a view draws it, over an entry. */
  private resolve(block: AnyBlock, entry: Entry): Resolved {
    const adapter = this.adapterOf(block.type);
    return {
      id: block.id,
      type: block.type,
      renderer: adapter?.renderer ?? null,
      status: entry.status,
      props: entry.props,
      draw: merge(adapter?.draw ?? {}, block.draw),
      error: entry.error,
      settings: this.settingsOf(block),
    };
  }

  find(id: string): Block | undefined {
    return this.blocks.find((block) => block.id === id);
  }

  // --- carrying --------------------------------------------------------

  snapshot(): Snapshot {
    return {
      entries: this.state.entries,
      initialized: this.state.initialized,
    };
  }

  restore(snapshot: Snapshot): void {
    const entries = { ...this.state.entries };
    let took = false;
    for (const block of this.held) {
      const entry = Object.hasOwn(snapshot.entries, block.id)
        ? snapshot.entries[block.id]
        : undefined;
      if (!entry?.asked || entry.status === "pending") continue;
      const asking = this.asking(block);
      const answers = (asked: Asked | undefined) =>
        asked?.payload === asking.payload && asked.context === asking.context;
      if (!answers(entry.asked)) continue;
      const held = entries[block.id];
      if (held && held.status !== "idle" && answers(held.asked)) continue;
      entries[block.id] = entry;
      took = true;
    }
    if (took) this.state.entries = entries;
    if (snapshot.initialized && !this.state.initialized) {
      this.state.initialized = true;
    }
  }

  // --- fetching --------------------------------------------------------

  async init(): Promise<boolean> {
    if (this.initialized) {
      // A container filled for another context: an address of the same
      // page with another parameter, say.
      await this.all(this.held.filter((block) => this.displaced(block)));
      return true;
    }
    await this.fetch();
    this.state.initialized = true;
    this.emitter.emit("initialized", { id: this.id });
    return true;
  }

  async fetch(id?: string): Promise<void> {
    await this.all(
      this.held.filter((block) => id === undefined || block.id === id),
    );
  }

  async refresh(id?: string): Promise<void> {
    // A list a source holds changes under the service: what was fetched
    // for a block that left it is dropped here.
    if (id === undefined && this.stale) this.prune();
    await this.all(
      this.held.filter(
        (block) => (id === undefined || block.id === id) && this.moved(block),
      ),
    );
  }

  /**
   * Fetches blocks together. Every adapter's fetch is called before
   * anything is awaited, so one that reads what is ambient where it is
   * called, a framework's own injection, say, finds it.
   */
  private async all(blocks: AnyBlock[]): Promise<void> {
    const failures = await Promise.all(blocks.map((block) => this.run(block)));
    const failure = failures.find((failed) => failed !== null);
    if (failure) throw failure.cause;
  }

  private async run(block: AnyBlock): Promise<Failure | null> {
    const token = (this.count += 1);
    this.tokens.set(block.id, token);

    const adapter = this.adapterOf(block.type);
    const read = this.read(adapter);
    const asked = this.asking(block, read);
    if (!adapter) {
      return this.fail(
        block,
        "type",
        new Error(
          `blocks "${this.id}": no adapter for the type "${block.type}"`,
        ),
        asked,
      );
    }
    const parsed = adapter.schema.safeParse(block.payload);
    if (!parsed.success) {
      return this.fail(block, "payload", parsed.error, asked);
    }
    if (read && !read.success) {
      return this.fail(block, "context", read.error, asked);
    }

    // What was answered in another context is another thing's: it is not
    // drawn while this one is out.
    const held = this.state.entries[block.id];
    const kept =
      held?.asked && held.asked.context !== asked.context ? null : held?.props;
    this.enter(block.id, {
      status: "pending",
      props: kept ?? null,
      error: null,
      asked,
    });
    this.out += 1;
    this.state.loading = true;

    let props: unknown;
    let thrown: Failure | null = null;
    try {
      props = await adapter.fetch(parsed.data, read?.data);
      // What draws the block is readied before its props are held, so
      // nothing draws it half made.
      if (this.wiring.prepare && this.tokens.get(block.id) === token) {
        await this.wiring.prepare(
          this.resolve(block, { status: "ready", props, error: null, asked }),
        );
      }
    } catch (cause) {
      thrown = { cause };
    } finally {
      this.out -= 1;
      if (this.out === 0) this.state.loading = false;
    }

    // Overtaken by a later fetch of the block, or the block is gone.
    if (this.tokens.get(block.id) !== token) return null;
    if (thrown) return this.fail(block, "fetch", thrown.cause, asked);

    this.enter(block.id, { status: "ready", props, error: null, asked });
    this.emitter.emit("fetched", {
      id: this.id,
      block: typed(block),
      props,
    });
    return null;
  }

  private fail(
    block: AnyBlock,
    stage: FailureStage,
    cause: unknown,
    asked: Asked,
  ): Failure | null {
    this.enter(block.id, {
      status: "failed",
      props: null,
      error: messageOf(cause),
      asked,
    });
    this.emitter.emit("failed", {
      id: this.id,
      block: typed(block),
      stage,
      cause,
    });
    return this.settingsOf(block).failure === "throw" ? { cause } : null;
  }

  /**
   * A fetch no one awaits: the block's failure is in its entry and its
   * event, and there is no caller to reject.
   */
  private quietly(fetch: Promise<void>): void {
    fetch.catch(() => {});
  }

  // --- the list --------------------------------------------------------

  load(blocks: Block[]): void {
    this.put([...blocks]);
    this.prune();
    this.emitter.emit("loaded", { id: this.id, blocks: this.blocks });
  }

  insert(draft: Draft, index?: number): Block {
    const loose: Omit<AnyBlock, "id"> & { id?: string } = draft;
    const id = loose.id ?? (this.wiring.key ?? (() => crypto.randomUUID()))();
    if (this.find(id)) {
      throw new Error(`blocks "${this.id}": a block "${id}" is already held`);
    }
    const block: AnyBlock = { ...loose, id };
    const blocks = [...this.held];
    const at = Math.min(Math.max(index ?? blocks.length, 0), blocks.length);
    blocks.splice(at, 0, block);
    this.put(blocks);
    this.emitter.emit("inserted", {
      id: this.id,
      block: typed(block),
      index: at,
    });
    if (this.settingsOf(block).watch) this.quietly(this.fetch(id));
    return typed(block);
  }

  move(id: string, index: number): boolean {
    const blocks = [...this.held];
    const from = blocks.findIndex((block) => block.id === id);
    const to = Math.min(Math.max(index, 0), blocks.length - 1);
    const block = blocks[from];
    if (!block || from === to) return false;
    blocks.splice(from, 1);
    blocks.splice(to, 0, block);
    this.put(blocks);
    this.emitter.emit("moved", {
      id: this.id,
      block: typed(block),
      from,
      to,
    });
    return true;
  }

  remove(id: string): boolean {
    const index = this.held.findIndex((block) => block.id === id);
    const block = this.held[index];
    if (!block) return false;
    this.put(this.held.filter((held) => held.id !== id));
    this.prune();
    this.emitter.emit("removed", {
      id: this.id,
      block: typed(block),
      index,
    });
    return true;
  }

  update(id: string, patch: Patch): boolean {
    return this.change(id, patch);
  }

  write(id: string, props: object): boolean {
    const block = this.held.find((held) => held.id === id);
    const adapter = block && this.adapterOf(block.type);
    const write = adapter && writerOf(adapter);
    if (!block || !write) return false;
    return this.change(id, { payload: write(block.payload, props) });
  }

  /** Changes a block, with nothing assumed of its type. */
  private change(
    id: string,
    loose: Partial<Omit<AnyBlock, "id" | "type">>,
  ): boolean {
    const before = this.held.find((block) => block.id === id);
    if (!before) return false;
    const block: AnyBlock = { ...before };
    if (loose.payload !== undefined) block.payload = loose.payload;
    if (loose.draw !== undefined) block.draw = loose.draw;
    if (loose.settings !== undefined) block.settings = loose.settings;
    this.put(this.held.map((held) => (held.id === id ? block : held)));
    this.emitter.emit("updated", {
      id: this.id,
      block: typed(block),
      before: typed(before),
    });
    if (this.settingsOf(block).watch) this.quietly(this.refresh(id));
    return true;
  }
}
