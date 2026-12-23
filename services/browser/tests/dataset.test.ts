// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a browser would.
import { describe, expect, it, vi } from "vitest";
import {
  buildDirectoryDataset,
  defineDirectoryDataset,
} from "@zoobzio/dataset";
import type { DirectoryBundle, DirectoryDefinition } from "@zoobzio/dataset";
import { DatasetService, createDatasetState, headOf } from "@zoobzio/dataset";
import { openBrowserDataset, openBrowserHead } from "../src/dataset";
import { BrowserService } from "../src/service";
import { createBrowserState } from "../src/state";
import type { BrowserFetchParams } from "../src/types";

const NOW = new Date("2026-03-05T12:00:00Z");

type Asset = {
  id: string;
  name: string;
  size: number;
  modified: string;
  kind: string;
  folder: string[] | string | null;
  thumb: string;
};

const asset = (
  id: string,
  name: string,
  size: number,
  folder: Asset["folder"],
  rest: Partial<Asset> = {},
): Asset => ({
  id,
  name,
  size,
  modified: "2026-03-01T09:00:00Z",
  kind: "Document",
  folder,
  thumb: `/thumbs/${id}.png`,
  ...rest,
});

/** Assets as a backend hands them over. */
const loaded = (): Asset[] => [
  asset("a", "readme", 2, []),
  asset("b", "notes", 9, null),
  asset("c", "draft", 4, ["drafts"]),
  asset("d", "logo", 7, "media", { kind: "Image" }),
  asset("e", "sketch", 3, ["media", "drafts"], { kind: "Image" }),
  asset("f", "shot", 8, "media/raw", {
    kind: "Image",
    modified: "2026-03-04T09:00:00Z",
  }),
  asset("g", "sketch two", 1, ["media", "raw"], { kind: "Image" }),
];

const definition: DirectoryDefinition<Asset> = {
  load: loaded,
  path: (file) => file.folder,
  key: "id",
  columns: [
    { key: "name", label: "Name", sortable: true },
    {
      key: "size",
      label: "Size",
      type: "filesize",
      sortable: true,
      operators: ["over", "under"],
      defaultOperator: "over",
    },
    { key: "modified", label: "Modified", type: "date", sortKey: "changed" },
    { key: "kind", label: "Kind", type: "enum" },
    { key: "thumb", label: "Thumb", type: "image" },
  ],
  folders: {
    media: { label: "Media", link: { to: "/media" } },
    "media/raw/": { label: "Raw files" },
  },
};

const build = async (
  overrides: Partial<DirectoryDefinition<Asset>> = {},
): Promise<DirectoryBundle<Asset>> => {
  const bundle = await buildDirectoryDataset(
    defineDirectoryDataset({ ...definition, ...overrides }),
    { now: () => NOW },
  );
  return JSON.parse(JSON.stringify(bundle));
};

const params = (
  overrides: Partial<BrowserFetchParams> = {},
): BrowserFetchParams => ({
  path: [],
  sortField: null,
  sortDirection: "asc",
  query: "",
  filters: [],
  ...overrides,
});

const open = async (overrides: Partial<DirectoryDefinition<Asset>> = {}) =>
  openBrowserDataset(await build(overrides), { now: () => NOW });

const ids = (files: Asset[]) => files.map(({ id }) => id);

