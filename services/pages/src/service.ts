import type {
  Actions,
  AnyContent,
  AnyPage,
  Body,
  Config,
  Content,
  Draft,
  Event,
  Events,
  FailureStage,
  Force,
  Kind,
  Listener,
  Match,
  Move,
  Node,
  Offer,
  Options,
  Page,
  Reading,
  Service,
  State,
  Unread,
} from "./types";
import type { Block } from "@zoobzio/blocks";
import type { Emitter } from "@zoobzio/kit";

import { makeEmitter, makeProxy } from "@zoobzio/kit";
import { PAGES_STATE_FIELDS } from "./constants";
import {
  contentOf,
  flatten,
  isStale,
  loose,
  matchPage,
  messageOf,
  normalize,
  placedOf,
  readPage,
  replace,
  same,
  typed,
  typedContent,
} from "./util";

/**
 * The headless pages machine. Owns the tree of a site's pages, the page
 * that is open, the draft of what it is made of, and the lifecycle around
 * them: open, edit, save, and the making, moving, publishing and removing
 * of pages. It stores nothing itself: every read and write is an action
 * of the `wiring`, and the service holds what each answers with.
 *
 * A page is made as a kind, which reads its config and names the regions
 * it draws. The service knows a kind by its key, its schema and those
 * names: it lays nothing out, and holds a region's blocks as a list it
 * does not look into.
 *
 * The service reads and writes the `state` container through the `options`
 * middleware. The container can be a plain object or a reactive proxy; the
 * service replaces each member as a whole. Each write emits `change`, and
 * the methods emit their own events. `on` subscribes.
 */
export class PagesService implements Service {
  public readonly config: Config;
  public readonly roster: readonly Offer[];
  /**
   * The actions, shallow-frozen, so a reactive proxy never wraps a
   * kind's schema however the consumer holds the service.
   */
  private readonly wiring: Actions;

  private readonly state: State;
  private readonly emitter: Emitter<Events> = makeEmitter();
  /** How many writes are out: `saving` is whether any is. */
  private out = 0;
  /** The last page asked to open: an answer to an earlier ask is dropped. */
  private asked = 0;

  constructor(
    public readonly id: string,
    config: Config,
    state: State,
    wiring: Actions,
    options: Options = {},
  ) {
    this.config = Object.freeze({ ...config });
    this.wiring = Object.freeze({ ...wiring });
    const kinds: Record<string, Kind> = this.wiring.kinds;
    this.roster = Object.freeze(
      Object.entries(kinds).map(([key, kind]) =>
        Object.freeze({ ...kind, key }),
      ),
    );
    this.state = makeProxy(state, PAGES_STATE_FIELDS, options, this.emitter);
  }

