// Constructor-injected seams: a plain state container, a site in memory
// the actions close over, each wrapped in vi.fn(), and vi.fn() listeners.
// Every test drives a transition and asserts the new state and the side
// channels (action calls, events).
import { describe, expect, it, vi } from "vitest";
import { PagesService } from "../src/service";
import { createPagesState } from "../src/state";
import type { Actions, Config, Options, State } from "../src/types";
import { kinds, makeSite } from "./data";

const makeService = (
  overrides: {
    config?: Config;
    actions?: Partial<Actions>;
    options?: Options;
    state?: State;
  } = {},
) => {
  const site = makeSite();
  const state = overrides.state ?? createPagesState();
  const mocks = {
    tree: vi.fn(site.tree),
    fetch: vi.fn(site.fetch),
    create: vi.fn(site.create),
    update: vi.fn(site.update),
    write: vi.fn(site.write),
    publish: vi.fn(site.publish),
    unpublish: vi.fn(site.unpublish),
    move: vi.fn(site.move),
    remove: vi.fn(site.remove),
  };
  const actions: Actions = { kinds, ...mocks, ...overrides.actions };
  const service = new PagesService(
    "test-pages",
    overrides.config ?? { kind: "stack" },
    state,
    actions,
    overrides.options,
  );
  const events = {
    initialized: vi.fn(),
    loaded: vi.fn(),
    opened: vi.fn(),
    closed: vi.fn(),
    edited: vi.fn(),
    reverted: vi.fn(),
    saved: vi.fn(),
    stale: vi.fn(),
    created: vi.fn(),
    updated: vi.fn(),
    moved: vi.fn(),
    removed: vi.fn(),
    published: vi.fn(),
    unpublished: vi.fn(),
    failed: vi.fn(),
  };
  service.on("initialized", events.initialized);
  service.on("loaded", events.loaded);
  service.on("opened", events.opened);
  service.on("closed", events.closed);
  service.on("edited", events.edited);
  service.on("reverted", events.reverted);
  service.on("saved", events.saved);
  service.on("stale", events.stale);
  service.on("created", events.created);
  service.on("updated", events.updated);
  service.on("moved", events.moved);
  service.on("removed", events.removed);
  service.on("published", events.published);
  service.on("unpublished", events.unpublished);
  service.on("failed", events.failed);
  return { service, state, site, actions: mocks, events };
};

/** A service past `init`, with a page open. */
const opened = async (
  id = "about",
  overrides: Parameters<typeof makeService>[0] = {},
) => {
  const made = makeService(overrides);
  await made.service.init();
  await made.service.open(id);
  made.actions.tree.mockClear();
  made.events.failed.mockClear();
  return made;
};

const paths = (service: PagesService) => service.nodes.map((node) => node.path);

const TEXT = { id: "n1", type: "text" as const, payload: { text: "New" } };

describe("the roster", () => {
  it("lists the kinds on offer, each under its key, frozen", () => {
    const { service } = makeService();
    expect(service.roster.map((offer) => offer.key)).toEqual([
      "stack",
      "sidebar",
    ]);
    expect(service.roster[0]).toMatchObject({
      label: "Stack",
      regions: ["main"],
    });
    expect(Object.isFrozen(service.roster)).toBe(true);
    expect(Object.isFrozen(service.roster[0])).toBe(true);
    expect(Object.isFrozen(service.config)).toBe(true);
  });
});

