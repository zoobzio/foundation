// Constructor-injected seams: a plain state container, the test registry,
// a spy on the API the `post` adapter reads, and vi.fn() listeners. Every
// test drives a transition and asserts the new state and the events.
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlocksService } from "../src/service";
import { createBlocksState } from "../src/state";
import type {
  AnyBlock,
  Block,
  Config,
  Context,
  Options,
  State,
} from "../src/types";
import {
  adapters,
  api,
  byline,
  deferred,
  fakeBlocks,
  intro,
  latest,
  text,
} from "./data";

const posts = vi.spyOn(api, "posts");

afterEach(() => {
  posts.mockReset();
  posts.mockResolvedValue([]);
});

const makeService = (
  overrides: {
    config?: Config;
    blocks?: Block[];
    state?: State;
    options?: Options;
    context?: () => Partial<Context>;
  } = {},
) => {
  const state =
    overrides.state ?? createBlocksState(overrides.blocks ?? fakeBlocks());
  let made = 0;
  const service = new BlocksService(
    "test-blocks",
    overrides.config ?? {},
    state,
    {
      adapters,
      key: () => `new-${(made += 1)}`,
      ...(overrides.context && { context: overrides.context }),
    },
    overrides.options,
  );
  const events = {
    initialized: vi.fn(),
    loaded: vi.fn(),
    inserted: vi.fn(),
    moved: vi.fn(),
    removed: vi.fn(),
    updated: vi.fn(),
    fetched: vi.fn(),
    failed: vi.fn(),
  };
  service.on("initialized", events.initialized);
  service.on("loaded", events.loaded);
  service.on("inserted", events.inserted);
  service.on("moved", events.moved);
  service.on("removed", events.removed);
  service.on("updated", events.updated);
  service.on("fetched", events.fetched);
  service.on("failed", events.failed);
  return { service, state, events };
};

/** A block the registry's types would refuse: what storage may hold. */
const stored = (block: AnyBlock): Block => block as Block;

