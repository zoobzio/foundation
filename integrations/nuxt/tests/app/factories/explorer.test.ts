// Gold standard: factories. `create*` splits the options once and returns the
// id-scoped composable; the tests assert that composition through the shim's
// Nuxt seams — the shared keyed container, the joined actions, the fetch
// wiring, and the hook relay — not the service's own logic.
import type { ExplorerOptions } from "../../../app/types/explorer";
import type { FakeEntry } from "#test/data/explorer";
import type { ExplorerFetchParams } from "@zoobzio/explorer";

import { describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#app";
import { explorerId } from "@zoobzio/explorer";
import { createExplorer } from "../../../app/factories/explorer";
import { fakeEntryColumns, fakeTree } from "#test/data/explorer";

const makeOptions = (
  overrides: Partial<ExplorerOptions<FakeEntry>> = {},
): ExplorerOptions<FakeEntry> => ({
  columns: fakeEntryColumns,
  fileKey: "id",
  fetch: vi.fn(async ({ path }: ExplorerFetchParams) => {
    const branch = fakeTree[explorerId(path)];
    if (!branch) throw new Error("no branch");
    return branch;
  }),
  ...overrides,
});

describe("createExplorer", () => {
  it("returns a composable building a service over fresh store state", () => {
    const useAssets = createExplorer("tree-fresh", makeOptions());
    const assets = useAssets();
    expect(assets.id).toBe("tree-fresh");
    expect(assets.initialized).toBe(false);
    expect(assets.nodes).toEqual([]);
    expect(assets.expanded).toEqual([]);
  });

  it("seeds the service from the initial state, and init fetches what it has in view", async () => {
    const options = makeOptions({
      initial: { expanded: ["media"], sortField: "size" },
    });
    const assets = createExplorer("tree-seeded", options)();
    expect(assets.expanded).toEqual(["media"]);
    await assets.init();
    const asked = vi.mocked(options.fetch).mock.calls.map(([params]) => params);
    expect(asked.map((params) => params.path)).toEqual([[], ["media"]]);
    expect(asked[0]).toEqual({
      path: [],
      sortField: "size",
      sortDirection: "asc",
      query: "",
      filters: [],
    });
    expect(assets.branch("media")?.files).toHaveLength(2);
  });

  it("joins each action descriptor to its handler under the config key", () => {
    const download = vi.fn();
    const rename = vi.fn();
    const purge = vi.fn();
    const assets = createExplorer(
      "tree-actions",
      makeOptions({
        actions: { download: { label: "Download", action: download } },
        folderActions: { rename: { label: "Rename", action: rename } },
        bulkActions: { purge: { label: "Purge", action: purge } },
      }),
    )();
    expect(assets.config.actions).toEqual({ download: { label: "Download" } });
    expect(assets.config.folderActions).toEqual({
      rename: { label: "Rename" },
    });
    expect(assets.config.bulkActions).toEqual({ purge: { label: "Purge" } });
    const row = fakeTree.media?.files[0] as FakeEntry;
    assets.runAction("download", row, ["media"]);
    expect(download).toHaveBeenCalledWith(row, ["media"]);
    const folder = { key: "media", label: "Media" };
    assets.runFolderAction("rename", folder, ["media"]);
    expect(rename).toHaveBeenCalledWith(folder, ["media"]);
    assets.toggleRow("2");
    assets.toggleFolder("media");
    assets.runBulkAction("purge");
    expect(purge).toHaveBeenCalledWith(new Set(["2"]), new Set(["media"]));
  });

  it("relays service events onto the Nuxt hook bus", async () => {
    const updated = vi.fn();
    const toggled = vi.fn();
    const filtered = vi.fn();
    const restored = vi.fn();
    useNuxtApp().hooks.addHooks({
      "explorer:updated": updated,
      "explorer:toggled": toggled,
      "explorer:filtered": filtered,
      "explorer:restored": restored,
    });
    const assets = createExplorer("tree-hooks", makeOptions())();
    await assets.init();
    expect(updated).toHaveBeenCalledWith({
      id: "tree-hooks",
      path: [],
      folders: 2,
      files: 1,
    });
    await assets.expand("media");
    expect(toggled).toHaveBeenCalledWith({
      id: "tree-hooks",
      path: ["media"],
      expanded: true,
    });
    assets.query.add({ kind: "literal", key: "text", value: "logo" });
    expect(filtered).toHaveBeenCalledWith({
      id: "tree-hooks",
      query: "logo",
      filters: [],
    });
    assets.restore({ ...assets.snapshot(), expanded: [] });
    expect(restored).toHaveBeenCalledWith({
      id: "tree-hooks",
      snapshot: assets.snapshot(),
    });
  });

  it("gives the explorer a sync where the options name a refresh, and logs a poll that fails", async () => {
    expect(createExplorer("tree-bare", makeOptions())().sync).toBeUndefined();
    const error = new Error("down");
    const refresh = vi.fn(async () => {
      throw error;
    });
    const assets = createExplorer(
      "tree-synced",
      makeOptions({ refresh, sync: { interval: 30_000 } }),
    )();
    expect(assets.sync?.interval).toBe(30_000);
    await assets.init();
    await assets.sync?.poll();
    expect(refresh).toHaveBeenCalledOnce();
    expect(useNuxtApp().$logger("tree-synced").warn).toHaveBeenCalledWith(
      "Explorer sync failed",
      { error },
    );
  });

  it("labels the search's text literal from the contract", () => {
    const assets = createExplorer("tree-text", makeOptions())();
    expect(assets.query.items[0]?.label).toBe("Search");
  });

  it("every call of one composable shares the id's state", async () => {
    const useAssets = createExplorer("tree-shared", makeOptions());
    const a = useAssets();
    const b = useAssets();
    expect(a).not.toBe(b);
    await a.init();
    await a.expand("media");
    expect(b.expanded).toEqual(["media"]);
    expect(b.nodes.map((node) => node.label)).toEqual([
      "Archive",
      "Media",
      "readme.md",
    ]);
  });

  it("different ids stay independent", async () => {
    const a = createExplorer("tree-a", makeOptions())();
    const b = createExplorer("tree-b", makeOptions())();
    await a.init();
    expect(b.initialized).toBe(false);
    expect(b.nodes).toEqual([]);
  });

  it("resolves the columns' and the actions' labels through the app's service", () => {
    const assets = createExplorer(
      "tree-labels",
      makeOptions({
        columns: [{ key: "name", label: "explorer.refresh" }],
        actions: { open: { label: "explorer.actions", action: vi.fn() } },
        folderActions: { rename: { label: "table.clear", action: vi.fn() } },
        bulkActions: { purge: { label: "explorer.clear", action: vi.fn() } },
      }),
    )();
    expect(assets.config.columns.map((column) => column.label)).toEqual([
      "Refresh",
    ]);
    expect(assets.config.actions?.open?.label).toBe("Actions");
    expect(assets.config.folderActions?.rename?.label).toBe("Clear");
    expect(assets.config.bulkActions?.purge?.label).toBe("Clear");
  });
});