describe("init", () => {
  it("loads the tree once and emits initialized", async () => {
    const { service, actions, events } = makeService();
    expect(service.tree).toBeNull();
    expect(service.nodes).toEqual([]);

    const loading = service.init();
    expect(service.loading).toBe(true);
    expect(await loading).toBe(true);

    expect(service.loading).toBe(false);
    expect(service.initialized).toBe(true);
    expect(paths(service)).toEqual(["/", "/about", "/about/staff", "/visit"]);
    expect(events.loaded).toHaveBeenCalledTimes(1);
    expect(events.initialized).toHaveBeenCalledWith({
      id: "test-pages",
      tree: service.tree,
    });

    await service.init();
    expect(actions.tree).toHaveBeenCalledTimes(1);
  });

  it("reads nothing over a container that was initialized", async () => {
    const tree = await makeSite().tree();
    const state = { ...createPagesState(tree), initialized: true };
    const { service, actions } = makeService({ state });
    await service.init();
    expect(actions.tree).not.toHaveBeenCalled();
    expect(service.tree).toBe(tree);
  });

  it("fails as the tree does, and stays uninitialized", async () => {
    const cause = new Error("offline");
    const { service, events } = makeService({
      actions: { tree: vi.fn().mockRejectedValue(cause) },
    });
    await expect(service.init()).rejects.toBe(cause);
    expect(service.initialized).toBe(false);
    expect(service.loading).toBe(false);
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "tree",
      cause,
    });
  });

  it("reads the tree again on load", async () => {
    const { service, site, actions, events } = makeService();
    await service.init();
    site.get("about").title = "About us";
    await service.load();
    expect(actions.tree).toHaveBeenCalledTimes(2);
    expect(service.find("about")?.title).toBe("About us");
    expect(events.loaded).toHaveBeenCalledTimes(2);
    expect(events.initialized).toHaveBeenCalledTimes(1);
  });
});

describe("the tree", () => {
  it("finds a node by its id and by its path", async () => {
    const { service } = makeService();
    await service.init();
    expect(service.find("staff")?.path).toBe("/about/staff");
    expect(service.find("gone")).toBeUndefined();
    expect(service.at("/about/staff")?.id).toBe("staff");
    expect(service.at("/about/")?.id).toBe("about");
    expect(service.at("/")?.id).toBe("root");
    expect(service.at("/nowhere")).toBeUndefined();
  });

  it("matches an address to a page, with the parameters read off it", async () => {
    const { service, site } = makeService();
    expect(service.match("/about")).toBeUndefined();
    await service.init();
    expect(service.match("/about/staff/")?.node.id).toBe("staff");
    expect(service.match("/about/staff")?.params).toEqual({});
    expect(service.match("/about/ada")).toBeUndefined();

    await service.create({ parentId: "about", slug: ":id", title: "Person" });
    const made = site.rows.at(-1);
    expect(service.match("/about/ada")).toEqual({
      node: service.find(made?.id ?? ""),
      params: { id: "ada" },
    });
    // A page of that very slug is taken first.
    expect(service.match("/about/staff")?.node.id).toBe("staff");
    expect(service.at("/about/:id")?.id).toBe(made?.id);
  });

  it("walks the trail from the root down to a page", async () => {
    const { service } = makeService();
    await service.init();
    expect(service.trail("staff").map((node) => node.id)).toEqual([
      "root",
      "about",
      "staff",
    ]);
    expect(service.trail("root").map((node) => node.id)).toEqual(["root"]);
    expect(service.trail("gone")).toEqual([]);
  });

  it("says a page is live when it and every page above it are published", async () => {
    const { service } = makeService();
    await service.init();
    expect(service.live("staff")).toBe(true);
    await service.unpublish("about");
    expect(service.live("staff")).toBe(false);
    expect(service.live("about")).toBe(false);
    expect(service.live("visit")).toBe(true);
    expect(service.live("gone")).toBe(false);
  });
});