/** Lets the fetches that are out land. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("roster", () => {
  it("offers each adapter under its type, in the order given", () => {
    const { service } = makeService();
    expect(service.roster.map((offer) => offer.type)).toEqual([
      "text",
      "banner",
      "post",
      "author",
    ]);
    expect(service.roster[2]).toMatchObject({
      type: "post",
      renderer: "cards",
      label: "Latest posts",
      description: "The newest posts, as cards",
      draw: { columns: 3 },
    });
    expect(service.roster[2]?.schema).toBe(adapters.post.schema);
    expect(service.roster[0]?.label).toBeUndefined();
  });

  it("is frozen, list and offers, and the same on each read", () => {
    const { service } = makeService();
    expect(Object.isFrozen(service.roster)).toBe(true);
    expect(service.roster.every((offer) => Object.isFrozen(offer))).toBe(true);
    expect(service.roster).toBe(service.roster);
  });
});

describe("resolved", () => {
  it("is each block, idle, under the renderer its adapter names", () => {
    const { service } = makeService();
    expect(
      service.resolved.map(({ id, renderer, status, props }) => ({
        id,
        renderer,
        status,
        props,
      })),
    ).toEqual([
      { id: "intro", renderer: "prose", status: "idle", props: null },
      { id: "notice", renderer: "prose", status: "idle", props: null },
      { id: "latest", renderer: "cards", status: "idle", props: null },
    ]);
  });

  it("lays a block's draw over its adapter's, arrays replaced", () => {
    const { service } = makeService();
    const [plain, notice, cards] = service.resolved;
    expect(plain?.draw).toEqual({});
    expect(notice?.draw).toEqual({
      width: "wide",
      tone: { muted: true, tags: ["b"] },
    });
    expect(cards?.draw).toEqual({ columns: 3 });
  });

  it("lays a block's settings over the config's, over the defaults", () => {
    const { service } = makeService({
      config: { settings: { failure: "throw" } },
      blocks: [
        intro,
        { ...latest, settings: { watch: true, failure: "isolate" } },
      ],
    });
    expect(service.settings).toEqual({ watch: false, failure: "throw" });
    expect(service.resolved.map((block) => block.settings)).toEqual([
      { watch: false, failure: "throw" },
      { watch: true, failure: "isolate" },
    ]);
  });

  it("has no renderer for a type with no adapter", () => {
    const { service } = makeService({
      blocks: [stored({ id: "x", type: "gone", payload: {} })],
    });
    expect(service.resolved[0]?.renderer).toBeNull();
  });
});

describe("fetch", () => {
  it("answers every block through its adapter", async () => {
    posts.mockResolvedValue([{ title: "One" }, { title: "Two" }]);
    const { service, events } = makeService();
    await service.fetch();
    expect(posts).toHaveBeenCalledWith(2);
    expect(
      service.resolved.map(({ status, props }) => ({ status, props })),
    ).toEqual([
      { status: "ready", props: { text: "Hello" } },
      { status: "ready", props: { text: "Sunday" } },
      {
        status: "ready",
        props: { items: [{ title: "One" }, { title: "Two" }] },
      },
    ]);
    expect(events.fetched).toHaveBeenCalledTimes(3);
    expect(events.fetched).toHaveBeenCalledWith({
      id: "test-blocks",
      block: intro,
      props: { text: "Hello" },
    });
    expect(service.loading).toBe(false);
  });

  it("hands the fetch the payload as the schema reads it", async () => {
    const { service } = makeService({
      blocks: [
        { id: "n", type: "banner", payload: { text: "hi", loud: true } },
      ],
    });
    await service.fetch();
    expect(service.entries.n?.props).toEqual({ text: "HI" });
  });

  it("calls every adapter before anything is awaited", () => {
    const { service } = makeService();
    void service.fetch();
    expect(posts).toHaveBeenCalledTimes(1);
  });

  it("fetches one block by id", async () => {
    const { service } = makeService();
    await service.fetch("intro");
    expect(service.entries.intro?.status).toBe("ready");
    expect(service.entries.latest).toBeUndefined();
    expect(posts).not.toHaveBeenCalled();
  });

  it("is pending, and loading, while a fetch is out", async () => {
    const out = deferred<{ title: string }[]>();
    posts.mockReturnValue(out.promise);
    const { service } = makeService();
    const fetching = service.fetch();
    expect(service.loading).toBe(true);
    expect(service.entries.latest).toEqual({
      status: "pending",
      props: null,
      error: null,
      asked: { payload: '{"limit":2}', context: null },
    });
    out.resolve([]);
    await fetching;
    expect(service.loading).toBe(false);
    expect(service.entries.latest?.status).toBe("ready");
  });

  it("keeps a block's props while it is fetched again", async () => {
    posts.mockResolvedValueOnce([{ title: "One" }]);
    const { service } = makeService();
    await service.fetch("latest");
    const out = deferred<{ title: string }[]>();
    posts.mockReturnValue(out.promise);
    const fetching = service.fetch("latest");
    expect(service.entries.latest).toEqual({
      status: "pending",
      props: { items: [{ title: "One" }] },
      error: null,
      asked: { payload: '{"limit":2}', context: null },
    });
    out.resolve([{ title: "Two" }]);
    await fetching;
    expect(service.entries.latest?.props).toEqual({
      items: [{ title: "Two" }],
    });
  });

  it("drops an answer a later fetch of the block overtook", async () => {
    const first = deferred<{ title: string }[]>();
    const second = deferred<{ title: string }[]>();
    posts
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { service, events } = makeService();
    const one = service.fetch("latest");
    const two = service.fetch("latest");
    second.resolve([{ title: "New" }]);
    await two;
    first.resolve([{ title: "Old" }]);
    await one;
    expect(service.entries.latest?.props).toEqual({
      items: [{ title: "New" }],
    });
    expect(events.fetched).toHaveBeenCalledTimes(1);
  });

  it("drops the answer for a block that was removed", async () => {
    const out = deferred<{ title: string }[]>();
    posts.mockReturnValue(out.promise);
    const { service, events } = makeService();
    const fetching = service.fetch("latest");
    service.remove("latest");
    out.resolve([]);
    await fetching;
    expect(service.entries.latest).toBeUndefined();
    expect(events.fetched).not.toHaveBeenCalled();
  });
});

describe("failure", () => {
  it("marks a block whose fetch throws, and leaves the rest", async () => {
    const cause = new Error("down");
    posts.mockRejectedValue(cause);
    const { service, events } = makeService();
    await service.fetch();
    expect(service.entries.latest).toEqual({
      status: "failed",
      props: null,
      error: "down",
      asked: { payload: '{"limit":2}', context: null },
    });
    expect(service.entries.intro?.status).toBe("ready");
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-blocks",
      block: latest,
      stage: "fetch",
      cause,
    });
  });

  it("marks a block whose payload the schema rejects, unfetched", async () => {
    const { service, events } = makeService({
      blocks: [stored({ id: "bad", type: "post", payload: { limit: "2" } })],
    });
    await service.fetch();
    expect(service.entries.bad?.status).toBe("failed");
    expect(posts).not.toHaveBeenCalled();
    expect(events.failed.mock.calls[0]?.[0].stage).toBe("payload");
  });

  it("marks a block whose type has no adapter", async () => {
    const { service, events } = makeService({
      blocks: [stored({ id: "x", type: "gone", payload: {} })],
    });
    await service.fetch();
    expect(service.entries.x?.error).toMatch(/no adapter/);
    expect(events.failed.mock.calls[0]?.[0].stage).toBe("type");
  });

  it("reads no adapter off the registry's prototype", async () => {
    const { service } = makeService({
      blocks: [stored({ id: "x", type: "toString", payload: {} })],
    });
    await service.fetch();
    expect(service.entries.x?.status).toBe("failed");
  });

  it("drops a failed block's props", async () => {
    posts.mockResolvedValueOnce([{ title: "One" }]);
    const { service } = makeService();
    await service.fetch("latest");
    posts.mockRejectedValue("gone");
    await service.fetch("latest");
    expect(service.entries.latest).toEqual({
      status: "failed",
      props: null,
      error: "gone",
      asked: { payload: '{"limit":2}', context: null },
    });
  });

  it("rejects, once the rest settled, where the failure is to throw", async () => {
    const cause = new Error("down");
    posts.mockRejectedValue(cause);
    const { service } = makeService({
      config: { settings: { failure: "throw" } },
    });
    await expect(service.fetch()).rejects.toBe(cause);
    expect(service.entries.latest?.status).toBe("failed");
    expect(service.entries.intro?.status).toBe("ready");
  });

  it("rejects for the one block that throws among ones that isolate", async () => {
    posts.mockRejectedValue(new Error("down"));
    const { service } = makeService({
      blocks: [intro, { ...latest, settings: { failure: "throw" } }],
    });
    await expect(service.fetch()).rejects.toThrow("down");
  });
});

describe("init", () => {
  it("fetches them all once", async () => {
    const { service, events } = makeService();
    expect(await service.init()).toBe(true);
    expect(service.initialized).toBe(true);
    expect(events.initialized).toHaveBeenCalledWith({ id: "test-blocks" });
    await service.init();
    expect(posts).toHaveBeenCalledTimes(1);
    expect(events.initialized).toHaveBeenCalledTimes(1);
  });

  it("fetches nothing over a container that was filled", async () => {
    const first = makeService();
    await first.service.init();
    posts.mockClear();
    const second = makeService({ state: first.state });
    await second.service.init();
    expect(posts).not.toHaveBeenCalled();
    expect(second.service.resolved[0]?.props).toEqual({ text: "Hello" });
  });

  it("is not initialized where the fetch rejects", async () => {
    posts.mockRejectedValue(new Error("down"));
    const { service, events } = makeService({
      config: { settings: { failure: "throw" } },
    });
    await expect(service.init()).rejects.toThrow("down");
    expect(service.initialized).toBe(false);
    expect(events.initialized).not.toHaveBeenCalled();
  });
});

describe("context", () => {
  /** A service over a context the test moves, and the blocks that read it. */
  const makeRead = (state?: State) => {
    const context: Partial<Context> = { params: { id: "ada" }, query: {} };
    const made = makeService({
      blocks: [structuredClone(intro), structuredClone(byline)],
      ...(state && { state }),
      context: () => context,
    });
    return { ...made, context };
  };

  it("is what the actions answer with, and empty without one", () => {
    const { service, context } = makeRead();
    expect(service.context).toBe(context);
    expect(makeService().service.context).toEqual({});
  });

  it("hands an adapter what its schema reads of it, and no more", async () => {
    const fetch = vi.spyOn(adapters.author, "fetch");
    const { service } = makeRead();
    await service.fetch();
    expect(fetch).toHaveBeenCalledWith(
      { prefix: "By" },
      { params: { id: "ada" } },
    );
    expect(service.entries.byline?.props).toEqual({ text: "By ada" });
    fetch.mockRestore();
  });

  it("hands nothing of it to an adapter that reads none", async () => {
    const fetch = vi.spyOn(text, "fetch");
    const { service } = makeRead();
    await service.fetch("intro");
    expect(fetch).toHaveBeenCalledWith({ text: "Hello" }, undefined);
    expect(service.entries.intro?.asked).toEqual({
      payload: '{"text":"Hello"}',
      context: null,
    });
    fetch.mockRestore();
  });

  it("marks a block whose adapter's schema refuses it, unfetched", async () => {
    const fetch = vi.spyOn(adapters.author, "fetch");
    const { service, events } = makeService({ blocks: [byline] });
    await service.fetch();
    expect(fetch).not.toHaveBeenCalled();
    expect(service.entries.byline?.status).toBe("failed");
    expect(events.failed).toHaveBeenCalledWith(
      expect.objectContaining({ block: byline, stage: "context" }),
    );
    fetch.mockRestore();
  });

  it("refreshes the blocks whose adapter reads what moved, and no other", async () => {
    const { service, events, context } = makeRead();
    await service.fetch();
    events.fetched.mockClear();
    // Nothing an adapter reads.
    context.query = { page: "2" };
    await service.refresh();
    expect(events.fetched).not.toHaveBeenCalled();

    context.params = { id: "grace" };
    await service.refresh();
    expect(events.fetched).toHaveBeenCalledTimes(1);
    expect(service.entries.byline?.props).toEqual({ text: "By grace" });
  });

  it("fetches a block that failed for want of it once it is there", async () => {
    const { service, context } = makeRead();
    context.params = {};
    await service.fetch();
    expect(service.entries.byline?.status).toBe("failed");
    await service.refresh();
    expect(service.entries.byline?.status).toBe("failed");
    context.params = { id: "ada" };
    await service.refresh();
    expect(service.entries.byline?.props).toEqual({ text: "By ada" });
  });

  it("drops what was answered in another context while a fetch is out", async () => {
    const { service, context } = makeRead();
    await service.fetch();
    const out = deferred<{ text: string }>();
    const fetch = vi.spyOn(adapters.author, "fetch");
    fetch.mockReturnValue(out.promise);
    // The same context: what is held is drawn until the answer lands.
    const again = service.fetch("byline");
    expect(service.entries.byline?.props).toEqual({ text: "By ada" });
    context.params = { id: "grace" };
    const moved = service.fetch("byline");
    expect(service.entries.byline).toMatchObject({
      status: "pending",
      props: null,
    });
    out.resolve({ text: "By grace" });
    await Promise.all([again, moved]);
    expect(service.entries.byline?.props).toEqual({ text: "By grace" });
    fetch.mockRestore();
  });

  it("fetches again, over a container filled in another context", async () => {
    const first = makeRead();
    await first.service.init();
    // Another service over the container, as where a page is drawn again
    // at another address: what an entry answers is held with it.
    const second = makeRead(first.state);
    await second.service.init();
    expect(second.events.fetched).not.toHaveBeenCalled();

    second.context.params = { id: "grace" };
    await second.service.init();
    expect(second.events.fetched).toHaveBeenCalledTimes(1);
    expect(second.service.entries.byline?.props).toEqual({ text: "By grace" });
    expect(second.service.entries.intro?.props).toEqual({ text: "Hello" });
  });
});

