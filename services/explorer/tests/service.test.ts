// Constructor-injected seams — a plain state container, a vi.fn() Actions
// fake over a small tree, and vi.fn() listeners. Every test drives a state
// transition and asserts both the new state and the side-channel contracts
// (fetch params, events).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExplorerService } from "../src/service";
import { createExplorerState } from "../src/state";
import { explorerId } from "../src/util";
import type {
  Actions,
  Change,
  Config,
  ExplorerFetchParams,
  ExplorerFetchResult,
  ExplorerNode,
  Options,
  State,
} from "../src/types";
import {
  fakeBulkActions,
  fakeConfig,
  fakeFileActions,
  fakeFolderActions,
  fakeTree,
} from "./data";
import type { FakeFile } from "./data";

type Result = ExplorerFetchResult<FakeFile>;

/** A promise settled from outside, so a test orders what comes back. */
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const answer = (
  tree: Record<string, Result>,
  { path }: ExplorerFetchParams,
): Result => {
  const result = tree[explorerId(path)];
  if (!result) throw new Error(`no branch at ${path.join("/")}`);
  return result;
};

const makeActions = (
  tree: Record<string, Result> = fakeTree,
): Actions<FakeFile> => ({
  fetch: vi.fn(async (params: ExplorerFetchParams) => answer(tree, params)),
});

const makeService = (
  overrides: {
    state?: State<FakeFile>;
    actions?: Actions<FakeFile>;
    config?: Partial<Config<FakeFile>>;
    options?: Options<FakeFile>;
  } = {},
) => {
  const config = { ...fakeConfig, ...overrides.config };
  const state = overrides.state ?? createExplorerState<FakeFile>(config);
  const actions = overrides.actions ?? makeActions();
  const service = new ExplorerService<FakeFile>(
    "test-explorer",
    config,
    state,
    actions,
    overrides.options,
  );
  const updated = vi.fn();
  const toggled = vi.fn();
  const filtered = vi.fn();
  const restored = vi.fn();
  service.on("updated", updated);
  service.on("toggled", toggled);
  service.on("filtered", filtered);
  service.on("restored", restored);
  return { service, state, actions, updated, toggled, filtered, restored };
};

/** The paths the fetch was asked for, in order. */
const asked = (actions: Actions<FakeFile>): string[] =>
  vi.mocked(actions.fetch).mock.calls.map(([params]) => params.path.join("/"));

/** The tree as indented labels: what a view shows. */
const outline = (nodes: ExplorerNode<FakeFile>[], depth = 0): string[] =>
  nodes.flatMap((node) => [
    `${"  ".repeat(depth)}${node.label}`,
    ...outline(node.children ?? [], depth + 1),
  ]);

describe("createExplorerState", () => {
  it("starts the query from the config's initial clauses, and from none without", () => {
    const clauses = [{ kind: "literal" as const, key: "text", value: "logo" }];
    expect(createExplorerState({ initialClauses: clauses }).clauses).toBe(
      clauses,
    );
    expect(createExplorerState().clauses).toEqual([]);
  });
});