describe("open", () => {
  it("reads the page whole and starts a draft from it", async () => {
    const { service, actions, events } = makeService();
    await service.init();

    const opening = service.open("about");
    expect(service.opening).toBe(true);
    expect(await opening).toBe(true);

    expect(service.opening).toBe(false);
    expect(actions.fetch).toHaveBeenCalledWith("about", service);
    expect(service.page).toMatchObject({ id: "about", path: "/about" });
    expect(service.draft).toEqual({
      kind: "stack",
      config: {},
      regions: {
        main: [{ id: "a1", type: "text", payload: { text: "Who we are" } }],
      },
    });
    expect(service.drifted).toBe(false);
    expect(service.unread).toBeNull();
    expect(events.opened).toHaveBeenCalledWith({
      id: "test-pages",
      page: service.page,
    });
  });

  it("is left as it is while the open page has drifted, unless forced", async () => {
    const { service, actions } = await opened();
    service.fill("main", [TEXT]);

    expect(await service.open("visit")).toBe(false);
    expect(service.page?.id).toBe("about");
    expect(actions.fetch).toHaveBeenCalledTimes(1);

    expect(await service.open("visit", { force: true })).toBe(true);
    expect(service.page?.id).toBe("visit");
    expect(service.drifted).toBe(false);
  });

  it("drops the answer a later open overtook", async () => {
    const { service, site } = makeService();
    await service.init();
    let release = () => {};
    const slow = new Promise<void>((resolve) => {
      release = resolve;
    });
    const fetch = vi.fn(async (id: string) => {
      if (id === "about") await slow;
      return site.fetch(id);
    });
    const made = makeService({ actions: { fetch } });
    await made.service.init();

    const first = made.service.open("about");
    const second = made.service.open("visit");
    expect(await second).toBe(true);
    release();
    expect(await first).toBe(false);
    expect(made.service.page?.id).toBe("visit");
    expect(made.service.opening).toBe(false);
    expect(made.events.opened).toHaveBeenCalledTimes(1);
    expect(service.page).toBeNull();
  });

  it("fails as the fetch does, and keeps what was open", async () => {
    const { service, actions, events } = await opened();
    const cause = new Error("gone");
    actions.fetch.mockRejectedValueOnce(cause);

    await expect(service.open("staff")).rejects.toBe(cause);
    expect(service.page?.id).toBe("about");
    expect(service.opening).toBe(false);
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "open",
      cause,
      page: "staff",
    });
  });
});

describe("close", () => {
  it("drops the page and its draft, unless it has drifted", async () => {
    const { service, events } = await opened();
    service.fill("main", [TEXT]);
    expect(service.close()).toBe(false);
    expect(service.page).not.toBeNull();

    expect(service.close({ force: true })).toBe(true);
    expect(service.page).toBeNull();
    expect(service.draft).toBeNull();
    expect(service.reading).toBeNull();
    expect(service.drifted).toBe(false);
    expect(events.closed).toHaveBeenCalledTimes(1);

    expect(service.close()).toBe(true);
    expect(events.closed).toHaveBeenCalledTimes(1);
  });

  it("drops the answer of an open that is still out", async () => {
    const { service } = makeService();
    await service.init();
    const opening = service.open("about");
    service.close();
    expect(await opening).toBe(false);
    expect(service.page).toBeNull();
    expect(service.opening).toBe(false);
  });
});

describe("the reading", () => {
  it("draws the regions of the kind, in its order", async () => {
    const { service } = await opened("visit");
    const reading = service.reading;
    expect(reading).toMatchObject({
      ok: true,
      kind: { key: "sidebar" },
      config: { side: "end", width: 320 },
    });
    expect(reading?.ok && Object.keys(reading.regions)).toEqual([
      "main",
      "aside",
    ]);
  });

  it("marks a page whose kind the app has none of", async () => {
    const { service, site, events } = makeService();
    site.get("about").kind = "gallery";
    await service.init();
    await service.open("about");

    expect(service.page?.id).toBe("about");
    expect(service.unread).toEqual({
      stage: "kind",
      error: 'pages: no kind "gallery"',
    });
    expect(service.reading).toMatchObject({ ok: false, stage: "kind" });
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "kind",
      cause: expect.any(Error),
      page: "about",
    });
  });

  it("marks a page whose config its kind cannot read", async () => {
    const { service, site, events } = makeService();
    site.get("visit").config = { side: "top" };
    await service.init();
    await service.open("visit");

    expect(service.unread?.stage).toBe("config");
    expect(events.failed).toHaveBeenCalledWith(
      expect.objectContaining({ stage: "config", page: "visit" }),
    );
  });

  it("is read again as the draft is edited, and says so once", async () => {
    const { service, events } = await opened("visit");
    service.edit({ config: { side: "top" } as never });
    expect(service.unread?.stage).toBe("config");
    expect(events.failed).toHaveBeenCalledTimes(1);

    // Still unreadable the same way: nothing more is said.
    service.fill("main", []);
    expect(events.failed).toHaveBeenCalledTimes(1);

    service.edit({ config: { side: "start" } });
    expect(service.unread).toBeNull();
    expect(service.reading).toMatchObject({ ok: true });
  });
});

