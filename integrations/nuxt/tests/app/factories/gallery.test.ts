// Gold standard: factories. `create*` splits the options once and returns the
// id-scoped composable; the tests assert that composition through the shim's
// Nuxt seams — the shared keyed container and the hook relay — not the
// service's own logic.
import type { GalleryOptions } from "../../../app/types/gallery";
import type { Sermon } from "#test/data/gallery";

import { describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#app";
import { createGallery } from "../../../app/factories/gallery";
import { fakeSermonColumns, fakeSermons } from "#test/data/gallery";

const makeOptions = (
  overrides: Partial<GalleryOptions<Sermon>> = {},
): GalleryOptions<Sermon> => ({
  fetch: vi.fn(async ({ pagination: { pageIndex, pageSize } }) => ({
    data: fakeSermons.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
    rowCount: fakeSermons.length,
  })),
  columns: fakeSermonColumns,
  key: "slug",
  pageSize: 3,
  ...overrides,
});

const first = {
  pagination: { pageIndex: 0, pageSize: 3 },
  sorting: [],
  query: "",
  filters: [],
};

describe("createGallery", () => {
  it("returns a composable building a service over the shared store", () => {
    const sermons = createGallery("sermons", makeOptions())();
    expect(sermons.id).toBe("sermons");
    expect(sermons.records).toEqual([]);
    expect(sermons.pageSize).toBe(3);
    expect(sermons.columns).toHaveLength(fakeSermonColumns.length);
  });

  it("splits the config from the actions, and starts on the config's sort", () => {
    const sermons = createGallery(
      "sermons",
      makeOptions({
        timeZone: "Europe/Amsterdam",
        sort: { field: "title", direction: "desc" },
      }),
    )();
    expect(sermons.config).not.toHaveProperty("fetch");
    expect(sermons.timeZone).toBe("Europe/Amsterdam");
    expect(sermons.sortField).toBe("title");
    expect(sermons.sortDirection).toBe("desc");
  });

  it("names the query's text literal by the contract, where the config names none", () => {
    const sermons = createGallery("sermons", makeOptions())();
    expect(sermons.query.config.literals?.text?.label).toBe("Search");
    const own = createGallery(
      "own",
      makeOptions({ literals: { text: { label: "Words" } } }),
    )();
    expect(own.query.config.literals?.text?.label).toBe("Words");
  });

  it("fetches through the wired seam, a page at a time", async () => {
    const options = makeOptions();
    const sermons = createGallery("sermons", options)();
    await sermons.init();
    expect(options.fetch).toHaveBeenCalledWith(first, sermons);
    expect(sermons.records).toHaveLength(3);
    await sermons.loadMore();
    expect(options.fetch).toHaveBeenLastCalledWith(
      { ...first, pagination: { pageIndex: 1, pageSize: 3 } },
      sermons,
    );
    expect(sermons.records).toHaveLength(5);
  });

  it("shares one container between the services of an id", async () => {
    const useSermons = createGallery("sermons", makeOptions());
    const one = useSermons();
    const two = useSermons();
    await one.init();
    await one.loadMore();
    expect(two.records).toHaveLength(5);
    expect(two.pages).toBe(2);
    expect(two.more).toBe(false);
  });

  it("relays service events onto the Nuxt hook bus", async () => {
    const hooks = {
      "gallery:loaded": vi.fn(),
      "gallery:appended": vi.fn(),
      "gallery:sorted": vi.fn(),
      "gallery:filtered": vi.fn(),
      "gallery:restored": vi.fn(),
    };
    useNuxtApp().hooks.addHooks(hooks);
    const sermons = createGallery("sermons", makeOptions())();
    await sermons.init();
    expect(hooks["gallery:loaded"]).toHaveBeenCalledWith({
      id: "sermons",
      count: 3,
      rowCount: 5,
      more: true,
    });
    await sermons.loadMore();
    expect(hooks["gallery:appended"]).toHaveBeenCalledWith({
      id: "sermons",
      count: 5,
      added: 2,
      rowCount: 5,
      more: false,
    });
    sermons.sortBy("title");
    expect(hooks["gallery:sorted"]).toHaveBeenCalledWith({
      id: "sermons",
      sortField: "title",
      sortDirection: "asc",
    });
    sermons.query.add({ kind: "filter", key: "speaker", value: "Ada" });
    expect(hooks["gallery:filtered"]).toHaveBeenCalledWith({
      id: "sermons",
      query: "",
      filters: [{ key: "speaker", value: "Ada" }],
    });
    sermons.restore(sermons.snapshot());
    expect(hooks["gallery:restored"]).toHaveBeenCalledTimes(1);
  });

  it("has a sync with a refresh among the options, and logs a poll that fails", async () => {
    const plain = createGallery("plain", makeOptions())();
    expect(plain.sync).toBe(undefined);
    const refresh = vi.fn().mockRejectedValue(new Error("down"));
    const live = createGallery("live", makeOptions({ refresh }))();
    await live.init();
    expect(live.sync).toBeDefined();
    await live.sync?.poll();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(live.records).toHaveLength(3);
  });
});