describe("ExplorerService", () => {
  describe("init", () => {
    it("fetches the root once", async () => {
      const { service, actions, updated } = makeService();
      expect(await service.init()).toBe(true);
      expect(await service.init()).toBe(true);
      expect(asked(actions)).toEqual([""]);
      expect(service.initialized).toBe(true);
      expect(service.loading).toBe(false);
      expect(outline(service.nodes)).toEqual([
        "Drafts",
        "Media",
        "readme.md",
        "notes.md",
      ]);
      expect(updated).toHaveBeenCalledExactlyOnceWith({
        id: "test-explorer",
        path: [],
        folders: 2,
        files: 2,
      });
    });

    it("hands the fetch the branch, the sort, and the search", async () => {
      const { service, actions } = makeService();
      await service.init();
      expect(actions.fetch).toHaveBeenCalledWith(
        {
          path: [],
          sortField: null,
          sortDirection: "asc",
          query: "",
          filters: [],
        },
        service,
      );
    });

    it("fetches every branch a seeded container has in view", async () => {
      const state = createExplorerState<FakeFile>();
      state.expanded = ["media", "media/raw", "drafts/gone/deeper"];
      const { service, actions } = makeService({ state });
      await service.init();
      // `drafts/gone/deeper` is open under closed folders: out of view.
      expect(asked(actions).sort()).toEqual(["", "media", "media/raw"]);
    });

    it("holds loading while the tree is out", async () => {
      const out = deferred<Result>();
      const { service } = makeService({
        actions: { fetch: () => out.promise },
      });
      const done = service.init();
      expect(service.loading).toBe(true);
      expect(service.pending).toEqual([""]);
      expect(service.isEmpty).toBe(false);
      out.resolve({ folders: [], files: [] });
      await done;
      expect(service.loading).toBe(false);
      expect(service.pending).toEqual([]);
      expect(service.isEmpty).toBe(true);
    });
  });

  describe("nodes", () => {
    it("keys folders by id and files apart from them", async () => {
      const { service } = makeService();
      await service.init();
      await service.expand("media");
      const media = service.nodes[1];
      expect(media).toMatchObject({
        key: "media",
        kind: "folder",
        path: ["media"],
      });
      expect(media?.children?.map((node) => node.key)).toEqual([
        "media/drafts",
        "media/raw",
        "media#4",
      ]);
      expect(media?.children?.[2]).toMatchObject({
        kind: "file",
        label: "logo.svg",
        path: ["media"],
      });
    });

    it("labels a file by the config's fileLabel", async () => {
      const { service } = makeService({ config: { fileLabel: "id" } });
      await service.init();
      expect(service.nodes.at(-1)?.label).toBe("2");
    });

    it("carries a file's link, where the config names a route for it", async () => {
      const { service } = makeService({
        config: {
          link: (file) => (file.id === 1 ? `/files/${file.id}` : undefined),
        },
      });
      await service.init();
      const [readme, notes] = service.nodes.slice(-2);
      expect(readme).toMatchObject({ kind: "file", link: { to: "/files/1" } });
      expect(notes).not.toHaveProperty("link");
    });

    it("carries a folder's link", async () => {
      const tree = {
        "": {
          folders: [{ key: "a", label: "A", link: { to: "/a" } }],
          files: [],
        },
      };
      const { service } = makeService({ actions: makeActions(tree) });
      await service.init();
      expect(service.nodes[0]).toMatchObject({ link: { to: "/a" } });
    });
  });

  describe("expand / collapse", () => {
    it("opens a folder and fetches its branch", async () => {
      const { service, actions, toggled, updated } = makeService();
      await service.init();
      await service.expand("media");
      expect(service.expanded).toEqual(["media"]);
      expect(service.isExpanded("media")).toBe(true);
      expect(asked(actions)).toEqual(["", "media"]);
      expect(outline(service.nodes)).toEqual([
        "Drafts",
        "Media",
        "  Drafts",
        "  Raw",
        "  logo.svg",
        "readme.md",
        "notes.md",
      ]);
      expect(toggled).toHaveBeenCalledExactlyOnceWith({
        id: "test-explorer",
        path: ["media"],
        expanded: true,
      });
      expect(updated).toHaveBeenLastCalledWith({
        id: "test-explorer",
        path: ["media"],
        folders: 2,
        files: 1,
      });
    });

    it("does nothing for a folder that is open, or the root", async () => {
      const { service, actions } = makeService();
      await service.init();
      await service.expand("media");
      await service.expand("media");
      await service.expand("");
      expect(asked(actions)).toEqual(["", "media"]);
    });

    it("lands two branches opened together, whichever comes back first", async () => {
      const outs: Record<string, ReturnType<typeof deferred<Result>>> = {
        drafts: deferred(),
        media: deferred(),
      };
      const fetch = vi.fn(
        async (params: ExplorerFetchParams): Promise<Result> =>
          outs[explorerId(params.path)]?.promise ?? answer(fakeTree, params),
      );
      const { service } = makeService({ actions: { fetch } });
      await service.init();
      const first = service.expand("drafts");
      const second = service.expand("media");
      expect(service.pending).toEqual(["drafts", "media"]);
      expect(service.isPending("drafts")).toBe(true);
      expect(service.loading).toBe(false);
      outs.media?.resolve(fakeTree.media as Result);
      await second;
      expect(service.pending).toEqual(["drafts"]);
      outs.drafts?.resolve(fakeTree.drafts as Result);
      await first;
      expect(outline(service.nodes)).toEqual([
        "Drafts",
        "  draft.md",
        "Media",
        "  Drafts",
        "  Raw",
        "  logo.svg",
        "readme.md",
        "notes.md",
      ]);
    });

    it("tells one folder key under two parents apart", async () => {
      const { service } = makeService();
      await service.init();
      await service.expand("media");
      await service.expand("media/drafts");
      expect(service.isExpanded("drafts")).toBe(false);
      expect(service.branch("media/drafts")?.files[0]?.name).toBe("sketch.png");
      expect(service.branch("drafts")).toBeUndefined();
    });

    it("closes a folder, and keeps what is under it", async () => {
      const { service, actions, toggled } = makeService();
      await service.init();
      await service.expand("media");
      await service.expand("media/raw");
      service.collapse("media");
      service.collapse("media");
      expect(service.expanded).toEqual(["media/raw"]);
      expect(toggled).toHaveBeenLastCalledWith({
        id: "test-explorer",
        path: ["media"],
        expanded: false,
      });
      expect(toggled).toHaveBeenCalledTimes(3);
      expect(outline(service.nodes)).toEqual([
        "Drafts",
        "Media",
        "readme.md",
        "notes.md",
      ]);
      // Opening it again brings both branches back into view, and asks
      // for both again.
      vi.mocked(actions.fetch).mockClear();
      await service.expand("media");
      expect(asked(actions).sort()).toEqual(["media", "media/raw"]);
      expect(outline(service.nodes)).toContain("    shot.raw");
    });

    it("toggles", async () => {
      const { service } = makeService();
      await service.init();
      service.toggle("media");
      expect(service.expanded).toEqual(["media"]);
      service.toggle("media");
      expect(service.expanded).toEqual([]);
    });

    it("closes every folder", async () => {
      const { service, toggled } = makeService();
      await service.init();
      await service.expand("media");
      await service.expand("drafts");
      toggled.mockClear();
      service.collapseAll();
      service.collapseAll();
      expect(service.expanded).toEqual([]);
      expect(toggled).toHaveBeenCalledTimes(2);
    });

    it("reveals a trail, opening each folder of it", async () => {
      const { service, actions } = makeService();
      await service.init();
      await service.reveal(["media", "raw"]);
      expect(service.expanded).toEqual(["media", "media/raw"]);
      expect(asked(actions).sort()).toEqual(["", "media", "media/raw"]);
      expect(outline(service.nodes)).toContain("    shot.raw");
    });

    it("rejects where the fetch does, and asks again when opened again", async () => {
      const fetch = vi
        .fn(async (params: ExplorerFetchParams) => answer(fakeTree, params))
        .mockResolvedValueOnce(fakeTree[""] as Result)
        .mockRejectedValueOnce(new Error("down"));
      const { service } = makeService({ actions: { fetch } });
      await service.init();
      await expect(service.expand("media")).rejects.toThrow("down");
      expect(service.isExpanded("media")).toBe(true);
      expect(service.isPending("media")).toBe(false);
      expect(service.branch("media")).toBeUndefined();
      service.collapse("media");
      await service.expand("media");
      expect(service.branch("media")?.files).toHaveLength(1);
    });
  });

  describe("fetch", () => {
    it("asks every branch in view again, and forgets the rest", async () => {
      const { service, actions } = makeService();
      await service.init();
      await service.expand("media");
      await service.expand("drafts");
      service.collapse("drafts");
      vi.mocked(actions.fetch).mockClear();
      await service.fetch();
      expect(asked(actions).sort()).toEqual(["", "media"]);
      expect(service.branch("drafts")).toBeUndefined();
      expect(service.branch("media")).toBeDefined();
    });

    it("closes and forgets a folder a listing no longer names", async () => {
      const tree = { ...fakeTree };
      const { service } = makeService({ actions: makeActions(tree) });
      await service.init();
      await service.reveal(["media", "raw"]);
      tree[""] = { folders: [{ key: "drafts", label: "Drafts" }], files: [] };
      delete tree.media;
      delete tree["media/raw"];
      // The branches under the lost folder fail; the root still lands.
      await expect(service.fetch()).rejects.toThrow("no branch");
      expect(service.expanded).toEqual([]);
      expect(Object.keys(service.branches)).toEqual([""]);
      expect(outline(service.nodes)).toEqual(["Drafts"]);
      expect(service.loading).toBe(false);
    });

    it("drops a listing that comes back for a folder no longer named", async () => {
      const late = deferred<Result>();
      const tree = { ...fakeTree };
      const fetch = vi.fn(async (params: ExplorerFetchParams) =>
        explorerId(params.path) === "media/raw" && tree[""] !== fakeTree[""]
          ? late.promise
          : answer(tree, params),
      );
      const { service } = makeService({ actions: { fetch } });
      await service.init();
      await service.reveal(["media", "raw"]);
      tree[""] = { folders: [], files: [] };
      tree.media = { folders: [], files: [] };
      const done = service.fetch();
      late.resolve(fakeTree["media/raw"] as Result);
      await done;
      expect(Object.keys(service.branches)).toEqual([""]);
    });

    it("leaves loading to the later of two fetches", async () => {
      const first = deferred<Result>();
      const second = deferred<Result>();
      const fetch = vi
        .fn()
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);
      const { service } = makeService({ actions: { fetch } });
      const one = service.init();
      const two = service.fetch();
      first.resolve({
        folders: [],
        files: [fakeTree[""]?.files[0] as FakeFile],
      });
      await one;
      expect(service.loading).toBe(true);
      expect(service.branch("")).toBeUndefined();
      second.resolve({ folders: [], files: [] });
      await two;
      expect(service.loading).toBe(false);
      expect(service.branch("")?.files).toEqual([]);
    });
  });

  describe("sort", () => {
    it("sorts ascending, then flips, and asks every branch in view", async () => {
      const { service, actions } = makeService();
      await service.init();
      await service.expand("media");
      vi.mocked(actions.fetch).mockClear();
      service.sortBy("name");
      expect(service.sortField).toBe("name");
      expect(service.sortDirection).toBe("asc");
      service.sortBy("name");
      expect(service.sortDirection).toBe("desc");
      const calls = vi.mocked(actions.fetch).mock.calls.map(([p]) => p);
      expect(calls).toHaveLength(4);
      expect(calls.at(-1)).toMatchObject({
        sortField: "name",
        sortDirection: "desc",
      });
      expect(service.isSorted(service.columns[0]!)).toBe(true);
      expect(service.sortableColumns.map((c) => c.key)).toEqual([
        "name",
        "size",
      ]);
    });
  });

  describe("search", () => {
    it("asks every branch in view with the search, and keeps the folders open", async () => {
      const { service, actions, filtered } = makeService();
      await service.init();
      await service.expand("media");
      vi.mocked(actions.fetch).mockClear();
      service.query.add({ kind: "literal", key: "text", value: "logo" });
      await vi.waitFor(() => expect(service.loading).toBe(false));
      const calls = vi.mocked(actions.fetch).mock.calls.map(([p]) => p);
      expect(calls.map((p) => p.path.join("/")).sort()).toEqual(["", "media"]);
      expect(calls.every((p) => p.query === "logo")).toBe(true);
      expect(service.isFiltered).toBe(true);
      expect(service.expanded).toEqual(["media"]);
      expect(filtered).toHaveBeenCalledExactlyOnceWith({
        id: "test-explorer",
        query: "logo",
        filters: [],
      });
    });

    it("has one field per filterable column", () => {
      const { service } = makeService({
        config: {
          columns: [
            { key: "name", label: "Name" },
            { key: "size", label: "Size", filterable: false },
            { key: "modified", label: "Icon", type: "image" },
          ],
        },
      });
      expect(service.filterableColumns.map((c) => c.key)).toEqual(["name"]);
      expect(Object.keys(service.query.fields)).toEqual(["name"]);
    });
  });

  describe("selection", () => {
    const selectable = { config: { bulkActions: fakeBulkActions } };

    it("selects files by key and folders by id", async () => {
      const { service } = makeService(selectable);
      await service.init();
      expect(service.isSelectable).toBe(true);
      service.toggleRow("1");
      service.toggleFolder("media");
      expect(service.isRowSelected(fakeTree[""]!.files[0]!)).toBe(true);
      expect(service.isFolderSelected("media")).toBe(true);
      expect(service.selectionCount).toBe(2);
      expect(service.selectAllState).toBe("indeterminate");
      service.toggleRow("1");
      service.toggleFolder("media");
      expect(service.hasSelection).toBe(false);
      expect(service.selectAllState).toBe(false);
    });

    it("selects all that is in view, and none where all are", async () => {
      const { service } = makeService(selectable);
      await service.init();
      await service.expand("media");
      await service.expand("drafts");
      service.collapse("drafts");
      service.toggleAll();
      expect([...service.selected].sort()).toEqual(["1", "2", "4"]);
      expect([...service.selectedFolders].sort()).toEqual([
        "drafts",
        "media",
        "media/drafts",
        "media/raw",
      ]);
      expect(service.isAllSelected).toBe(true);
      service.toggleAll();
      expect(service.hasSelection).toBe(false);
    });

    it("is not all selected over an empty tree", async () => {
      const { service } = makeService({
        actions: makeActions({ "": { folders: [], files: [] } }),
      });
      await service.init();
      expect(service.isAllSelected).toBe(false);
    });

    it("keeps the selection through a collapse", async () => {
      const { service } = makeService(selectable);
      await service.init();
      await service.expand("media");
      service.toggleRow("4");
      service.toggleFolder("media/raw");
      service.collapse("media");
      expect(service.selectionCount).toBe(2);
    });

    it("narrows the selection to what the listings still show", async () => {
      const tree = { ...fakeTree };
      const { service } = makeService({
        ...selectable,
        actions: makeActions(tree),
      });
      await service.init();
      await service.expand("media");
      service.toggleRow("1");
      service.toggleRow("4");
      service.toggleFolder("media/raw");
      service.toggleFolder("drafts");
      tree[""] = { ...fakeTree[""]!, files: [] };
      tree.media = { folders: [], files: fakeTree.media!.files };
      await service.fetch();
      expect([...service.selected]).toEqual(["4"]);
      expect([...service.selectedFolders]).toEqual(["drafts"]);
    });

    it("leaves a selection that loses nothing as it stands", async () => {
      const { service } = makeService(selectable);
      await service.init();
      service.toggleRow("1");
      const selected = service.selected;
      await service.fetch();
      expect(service.selected).toBe(selected);
    });
  });

  describe("actions", () => {
    it("joins descriptors to handlers, and hands each where it stands", async () => {
      const download = vi.fn();
      const rename = vi.fn();
      const deleteSelected = vi.fn();
      const { service } = makeService({
        config: {
          actions: fakeFileActions,
          folderActions: fakeFolderActions,
          bulkActions: fakeBulkActions,
        },
        actions: {
          ...makeActions(),
          actions: { download },
          folderActions: { rename },
          bulkActions: { deleteSelected },
        },
      });
      await service.init();
      const row = fakeTree.media!.files[0]!;
      const folder = fakeTree.media!.folders[1]!;
      expect(service.hasActions).toBe(true);
      expect(service.hasFolderActions).toBe(true);
      service.actions[0]?.action(row, ["media"]);
      expect(download).toHaveBeenCalledExactlyOnceWith(row, ["media"]);
      service.folderActions[0]?.action(folder, ["media", "raw"]);
      expect(rename).toHaveBeenCalledExactlyOnceWith(folder, ["media", "raw"]);
      service.toggleRow("1");
      service.toggleFolder("media");
      service.runBulkAction("deleteSelected");
      service.bulkActions[0]?.action(new Set(["9"]), new Set());
      expect(deleteSelected).toHaveBeenNthCalledWith(
        1,
        new Set(["1"]),
        new Set(["media"]),
      );
      expect(deleteSelected).toHaveBeenNthCalledWith(
        2,
        new Set(["9"]),
        new Set(),
      );
    });

    it("ignores a key with no handler", () => {
      const { service } = makeService();
      expect(() => {
        service.runAction("nope", fakeTree[""]!.files[0]!, []);
        service.runFolderAction("nope", fakeTree[""]!.folders[0]!, ["drafts"]);
        service.runBulkAction("nope");
      }).not.toThrow();
    });
  });

  describe("snapshot / restore", () => {
    it("reads the arrangement, open folders among it", async () => {
      const { service } = makeService();
      await service.init();
      await service.expand("media");
      service.sortBy("size");
      expect(service.snapshot()).toEqual({
        sortField: "size",
        sortDirection: "asc",
        clauses: [],
        interval: 0,
        expanded: ["media"],
      });
    });

    it("puts an arrangement in place in one fetch of the tree", async () => {
      const { service, actions, restored, filtered } = makeService();
      await service.init();
      vi.mocked(actions.fetch).mockClear();
      service.restore({
        sortField: "name",
        sortDirection: "desc",
        clauses: [{ kind: "literal", key: "text", value: "raw" }],
        interval: 0,
        expanded: ["media", "media/raw"],
      });
      await vi.waitFor(() => expect(service.loading).toBe(false));
      const calls = vi.mocked(actions.fetch).mock.calls.map(([p]) => p);
      expect(calls.map((p) => p.path.join("/")).sort()).toEqual([
        "",
        "media",
        "media/raw",
      ]);
      expect(
        calls.every((p) => p.query === "raw" && p.sortField === "name"),
      ).toBe(true);
      expect(service.expanded).toEqual(["media", "media/raw"]);
      expect(filtered).toHaveBeenCalledTimes(1);
      expect(restored).toHaveBeenCalledExactlyOnceWith({
        id: "test-explorer",
        snapshot: service.snapshot(),
      });
    });

    it("fetches nothing before init", () => {
      const { service, actions } = makeService();
      service.restore({
        sortField: null,
        sortDirection: "asc",
        clauses: [],
        interval: 0,
        expanded: ["media"],
      });
      expect(actions.fetch).not.toHaveBeenCalled();
      expect(service.expanded).toEqual(["media"]);
    });
  });

  describe("sync", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("has none without a refresh", () => {
      expect(makeService().service.sync).toBeUndefined();
    });

    it("marks each branch as it lands, by its own since or the request's time", async () => {
      const tree = {
        ...fakeTree,
        media: { ...fakeTree.media!, since: "server-mark" },
      };
      const { service } = makeService({
        actions: { ...makeActions(tree), refresh: vi.fn() },
      });
      await service.init();
      expect(service.branch("")?.since).toBe("2026-01-01T00:00:00.000Z");
      await service.expand("media");
      expect(service.branch("media")?.since).toBe("server-mark");
      expect(service.sync?.since).toBe("server-mark");
    });

    it("polls each branch in view with its own mark", async () => {
      const refresh = vi.fn().mockResolvedValue(false);
      const { service } = makeService({
        actions: { ...makeActions(), refresh },
      });
      await service.init();
      vi.setSystemTime(new Date("2026-01-01T00:01:00Z"));
      await service.expand("media");
      await service.expand("drafts");
      service.collapse("drafts");
      await service.sync?.poll();
      expect(refresh).toHaveBeenCalledTimes(2);
      expect(refresh).toHaveBeenCalledWith(
        expect.objectContaining({
          path: [],
          since: "2026-01-01T00:00:00.000Z",
        }),
        service,
      );
      expect(refresh).toHaveBeenCalledWith(
        expect.objectContaining({
          path: ["media"],
          since: "2026-01-01T00:01:00.000Z",
        }),
        service,
      );
    });

    it("lands what a refresh answers, quietly, one branch apart from another", async () => {
      const fresh: Result = { folders: [], files: [] };
      const refresh = vi.fn(async ({ path }: ExplorerFetchParams) =>
        path.length ? fresh : false,
      );
      const { service, updated } = makeService({
        actions: { ...makeActions(), refresh },
      });
      await service.init();
      await service.expand("media");
      const root = service.branch("");
      updated.mockClear();
      const changes: Change<FakeFile>[] = [];
      service.on("change", (change) => changes.push(change));
      await service.sync?.poll();
      expect(service.branch("")).toBe(root);
      expect(service.branch("media")?.files).toEqual([]);
      expect(changes.some((c) => c.field === "pending")).toBe(false);
      expect(changes.some((c) => c.field === "loading")).toBe(false);
      expect(updated).toHaveBeenCalledExactlyOnceWith({
        id: "test-explorer",
        path: ["media"],
        folders: 0,
        files: 0,
      });
    });

    it("polls on the interval while it is watched", async () => {
      const refresh = vi.fn().mockResolvedValue(false);
      const { service } = makeService({
        config: { sync: { intervals: [1000], interval: 1000 } },
        actions: { ...makeActions(), refresh },
      });
      await service.init();
      const stop = service.sync?.watch();
      await vi.advanceTimersByTimeAsync(1000);
      expect(refresh).toHaveBeenCalledTimes(1);
      stop?.();
      await vi.advanceTimersByTimeAsync(5000);
      expect(refresh).toHaveBeenCalledTimes(1);
    });
  });

  describe("state", () => {
    it("emits change for each write, through the middleware", async () => {
      const { service } = makeService({
        options: {
          set: { state: { expanded: (ids) => ids.filter((id) => id !== "x") } },
        },
      });
      const changes: Change<FakeFile>[] = [];
      service.on("change", (change) => changes.push(change));
      await service.init();
      void service.expand("x").catch(() => {});
      expect(service.expanded).toEqual([]);
      expect(changes.map((c) => c.field)).toContain("branches");
      expect(changes.map((c) => c.field)).toContain("initialized");
    });

    it("reads its defaults, and the config's over them", () => {
      const bare = makeService().service;
      expect(bare.fileLabel).toBe("name");
      expect(bare.searchable).toBe(true);
      expect(bare.refreshable).toBe(true);
      expect(bare.locale).toBe("en-US");
      expect(bare.currency).toBe("USD");
      expect(bare.timeZone).toBe("UTC");
      const { service } = makeService({
        config: {
          searchable: false,
          refreshable: false,
          locale: "de-DE",
          currency: "EUR",
          timeZone: "Europe/Berlin",
        },
      });
      expect(service.searchable).toBe(false);
      expect(service.refreshable).toBe(false);
      expect(service.locale).toBe("de-DE");
      expect(service.currency).toBe("EUR");
      expect(service.timeZone).toBe("Europe/Berlin");
    });
  });
});