describe("the draft", () => {
  it("fills one region and leaves the rest", async () => {
    const { service, events } = await opened("visit");
    const before = service.draft?.regions.aside;
    service.fill("main", [TEXT]);

    expect(service.draft?.regions.main).toEqual([TEXT]);
    expect(service.draft?.regions.aside).toBe(before);
    expect(service.drifted).toBe(true);
    // What was saved is as it was.
    expect(service.page?.regions.main).toHaveLength(1);
    expect(events.edited).toHaveBeenCalledWith({
      id: "test-pages",
      page: service.page,
      draft: service.draft,
    });
  });

  it("edits any of the three, each whole", async () => {
    const { service } = await opened("visit");
    service.edit({ config: { side: "start", width: 400 } });
    expect(service.draft).toMatchObject({
      kind: "sidebar",
      config: { side: "start", width: 400 },
    });
    expect(service.draft?.regions.aside).toHaveLength(1);

    service.edit({ regions: { main: [TEXT] } });
    expect(service.draft?.regions).toEqual({ main: [TEXT] });
  });

  it("has not drifted when it is edited back to what was saved", async () => {
    const { service } = await opened("visit");
    service.edit({ config: { side: "start" } });
    expect(service.drifted).toBe(true);
    service.edit({ config: { side: "end" } });
    expect(service.drifted).toBe(false);
  });

  it("recasts to another kind, keeping every region", async () => {
    const { service } = await opened("visit");
    service.recast("stack");

    expect(service.draft).toMatchObject({ kind: "stack", config: {} });
    expect(Object.keys(service.draft?.regions ?? {})).toEqual([
      "main",
      "aside",
    ]);
    const reading = service.reading;
    expect(reading?.ok && Object.keys(reading.regions)).toEqual(["main"]);
    expect(reading?.ok && Object.keys(reading.held)).toEqual(["aside"]);

    // Back again: the list it did not draw is drawn as it was.
    service.recast("sidebar");
    expect(service.draft?.regions.aside).toEqual(service.page?.regions.aside);
    // Its config started over, and the kind needs one.
    expect(service.unread?.stage).toBe("config");
  });

  it("does nothing recast to the kind it is", async () => {
    const { service, events } = await opened("visit");
    service.recast("sidebar");
    expect(service.draft?.config).toEqual({ side: "end" });
    expect(events.edited).not.toHaveBeenCalled();
  });

  it("reverts to what was saved", async () => {
    const { service, events } = await opened("visit");
    service.recast("stack");
    service.fill("main", []);
    service.revert();

    expect(service.drifted).toBe(false);
    expect(service.draft).toEqual({
      kind: "sidebar",
      config: { side: "end" },
      regions: service.page?.regions,
    });
    expect(events.reverted).toHaveBeenCalledTimes(1);

    service.revert();
    expect(events.reverted).toHaveBeenCalledTimes(1);
  });

  it("is nothing to edit with no page open", async () => {
    const { service, events } = makeService();
    await service.init();
    service.fill("main", [TEXT]);
    service.edit({ regions: {} });
    service.recast("sidebar");
    service.revert();
    expect(service.draft).toBeNull();
    expect(events.edited).not.toHaveBeenCalled();
    expect(await service.save()).toBe(false);
  });
});

