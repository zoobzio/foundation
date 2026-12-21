import type {
  Actions,
  Bundle,
  Config,
  Event,
  Events,
  Listener,
  Options,
  Query,
  Service,
  State,
} from "./types";
import type { Emitter } from "@zoobzio/kit";
import type { Key, Listing, Order, Params, Search } from "@zoobzio/search";

import { makeEmitter, makeProxy } from "@zoobzio/kit";
import { openIndex } from "@zoobzio/search";
import { DATASET_PATH, DATASET_STATE_FIELDS } from "./constants";
import { queryOf } from "./query";

/** What the service holds of a loaded bundle. */
type Held<B extends Bundle> = {
  bundle: B;
  index: Search;
  query: Query;
};

/** A dataset with nothing loaded offers nothing to search by. */
const NOTHING: Query = { literals: {}, searchable: false };

/**
 * The headless dataset machine. Owns one bundle, the records of a
 * service built ahead with the index a search of them is answered from:
 * the load of it, once, for every service that reads it; the search
 * over it, a `@zoobzio/search` restored from the index the bundle
 * carries; and the query's config over that.
 *
 * It shows nothing and holds no arrangement: a table, a timeline, a
 * calendar, or an explorer over it holds its own, in its own container,
 * and asks this one for what its fetch answers with. One dataset serves
 * any number of them.
 *
 * The service reads and writes the `state` container through the
 * `options` middleware. The container can be a plain object or a
 * reactive proxy. Each write emits `change`. The bundle is held beside
 * the container, behind a function: a view may hold the service in a
 * reactive proxy, which wraps an object it reads off the service but
 * hands a function back as it is.
 */
export class DatasetService<B extends Bundle = Bundle> implements Service<B> {
  private readonly state: State;
  private readonly emitter: Emitter<Events> = makeEmitter();

  /** Counts the fetches begun, and the loads: the last one is the one held. */
  private request = 0;
  /** What is held of the bundle that was loaded last. */
  private held: () => Held<B> | null = () => null;
  /** The first load, while it is out: every `init` waits on the one. */
  private opening: (() => Promise<boolean>) | undefined;

  constructor(
    public readonly id: string,
    public readonly config: Config<B["kind"]>,
    state: State,
    private readonly wiring: Actions<B>,
    options: Options = {},
  ) {
    this.state = makeProxy(state, DATASET_STATE_FIELDS, options, this.emitter);
  }

  on<E extends Event>(event: E, listener: Listener<E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get loading(): boolean {
    return this.state.loading;
  }

  get initialized(): boolean {
    return this.state.initialized;
  }

  get built(): string | null {
    return this.state.built;
  }

  get error(): string | null {
    return this.state.error;
  }

  get ready(): boolean {
    return this.state.built !== null;
  }

  // --- held ------------------------------------------------------------

  get bundle(): B | null {
    return this.held()?.bundle ?? null;
  }

  get records(): readonly B["records"][number][] {
    return this.held()?.bundle.records ?? [];
  }

  get index(): Search | null {
    return this.held()?.index ?? null;
  }

  get query(): Query {
    return this.held()?.query ?? NOTHING;
  }

  // --- loading ---------------------------------------------------------

  init(): Promise<boolean> {
    if (this.ready) return Promise.resolve(true);
    if (this.opening) return this.opening();
    this.state.initialized = true;
    const first = this.fetch().then(
      () => true,
      (cause: unknown) => {
        throw cause;
      },
    );
    this.opening = () => first;
    const rest = () => {
      this.opening = undefined;
    };
    first.then(rest, rest);
    return first;
  }

  async fetch(): Promise<void> {
    const id = ++this.request;
    this.state.loading = true;
    this.state.error = null;
    try {
      const bundle = await this.wiring.fetch(this);
      if (id !== this.request) return;
      this.land(bundle);
    } catch (cause) {
      if (id === this.request) {
        this.state.error =
          cause instanceof Error ? cause.message : String(cause);
        this.emitter.emit("failed", { id: this.id, error: cause });
      }
      throw cause;
    } finally {
      if (id === this.request) this.state.loading = false;
    }
  }

  load(bundle: B): void {
    this.request += 1;
    this.land(bundle);
    this.state.loading = false;
    this.state.initialized = true;
    this.state.error = null;
  }

  /**
   * Holds a bundle: restores a search from its index, and reads the
   * query's config over it.
   */
  private land(bundle: B): void {
    const { kind, version } = this.config;
    if (bundle.kind !== kind)
      throw new Error(`Not a ${kind} dataset: ${String(bundle.kind)}`);
    if (bundle.version !== version)
      throw new Error(
        `A ${kind} dataset of version ${String(bundle.version)} is not read: rebuild it for version ${version}`,
      );
    const index = openIndex(bundle.index, `${this.id}-search`);
    const held: Held<B> = {
      bundle,
      index,
      query: queryOf(bundle, index, this.wiring.now),
    };
    this.held = () => held;
    this.state.built = bundle.built;
    this.emitter.emit("loaded", {
      id: this.id,
      built: bundle.built,
      size: index.size,
    });
  }

  // --- search ----------------------------------------------------------

  search(params?: Params, order?: Order): readonly Key[] {
    return this.held()?.index.search(params, order) ?? [];
  }

  read(places: readonly Key[]): B["records"][number][] {
    const records: readonly B["records"][number][] = this.records;
    return places.flatMap((place) => {
      const record = records[Number(place)];
      return record === undefined ? [] : [record];
    });
  }

  branch(path: string | readonly string[], found: readonly Key[]): Listing {
    return (
      this.held()?.index.branch(DATASET_PATH, path, found) ?? {
        records: [],
        folders: [],
      }
    );
  }
}