describe("refresh", () => {
  it("fetches the blocks whose payload moved since their fetch", async () => {
    const { service, events } = makeService();
    await service.fetch();
    events.fetched.mockClear();
    posts.mockClear();
    await service.refresh();
    expect(events.fetched).not.toHaveBeenCalled();

    service.update("latest", { payload: { limit: 5 } });
    await service.refresh();
    expect(posts).toHaveBeenCalledWith(5);
    expect(events.fetched).toHaveBeenCalledTimes(1);
  });

  it("leaves an entry that says nothing of what it answers", async () => {
    const state = createBlocksState([structuredClone(intro)]);
    state.entries = {
      intro: { status: "ready", props: { text: "Put there" }, error: null },
    };
    const { service, events } = makeService({ state });
    await service.refresh();
    expect(events.fetched).not.toHaveBeenCalled();
  });

  it("fetches a block never fetched, and one by id alone", async () => {
    const { service } = makeService();
    await service.refresh("intro");
    expect(service.entries.intro?.status).toBe("ready");
    expect(service.entries.notice).toBeUndefined();
  });
});

describe("the list", () => {
  it("finds a block by id", () => {
    const { service } = makeService();
    expect(service.find("intro")).toEqual(intro);
    expect(service.find("nope")).toBeUndefined();
  });

  it("loads a list, keeping what was fetched for the blocks that stay", async () => {
    const { service, events } = makeService();
    await service.fetch();
    const next: Block[] = [
      latest,
      { id: "fresh", type: "text", payload: { text: "New" } },
    ];
    service.load(next);
    expect(service.blocks).toEqual(next);
    expect(service.blocks).not.toBe(next);
    expect(Object.keys(service.entries)).toEqual(["latest"]);
    expect(service.resolved.map((block) => block.status)).toEqual([
      "ready",
      "idle",
    ]);
    expect(events.loaded).toHaveBeenCalledWith({
      id: "test-blocks",
      blocks: next,
    });
  });

  it("inserts at the end, naming a draft that has no id", () => {
    const { service, events } = makeService();
    const block = service.insert({ type: "text", payload: { text: "End" } });
    expect(block.id).toBe("new-1");
    expect(service.blocks.at(-1)).toEqual(block);
    expect(events.inserted).toHaveBeenCalledWith({
      id: "test-blocks",
      block,
      index: 3,
    });
  });

  it("inserts at an index, kept within the list", () => {
    const { service } = makeService();
    service.insert({ id: "a", type: "text", payload: { text: "A" } }, 1);
    service.insert({ id: "b", type: "text", payload: { text: "B" } }, -4);
    service.insert({ id: "c", type: "text", payload: { text: "C" } }, 99);
    expect(service.blocks.map((block) => block.id)).toEqual([
      "b",
      "intro",
      "a",
      "notice",
      "latest",
      "c",
    ]);
  });

  it("refuses an id already held", () => {
    const { service } = makeService();
    expect(() =>
      service.insert({ id: "intro", type: "text", payload: { text: "" } }),
    ).toThrow(/already held/);
  });

  it("moves a block", () => {
    const { service, events } = makeService();
    expect(service.move("latest", 0)).toBe(true);
    expect(service.blocks.map((block) => block.id)).toEqual([
      "latest",
      "intro",
      "notice",
    ]);
    expect(events.moved).toHaveBeenCalledWith({
      id: "test-blocks",
      block: latest,
      from: 2,
      to: 0,
    });
  });

  it("moves nothing to where it is, past the end, or of no block", () => {
    const { service, events } = makeService();
    expect(service.move("intro", 0)).toBe(false);
    expect(service.move("latest", 99)).toBe(false);
    expect(service.move("nope", 0)).toBe(false);
    expect(events.moved).not.toHaveBeenCalled();
  });

  it("removes a block and what was fetched for it", async () => {
    const { service, events } = makeService();
    await service.fetch();
    expect(service.remove("notice")).toBe(true);
    expect(service.blocks.map((block) => block.id)).toEqual([
      "intro",
      "latest",
    ]);
    expect(service.entries.notice).toBeUndefined();
    expect(events.removed.mock.calls[0]?.[0].index).toBe(1);
    expect(service.remove("notice")).toBe(false);
  });

  it("updates what a patch names, and leaves the rest", () => {
    const { service, events } = makeService();
    expect(service.update("notice", { draw: { width: "narrow" } })).toBe(true);
    const block = service.find("notice");
    expect(block).toEqual({
      id: "notice",
      type: "banner",
      payload: { text: "Sunday" },
      draw: { width: "narrow" },
    });
    expect(events.updated.mock.calls[0]?.[0].before.draw).toEqual({
      tone: { tags: ["b"] },
    });
    service.update("notice", { settings: { watch: true } });
    expect(service.find("notice")?.settings).toEqual({ watch: true });
    expect(service.update("nope", {})).toBe(false);
  });
});