describe("save", () => {
  it("stores the draft over the revision that was read", async () => {
    const { service, site, actions, events } = await opened();
    service.fill("main", [TEXT]);

    const saving = service.save();
    expect(service.saving).toBe(true);
    expect(await saving).toBe(true);

    expect(service.saving).toBe(false);
    expect(actions.write).toHaveBeenCalledWith(
      "about",
      { kind: "stack", config: {}, regions: { main: [TEXT] }, revision: 1 },
      service,
    );
    expect(site.get("about").regions.main).toEqual([TEXT]);
    expect(service.page).toMatchObject({ revision: 2 });
    expect(service.drifted).toBe(false);
    expect(service.find("about")?.revision).toBe(2);
    expect(events.saved).toHaveBeenCalledWith({
      id: "test-pages",
      page: service.page,
    });
  });

  it("holds a conflict where the page was written since", async () => {
    const { service, site, events } = await opened();
    // Someone else, meanwhile.
    await site.write("about", {
      kind: "stack",
      config: {},
      regions: { main: [] },
      revision: 1,
    });
    service.fill("main", [TEXT]);

    expect(await service.save()).toBe(false);
    expect(service.conflict).toBe(2);
    expect(service.page?.revision).toBe(1);
    expect(service.drifted).toBe(true);
    expect(site.get("about").regions.main).toEqual([]);
    expect(events.stale).toHaveBeenCalledWith({
      id: "test-pages",
      page: service.page,
      revision: 2,
    });
    expect(events.saved).not.toHaveBeenCalled();
  });

  it("settles a conflict by writing over what is held", async () => {
    const { service, site, actions } = await opened();
    await site.write("about", { ...site.get("about"), revision: 1 });
    service.fill("main", [TEXT]);
    await service.save();

    expect(await service.save({ overwrite: true })).toBe(true);
    expect(actions.write).toHaveBeenLastCalledWith(
      "about",
      expect.objectContaining({ revision: null }),
      service,
    );
    expect(service.conflict).toBeNull();
    expect(service.page?.revision).toBe(3);
    expect(site.get("about").regions.main).toEqual([TEXT]);
  });

  it("settles a conflict by reading the page again", async () => {
    const { service, site } = await opened();
    await site.write("about", {
      kind: "stack",
      config: {},
      regions: { main: [] },
      revision: 1,
    });
    service.fill("main", [TEXT]);
    await service.save();

    await service.refresh();
    expect(service.conflict).toBeNull();
    expect(service.page?.revision).toBe(2);
    expect(service.draft?.regions.main).toEqual([]);
    expect(service.drifted).toBe(false);
  });

  it("stores nothing a kind cannot read", async () => {
    const { service, actions } = await opened("visit");
    service.recast("sidebar");
    service.edit({ config: {} as never });

    expect(await service.save()).toBe(false);
    expect(actions.write).not.toHaveBeenCalled();
    expect(service.unread?.stage).toBe("config");
  });

  it("keeps an edit made while the write was out", async () => {
    const { service } = await opened();
    service.fill("main", [TEXT]);
    const saving = service.save();
    service.fill("main", []);
    await saving;

    expect(service.page).toMatchObject({ revision: 2 });
    expect(service.page?.regions.main).toEqual([TEXT]);
    expect(service.draft?.regions.main).toEqual([]);
    expect(service.drifted).toBe(true);
  });

  it("fails as the write does, and keeps the draft", async () => {
    const { service, actions, events } = await opened();
    const cause = new Error("offline");
    actions.write.mockRejectedValueOnce(cause);
    service.fill("main", [TEXT]);

    await expect(service.save()).rejects.toBe(cause);
    expect(service.saving).toBe(false);
    expect(service.drifted).toBe(true);
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "save",
      cause,
      page: "about",
    });
  });
});