  on<E extends Event>(event: E, listener: Listener<E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get tree(): Node | null {
    return this.state.tree;
  }
  get page(): Page | null {
    return typed(this.state.page);
  }
  get draft(): Content | null {
    return typedContent(this.state.draft);
  }
  get unread(): Unread | null {
    return this.state.unread;
  }
  get conflict(): number | null {
    return this.state.conflict;
  }
  get loading(): boolean {
    return this.state.loading;
  }
  get opening(): boolean {
    return this.state.opening;
  }
  get saving(): boolean {
    return this.state.saving;
  }
  get initialized(): boolean {
    return this.state.initialized;
  }

  // --- derived ---------------------------------------------------------

  get nodes(): Node[] {
    return flatten(this.state.tree);
  }

  get drifted(): boolean {
    const { page, draft } = this.state;
    if (!page || !draft) return false;
    return !same(contentOf(page), draft);
  }

  get reading(): Reading | null {
    const { draft } = this.state;
    return draft && readPage(this.roster, draft);
  }

  find(id: string): Node | undefined {
    return this.nodes.find((node) => node.id === id);
  }

  at(path: string): Node | undefined {
    const wanted = normalize(path);
    return this.nodes.find((node) => node.path === wanted);
  }

  match(path: string): Match | undefined {
    return matchPage(this.state.tree, path);
  }

  trail(id: string): Node[] {
    const trail: Node[] = [];
    let node = this.find(id);
    while (node) {
      trail.unshift(node);
      const above = node.parentId;
      node = above === null ? undefined : this.find(above);
    }
    return trail;
  }

  live(id: string): boolean {
    const trail = this.trail(id);
    return (
      trail.length > 0 && trail.every((node) => node.status === "published")
    );
  }

  // --- failures --------------------------------------------------------

  private fail(stage: FailureStage, cause: unknown, page?: string): never {
    this.emitter.emit("failed", {
      id: this.id,
      stage,
      cause,
      ...(page !== undefined && { page }),
    });
    throw cause;
  }

  /**
   * Notes whether the draft can be read through its kind, and says so
   * where it has just stopped being readable, or is unreadable another
   * way.
   */
  private check(): boolean {
    const { page } = this.state;
    const reading = this.reading;
    if (!page || !reading || reading.ok) {
      this.state.unread = null;
      return true;
    }
    const unread: Unread = {
      stage: reading.stage,
      error: messageOf(reading.cause),
    };
    const held = this.state.unread;
    this.state.unread = unread;
    if (held?.stage !== unread.stage || held.error !== unread.error) {
      this.emitter.emit("failed", {
        id: this.id,
        stage: reading.stage,
        cause: reading.cause,
        page: page.id,
      });
    }
    return false;
  }

  // --- the tree --------------------------------------------------------

  async init(): Promise<boolean> {
    if (this.initialized) return true;
    const tree = await this.read();
    this.state.initialized = true;
    this.emitter.emit("initialized", { id: this.id, tree });
    return true;
  }

  async load(): Promise<void> {
    await this.read();
  }

  private async read(): Promise<Node> {
    this.state.loading = true;
    let tree: Node;
    try {
      tree = await this.wiring.tree(this);
    } catch (cause) {
      this.fail("tree", cause);
    } finally {
      this.state.loading = false;
    }
    this.state.tree = tree;
    this.emitter.emit("loaded", { id: this.id, tree });
    return tree;
  }

  /** Puts what an action answered of a page in its node of the tree. */
  private place(page: AnyPage): void {
    const { tree } = this.state;
    if (tree) this.state.tree = replace(tree, placedOf(page));
  }

  /**
   * Takes what an action answered of a page that is open: where it now
   * stands and what it is known by. What it is made of, and the revision
   * that was read, stay as they are held, so the draft is still over
   * what it was started from.
   */
  private follow(page: AnyPage): void {
    const held = this.state.page;
    if (held?.id !== page.id) return;
    this.state.page = {
      ...held,
      ...placedOf(page),
      kind: held.kind,
      revision: held.revision,
    };
  }

  // --- the open page ---------------------------------------------------

  async open(id: string, { force = false }: Force = {}): Promise<boolean> {
    if (!force && this.drifted) return false;
    const ask = (this.asked += 1);
    this.state.opening = true;
    let page: AnyPage;
    try {
      page = await this.wiring.fetch(id, this);
    } catch (cause) {
      if (this.asked === ask) this.state.opening = false;
      this.fail("open", cause, id);
    }
    // Overtaken by a later open, or a close.
    if (this.asked !== ask) return false;
    this.state.opening = false;
    this.hold(page);
    this.emitter.emit("opened", { id: this.id, page });
    this.check();
    return true;
  }

  /** Holds a page as the open one, and starts a draft from it. */
  private hold(page: AnyPage): void {
    this.state.page = page;
    this.state.draft = contentOf(page);
    this.state.conflict = null;
    this.state.unread = null;
  }

  close({ force = false }: Force = {}): boolean {
    const { page } = this.state;
    if (!force && this.drifted) return false;
    // An open that is still out is dropped when it answers.
    this.asked += 1;
    this.state.opening = false;
    if (!page) return true;
    this.drop();
    this.emitter.emit("closed", { id: this.id, page });
    return true;
  }

  private drop(): void {
    this.state.page = null;
    this.state.draft = null;
    this.state.conflict = null;
    this.state.unread = null;
  }

  async refresh(): Promise<void> {
    const held = this.state.page;
    if (held) await this.open(held.id, { force: true });
  }

  // --- the draft -------------------------------------------------------

  /** Writes the draft, and says so. Nothing with no page open. */
  private write(draft: AnyContent): void {
    const { page } = this.state;
    if (!page) return;
    this.state.draft = draft;
    this.emitter.emit("edited", { id: this.id, page, draft });
    this.check();
  }

  edit(patch: Partial<Content>): void {
    const { draft } = this.state;
    if (!draft) return;
    const given = loose(patch);
    this.write({
      kind: given.kind ?? draft.kind,
      config: given.config ?? draft.config,
      regions: given.regions ?? draft.regions,
    });
  }

  fill(region: string, blocks: Block[]): void {
    const { draft } = this.state;
    if (!draft) return;
    this.write({ ...draft, regions: { ...draft.regions, [region]: blocks } });
  }

  recast(kind: string): void {
    const { draft } = this.state;
    if (!draft || draft.kind === kind) return;
    this.write({ kind, config: {}, regions: draft.regions });
  }

  revert(): void {
    const { page } = this.state;
    if (!page || !this.drifted) return;
    this.state.draft = contentOf(page);
    this.state.conflict = null;
    this.emitter.emit("reverted", { id: this.id, page });
    this.check();
  }

  // --- storage ---------------------------------------------------------

  /** Runs a write of the wiring, with `saving` set while any is out. */
  private async store<T>(
    stage: FailureStage,
    page: string | undefined,
    run: () => Promise<T>,
  ): Promise<T> {
    this.out += 1;
    this.state.saving = true;
    try {
      return await run();
    } catch (cause) {
      return this.fail(stage, cause, page);
    } finally {
      this.out -= 1;
      if (this.out === 0) this.state.saving = false;
    }
  }

  async save({ overwrite = false } = {}): Promise<boolean> {
    const { page, draft } = this.state;
    if (!page || !draft) return false;
    if (!this.check()) return false;

    const answer = await this.store("save", page.id, () =>
      this.wiring.write(
        page.id,
        { ...draft, revision: overwrite ? null : page.revision },
        this,
      ),
    );
    // Closed, or another page opened, while the write was out.
    const still = this.state.page?.id === page.id;

    if (isStale(answer)) {
      if (still) this.state.conflict = answer.revision;
      this.emitter.emit("stale", {
        id: this.id,
        page,
        revision: answer.revision,
      });
      return false;
    }

    this.place(answer);
    if (still) {
      // An edit made while the write was out stays in the draft, over
      // what was just saved.
      const edited = this.state.draft !== draft;
      this.state.page = answer;
      if (!edited) this.state.draft = contentOf(answer);
      this.state.conflict = null;
    }
    this.emitter.emit("saved", { id: this.id, page: answer });
    return true;
  }

  async create(draft: Draft): Promise<Page> {
    const kind = draft.kind ?? this.config.kind;
    if (kind === undefined) {
      throw new Error(`pages "${this.id}": a new page needs a kind`);
    }
    const page = await this.store("create", undefined, () =>
      this.wiring.create(
        {
          parentId: draft.parentId,
          slug: draft.slug,
          title: draft.title,
          description: draft.description ?? null,
          nav: draft.nav ?? true,
          kind,
          config: draft.config ?? {},
          regions: draft.regions ?? {},
        },
        this,
      ),
    );
    await this.read();
    this.emitter.emit("created", { id: this.id, page });
    return typed(page);
  }

  async update(id: string, body: Body): Promise<Page> {
    const page = await this.store("update", id, () =>
      this.wiring.update(id, body, this),
    );
    this.follow(page);
    // A new slug is in the path of every page under it.
    await this.read();
    this.emitter.emit("updated", { id: this.id, page });
    return typed(page);
  }

  async publish(id: string): Promise<Page> {
    const page = await this.store("publish", id, () =>
      this.wiring.publish(id, this),
    );
    this.follow(page);
    this.place(page);
    this.emitter.emit("published", { id: this.id, page });
    return typed(page);
  }

  async unpublish(id: string): Promise<Page> {
    const page = await this.store("publish", id, () =>
      this.wiring.unpublish(id, this),
    );
    this.follow(page);
    this.place(page);
    this.emitter.emit("unpublished", { id: this.id, page });
    return typed(page);
  }

  async move(id: string, move: Move): Promise<Page> {
    const page = await this.store("move", id, () =>
      this.wiring.move(id, move, this),
    );
    this.follow(page);
    await this.read();
    this.emitter.emit("moved", { id: this.id, page });
    return typed(page);
  }

  async remove(id: string): Promise<void> {
    const held = this.find(id);
    await this.store("remove", id, () => this.wiring.remove(id, this));
    if (this.state.page?.id === id) {
      this.asked += 1;
      this.drop();
    }
    await this.read();
    if (held) {
      this.emitter.emit("removed", { id: this.id, page: placedOf(held) });
    }
  }
}