describe("write", () => {
  it("writes what was edited into the payload, through the adapter", () => {
    const { service, events } = makeService();
    expect(service.write("intro", { text: "Hello again" })).toBe(true);
    expect(service.find("intro")?.payload).toEqual({ text: "Hello again" });
    expect(events.updated).toHaveBeenCalledTimes(1);
    expect(events.updated.mock.calls[0]?.[0].before.payload).toEqual({
      text: "Hello",
    });
  });

  it("fetches a watched block for what was written", async () => {
    const { service } = makeService({ config: { settings: { watch: true } } });
    await service.init();
    service.write("intro", { text: "Hello again" });
    await settle();
    expect(service.entries.intro?.props).toEqual({ text: "Hello again" });
  });

  it("writes nothing where the adapter has no write, or no block is held", () => {
    const { service, events } = makeService();
    expect(service.write("notice", { text: "Monday" })).toBe(false);
    expect(service.find("notice")?.payload).toEqual({ text: "Sunday" });
    expect(service.write("nope", { text: "Monday" })).toBe(false);
    expect(events.updated).not.toHaveBeenCalled();
  });
});

describe("watch", () => {
  it("fetches a watched block as it is inserted", async () => {
    const { service } = makeService({ config: { settings: { watch: true } } });
    const block = service.insert({ type: "text", payload: { text: "Now" } });
    await settle();
    expect(service.entries[block.id]?.props).toEqual({ text: "Now" });
  });

  it("fetches a watched block again as its payload changes", async () => {
    const { service } = makeService({
      blocks: [{ ...latest, settings: { watch: true } }],
    });
    await service.fetch();
    posts.mockClear();
    service.update("latest", { payload: { limit: 9 } });
    await settle();
    expect(posts).toHaveBeenCalledWith(9);
  });

  it("fetches nothing for a change that is not of the payload", async () => {
    const { service } = makeService({
      blocks: [{ ...latest, settings: { watch: true } }],
    });
    await service.fetch();
    posts.mockClear();
    service.update("latest", { draw: { columns: 2 } });
    await settle();
    expect(posts).not.toHaveBeenCalled();
  });

  it("leaves a block that is not watched as it was fetched", async () => {
    const { service } = makeService();
    await service.fetch();
    posts.mockClear();
    service.update("latest", { payload: { limit: 9 } });
    service.insert({ id: "more", type: "post", payload: { limit: 1 } });
    await settle();
    expect(posts).not.toHaveBeenCalled();
  });

  it("keeps a watched block's failure to its entry", async () => {
    posts.mockRejectedValue(new Error("down"));
    const { service, events } = makeService({
      config: { settings: { watch: true, failure: "throw" } },
      blocks: [],
    });
    service.insert({ id: "more", type: "post", payload: { limit: 1 } });
    await settle();
    expect(service.entries.more?.status).toBe("failed");
    expect(events.failed).toHaveBeenCalledTimes(1);
  });
});