describe("create", () => {
  it("makes a page of the config's kind, and reads the tree again", async () => {
    const { service, actions, events } = makeService();
    await service.init();
    const page = await service.create({
      parentId: "about",
      slug: "beliefs",
      title: "Beliefs",
    });

    expect(actions.create).toHaveBeenCalledWith(
      {
        parentId: "about",
        slug: "beliefs",
        title: "Beliefs",
        description: null,
        nav: true,
        kind: "stack",
        config: {},
        regions: {},
      },
      service,
    );
    expect(page).toMatchObject({ path: "/about/beliefs", status: "draft" });
    expect(paths(service)).toEqual([
      "/",
      "/about",
      "/about/staff",
      "/about/beliefs",
      "/visit",
    ]);
    expect(events.created).toHaveBeenCalledWith({ id: "test-pages", page });
  });

  it("makes a page of the kind its draft names", async () => {
    const { service, actions } = makeService();
    await service.init();
    await service.create({
      parentId: "root",
      slug: "give",
      title: "Give",
      kind: "sidebar",
      config: { side: "start" },
      nav: false,
    });
    expect(actions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "sidebar",
        config: { side: "start" },
        nav: false,
      }),
      service,
    );
  });

  it("needs a kind from the draft or the config", async () => {
    const { service, actions } = makeService({ config: {} });
    await service.init();
    await expect(
      service.create({ parentId: "root", slug: "give", title: "Give" }),
    ).rejects.toThrow('pages "test-pages": a new page needs a kind');
    expect(actions.create).not.toHaveBeenCalled();
  });

  it("fails as the action does", async () => {
    const cause = new Error("taken");
    const { service, events } = makeService({
      actions: { create: vi.fn().mockRejectedValue(cause) },
    });
    await service.init();
    await expect(
      service.create({ parentId: "root", slug: "about", title: "About" }),
    ).rejects.toBe(cause);
    expect(service.saving).toBe(false);
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "create",
      cause,
    });
  });
});

describe("update", () => {
  const body = {
    slug: "who-we-are",
    title: "Who we are",
    description: "Us",
    nav: false,
  };

  it("takes a new slug into the path of every page under it", async () => {
    const { service, events } = makeService();
    await service.init();
    const page = await service.update("about", body);

    expect(page).toMatchObject({ path: "/who-we-are", title: "Who we are" });
    expect(paths(service)).toEqual([
      "/",
      "/who-we-are",
      "/who-we-are/staff",
      "/visit",
    ]);
    expect(events.updated).toHaveBeenCalledWith({ id: "test-pages", page });
  });

  it("follows the open page, and leaves its draft and its revision", async () => {
    const { service, site } = await opened();
    service.fill("main", [TEXT]);
    // Written by someone else: what the answer carries is not taken.
    site.get("about").revision = 5;
    site.get("about").regions = { main: [] };

    await service.update("about", body);
    expect(service.page).toMatchObject({
      path: "/who-we-are",
      title: "Who we are",
      description: "Us",
      nav: false,
      revision: 1,
    });
    expect(service.page?.regions.main).toHaveLength(1);
    expect(service.draft?.regions.main).toEqual([TEXT]);
    expect(service.drifted).toBe(true);
  });
});

describe("publish", () => {
  it("writes the status in the tree without reading it again", async () => {
    const { service, actions, events } = await opened();
    await service.unpublish("about");
    expect(service.find("about")?.status).toBe("draft");
    expect(service.page?.status).toBe("draft");
    expect(events.unpublished).toHaveBeenCalledTimes(1);

    await service.publish("about");
    expect(service.find("about")?.status).toBe("published");
    expect(service.page?.status).toBe("published");
    expect(events.published).toHaveBeenCalledTimes(1);
    expect(actions.tree).not.toHaveBeenCalled();
  });

  it("fails as the action does", async () => {
    const cause = new Error("gone");
    const { service, events } = makeService({
      actions: { publish: vi.fn().mockRejectedValue(cause) },
    });
    await service.init();
    await expect(service.publish("about")).rejects.toBe(cause);
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "publish",
      cause,
      page: "about",
    });
  });
});