describe("openBrowserDataset", () => {
  it("answers a branch: the files in the folder, and the folders under it", async () => {
    const dataset = await open();
    const root = dataset.search(params());
    expect(ids(root.files)).toEqual(["a", "b"]);
    expect(root.folders).toEqual([
      { key: "drafts", label: "drafts", count: 1 },
      { key: "media", label: "Media", count: 4, link: { to: "/media" } },
    ]);

    const media = dataset.search(params({ path: ["media"] }));
    expect(ids(media.files)).toEqual(["d"]);
    expect(media.folders).toEqual([
      { key: "drafts", label: "drafts", count: 1 },
      { key: "raw", label: "Raw files", count: 2 },
    ]);

    const raw = dataset.search(params({ path: ["media", "raw"] }));
    expect(ids(raw.files)).toEqual(["f", "g"]);
    expect(raw.folders).toEqual([]);
  });

  it("answers nothing for a folder the tree has none of", async () => {
    const dataset = await open();
    expect(dataset.search(params({ path: ["nowhere"] }))).toEqual({
      folders: [],
      files: [],
    });
  });

  it("sorts the files by a column, by its sort key, and the folders by their labels", async () => {
    const dataset = await open();
    const sorted = (sortField: string, sortDirection: "asc" | "desc") =>
      dataset.search(
        params({ path: ["media", "raw"], sortField, sortDirection }),
      );
    expect(ids(sorted("size", "asc").files)).toEqual(["g", "f"]);
    expect(ids(sorted("size", "desc").files)).toEqual(["f", "g"]);
    expect(ids(sorted("changed", "desc").files)).toEqual(["f", "g"]);
    expect(ids(sorted("changed", "asc").files)).toEqual(["g", "f"]);

    const root = dataset.search(
      params({ sortField: "name", sortDirection: "desc" }),
    );
    expect(ids(root.files)).toEqual(["a", "b"]);
    expect(root.folders.map(({ key }) => key)).toEqual(["drafts", "media"]);
  });

  it("holds a search across the tree: each branch its matches, and the folders that lead to one", async () => {
    const dataset = await open();
    const found = (path: string[]) =>
      dataset.search(params({ path, query: "sketch" }));
    expect(found([])).toEqual({
      files: [],
      folders: [
        { key: "media", label: "Media", count: 2, link: { to: "/media" } },
      ],
    });
    expect(found(["media"]).folders).toEqual([
      { key: "drafts", label: "drafts", count: 1 },
      { key: "raw", label: "Raw files", count: 1 },
    ]);
    expect(ids(found(["media", "raw"]).files)).toEqual(["g"]);
    expect(found(["drafts"])).toEqual({ folders: [], files: [] });
  });

  it("passes every filter, a branch at a time", async () => {
    const dataset = await open();
    const filters = [
      { key: "kind", value: "image" },
      { key: "size", op: "over", value: "5" },
    ];
    const root = dataset.search(params({ filters }));
    expect(root.files).toEqual([]);
    expect(root.folders.map(({ key, count }) => [key, count])).toEqual([
      ["media", 2],
    ]);
    const media = dataset.search(params({ path: ["media"], filters }));
    expect(ids(media.files)).toEqual(["d"]);
    expect(media.folders.map(({ key, count }) => [key, count])).toEqual([
      ["raw", 1],
    ]);
  });

  it("does not look for the text in a folder's name", async () => {
    const dataset = await open();
    expect(dataset.search(params({ query: "media" }))).toEqual({
      folders: [],
      files: [],
    });
  });

  it("gives each column the operators and the values its search has", async () => {
    const { config } = await open();
    const column = (key: string) =>
      config.columns.find((one) => one.key === key);
    expect(column("size")).toMatchObject({
      operators: ["over", "under"],
      defaultOperator: "over",
    });
    expect(column("kind")?.values).toEqual(["Document", "Image"]);
    expect(column("name")?.operators).toBeUndefined();
    expect(column("thumb")?.values).toBeUndefined();
    expect(config.fileKey).toBe("id");
    expect(config.searchable).toBeUndefined();
    expect(config).not.toHaveProperty("folders");
  });

  it("is not searchable where there is nothing to search by", async () => {
    const { config } = await open({
      search: false,
      columns: [{ key: "name", label: "Name", filterable: false }],
    });
    expect(config.searchable).toBe(false);
    expect(config.literals).toEqual({});
  });

  it("does not open another kind, or another version", async () => {
    const bundle = await build();
    expect(() =>
      openBrowserDataset({ ...bundle, kind: "records" as "directory" }),
    ).toThrow(/Not a directory dataset/);
    expect(() => openBrowserDataset({ ...bundle, version: 3 })).toThrow(
      /rebuild it for version 1/,
    );
  });

  it("names nothing of the root crumb: a browser lays its own over the config", async () => {
    const { config, actions } = await open();
    expect(config).not.toHaveProperty("rootLabel");
    const browser = new BrowserService(
      "assets",
      { ...config, rootLabel: "Assets" },
      createBrowserState(),
      actions,
    );
    expect(browser.trail[0]?.label).toBe("Assets");
  });

  it("reads the dataset service it is handed, as any other reader of the directory does", async () => {
    const first = await open();
    const second = openBrowserDataset(first.dataset);
    expect(second.dataset).toBe(first.dataset);
    expect(second.bundle).toBe(first.bundle);
    expect(ids(second.search(params()).files)).toEqual(["a", "b"]);
  });

  it("serves a browser: a folder opened, and a search carried down to what it found", async () => {
    const dataset = await open();
    const browser = new BrowserService(
      "assets",
      dataset.config,
      createBrowserState(),
      dataset.actions,
    );
    await browser.init();
    const listed = () => [
      browser.folders.map(({ label, count }) => [label, count]),
      ids(browser.files),
    ];
    expect(listed()).toEqual([
      [
        ["drafts", 1],
        ["Media", 4],
      ],
      ["a", "b"],
    ]);

    browser.query.add({ kind: "literal", key: "text", value: "sketch" });
    await browser.fetch();
    expect(listed()).toEqual([[["Media", 2]], []]);

    const media = browser.folders[0];
    if (!media) throw new Error("no folder");
    browser.open(media);
    await browser.fetch();
    expect(browser.trail.map(({ label }) => label)).toEqual(["Home", "Media"]);
    expect(browser.trail[1]?.link).toEqual({ to: "/media" });
    expect(listed()).toEqual([
      [
        ["drafts", 1],
        ["Raw files", 1],
      ],
      [],
    ]);

    const raw = browser.folders[1];
    if (!raw) throw new Error("no folder");
    browser.open(raw);
    await browser.fetch();
    expect(listed()).toEqual([[], ["g"]]);
    expect(browser.sync).toBeUndefined();
  });
});

describe("openBrowserHead", () => {
  const make = async () => {
    const bundle = await build();
    const head = JSON.parse(JSON.stringify(headOf(bundle)));
    const fetch = vi.fn(async () => bundle);
    const dataset = new DatasetService<DirectoryBundle<Asset>>(
      "held",
      { kind: "directory", version: bundle.version },
      createDatasetState(),
      { fetch },
    );
    return { bundle, head, fetch, dataset };
  };

  /** A config as plain data: what of it is not a function. */
  const plain = (config: unknown) => JSON.parse(JSON.stringify(config));

  it("reads its config with nothing loaded", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { config } = openBrowserHead<Asset>(head, dataset);
    expect(fetch).not.toHaveBeenCalled();
    const open = openBrowserDataset(bundle).config;
    expect(Object.keys(plain(config)).sort()).toEqual(
      Object.keys(plain(open)).sort(),
    );
  });

  it("loads the dataset by the first fetch, and answers as an open one", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { actions } = openBrowserHead<Asset>(head, dataset);
    const found = await actions.fetch(params(), undefined as never);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(found).toEqual(openBrowserDataset(bundle).search(params()));
    await actions.fetch(params(), undefined as never);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