describe("the container", () => {
  it("emits a change for each field written", () => {
    const { service } = makeService();
    const change = vi.fn();
    service.on("change", change);
    service.remove("intro");
    expect(change.mock.calls.map(([event]) => event.field)).toEqual([
      "blocks",
      "entries",
    ]);
  });

  it("reads and writes through the middleware", () => {
    const { service, state } = makeService({
      options: {
        get: { state: { blocks: (blocks) => blocks.slice(0, 1) } },
        set: { state: { loading: () => false } },
      },
    });
    expect(service.blocks).toHaveLength(1);
    expect(state.blocks).toHaveLength(3);
  });

  it("freezes its config", () => {
    const { service } = makeService({ config: { settings: { watch: true } } });
    expect(Object.isFrozen(service.config)).toBe(true);
  });

  it("stops telling a listener that left", () => {
    const { service } = makeService();
    const loaded = vi.fn();
    const off = service.on("loaded", loaded);
    off();
    service.load([]);
    expect(loaded).not.toHaveBeenCalled();
  });
});

describe("prepare", () => {
  const make = (
    prepare: NonNullable<
      ConstructorParameters<typeof BlocksService>[3]["prepare"]
    >,
  ) =>
    new BlocksService(
      "test-blocks",
      {},
      createBlocksState([structuredClone(intro)]),
      {
        adapters,
        prepare,
      },
    );

  it("is handed a block as it is about to be drawn, before its props are held", async () => {
    const seen: unknown[] = [];
    const service = make((block) => {
      seen.push({ ...block, held: service.resolved[0]?.status });
    });
    await service.init();
    expect(seen).toEqual([
      expect.objectContaining({
        id: "intro",
        renderer: "prose",
        status: "ready",
        props: { text: "Hello" },
        held: "pending",
      }),
    ]);
    expect(service.resolved[0]?.status).toBe("ready");
  });

  it("is waited on by the fetch", async () => {
    const gate = deferred<void>();
    const service = make(() => gate.promise);
    let settled = false;
    const fetching = service.init().then(() => {
      settled = true;
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(settled).toBe(false);
    expect(service.resolved[0]?.status).toBe("pending");
    gate.resolve();
    await fetching;
    expect(service.resolved[0]?.status).toBe("ready");
  });

  it("fails the block where it throws", async () => {
    const failed = vi.fn();
    const service = make(() => {
      throw new Error("No machine");
    });
    service.on("failed", failed);
    await service.init();
    expect(service.resolved[0]).toMatchObject({
      status: "failed",
      error: "No machine",
    });
    expect(failed).toHaveBeenCalledWith(
      expect.objectContaining({ stage: "fetch" }),
    );
  });
});

describe("snapshot and restore", () => {
  const make = (blocks: Block[] = fakeBlocks()) =>
    new BlocksService("test-blocks", {}, createBlocksState(blocks), {
      adapters,
    });

  /** A snapshot as it is carried: through JSON. */
  const carried = async () => {
    const service = make();
    await service.init();
    return JSON.parse(JSON.stringify(service.snapshot()));
  };

  it("answers with the entries themselves, and whether the first fetch settled", async () => {
    const service = make();
    expect(service.snapshot()).toEqual({ entries: {}, initialized: false });
    await service.init();
    const snapshot = service.snapshot();
    expect(snapshot.initialized).toBe(true);
    expect(snapshot.entries).toBe(service.entries);
  });

  it("holds what another service fetched, and fetches nothing", async () => {
    const snapshot = await carried();
    posts.mockClear();
    const service = make();
    service.restore(snapshot);
    expect(posts).not.toHaveBeenCalled();
    expect(service.initialized).toBe(true);
    expect(service.resolved.map((block) => block.status)).toEqual([
      "ready",
      "ready",
      "ready",
    ]);
    expect(service.resolved[0]?.props).toEqual({ text: "Hello" });
    // What is held answers what each block asks: nothing has moved.
    await service.refresh();
    expect(posts).not.toHaveBeenCalled();
  });

  it("leaves out a block that is not held, and one of another payload", async () => {
    const snapshot = await carried();
    const service = make([
      { id: "intro", type: "text", payload: { text: "Another" } },
    ]);
    service.restore(snapshot);
    expect(Object.keys(service.entries)).toEqual([]);
    expect(service.resolved[0]?.status).toBe("idle");
  });

  it("keeps what a block already holds an answer in", async () => {
    const snapshot = await carried();
    const service = make();
    await service.init();
    const held = service.entries;
    service.restore(snapshot);
    expect(service.entries).toBe(held);
  });
});

describe("source", () => {
  /** A service over a list held somewhere else: here, a variable. */
  const makeSourced = (list: Block[] = fakeBlocks()) => {
    const held = { list };
    const write = vi.fn((blocks: Block[]) => {
      held.list = blocks;
    });
    const state = createBlocksState();
    const service = new BlocksService("sourced", {}, state, {
      adapters,
      source: { read: () => held.list, write },
    });
    return { service, state, held, write };
  };

  it("reads the list off the source, and keeps none of its own", async () => {
    const { service, state, held } = makeSourced();
    expect(service.blocks).toBe(held.list);
    expect(service.resolved.map((block) => block.id)).toEqual(
      held.list.map((block) => block.id),
    );
    await service.init();
    expect(Object.keys(service.entries)).toEqual(
      held.list.map((block) => block.id),
    );
    expect(state.blocks).toEqual([]);
  });

  it("follows a list that changed under it", () => {
    const { service, held } = makeSourced();
    const [first] = held.list;
    held.list = [first!];
    expect(service.blocks).toEqual([first]);
    expect(service.find(first!.id)).toBe(first);
  });

  it("writes every edit of the list to the source, whole", () => {
    const { service, state, held, write } = makeSourced();
    const ids = () => held.list.map((block) => block.id);
    const before = ids();
    service.insert({ id: "new", type: "text", payload: { text: "New" } }, 0);
    expect(ids()).toEqual(["new", ...before]);
    service.move("new", before.length);
    expect(ids()).toEqual([...before, "new"]);
    service.update("new", { payload: { text: "Newer" } });
    expect(service.find("new")?.payload).toEqual({ text: "Newer" });
    service.remove("new");
    expect(ids()).toEqual(before);
    service.load([]);
    expect(held.list).toEqual([]);
    expect(write).toHaveBeenCalledTimes(5);
    expect(state.blocks).toEqual([]);
  });

  it("refreshes for a list that changed: the new fetched, the gone dropped", async () => {
    const { service, held } = makeSourced();
    await service.init();
    const [first, ...rest] = held.list;
    held.list = [
      ...rest,
      { id: "new", type: "text", payload: { text: "New" } },
    ];
    await service.refresh();
    expect(service.entries[first!.id]).toBeUndefined();
    expect(service.entries.new?.status).toBe("ready");
    expect(Object.keys(service.entries).sort()).toEqual(
      held.list.map((block) => block.id).sort(),
    );
  });
});