describe("move", () => {
  it("moves a page with all under it, and reads the tree again", async () => {
    const { service, actions, events } = await opened("staff");
    const page = await service.move("about", { parentId: "visit" });

    expect(actions.move).toHaveBeenCalledWith(
      "about",
      { parentId: "visit" },
      service,
    );
    expect(page.path).toBe("/visit/about");
    expect(paths(service)).toEqual([
      "/",
      "/visit",
      "/visit/about",
      "/visit/about/staff",
    ]);
    expect(events.moved).toHaveBeenCalledWith({ id: "test-pages", page });
    // The open page is under what moved: the tree says where it is now.
    expect(service.find("staff")?.path).toBe("/visit/about/staff");
  });

  it("orders a page among those beside it", async () => {
    const { service } = makeService();
    await service.init();
    await service.move("visit", { parentId: "root", index: 0 });
    expect(service.tree?.children.map((node) => node.id)).toEqual([
      "visit",
      "about",
    ]);
  });

  it("follows the open page to where it now stands", async () => {
    const { service } = await opened("staff");
    await service.move("staff", { parentId: "visit" });
    expect(service.page).toMatchObject({
      parentId: "visit",
      path: "/visit/staff",
    });
  });
});

describe("remove", () => {
  it("removes a page and reads the tree again", async () => {
    const { service, events } = await opened("about");
    await service.remove("staff");

    expect(paths(service)).toEqual(["/", "/about", "/visit"]);
    expect(service.page?.id).toBe("about");
    expect(events.removed).toHaveBeenCalledWith({
      id: "test-pages",
      page: expect.objectContaining({ id: "staff", path: "/about/staff" }),
    });
    expect(events.removed.mock.calls[0]?.[0].page).not.toHaveProperty(
      "children",
    );
  });

  it("closes the page where it is the one open, drifted or not", async () => {
    const { service } = await opened("staff");
    service.fill("main", [TEXT]);
    await service.remove("staff");
    expect(service.page).toBeNull();
    expect(service.draft).toBeNull();
  });

  it("fails as the action does, and keeps the page", async () => {
    const cause = new Error("held");
    const { service, events } = makeService({
      actions: { remove: vi.fn().mockRejectedValue(cause) },
    });
    await service.init();
    await expect(service.remove("about")).rejects.toBe(cause);
    expect(service.find("about")).toBeDefined();
    expect(events.failed).toHaveBeenCalledWith({
      id: "test-pages",
      stage: "remove",
      cause,
      page: "about",
    });
  });
});

describe("the container", () => {
  it("is replaced member by member, and says each change", async () => {
    const { service, state } = makeService();
    const changed: string[] = [];
    service.on("change", (change) => changed.push(change.field));
    await service.init();
    const tree = state.tree;
    await service.open("about");
    service.fill("main", [TEXT]);
    await service.save();

    expect(state.tree).not.toBe(tree);
    expect(new Set(changed)).toEqual(
      new Set([
        "loading",
        "tree",
        "initialized",
        "opening",
        "page",
        "draft",
        "conflict",
        "unread",
        "saving",
      ]),
    );
  });

  it("writes through the middleware it is given", async () => {
    const written = vi.fn((draft: State["draft"]) => draft);
    const { service } = makeService({
      options: { set: { state: { draft: written } } },
    });
    await service.init();
    await service.open("about");
    service.fill("main", [TEXT]);
    expect(written).toHaveBeenCalledTimes(2);
    expect(written).toHaveBeenLastCalledWith(service.draft);
  });

  it("survives JSON, a page open and edited", async () => {
    const { service, state } = await opened("visit");
    service.edit({ config: { side: "top" } as never });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});
