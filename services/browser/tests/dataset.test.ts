// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a browser would.
import { describe, expect, it, vi } from "vitest";
import {
  buildBrowserDataset,
  defineBrowserDataset,
  openBrowserDataset,
} from "../src/dataset";
import { BrowserService } from "../src/service";
import { createBrowserState } from "../src/state";
import type {
  DatasetBundle,
  DatasetDefinition,
  BrowserFetchParams,
} from "../src/types";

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

const definition: DatasetDefinition<Asset> = {
  load: loaded,
  path: (file) => file.folder,
  fileKey: "id",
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
  overrides: Partial<DatasetDefinition<Asset>> = {},
): Promise<DatasetBundle<Asset>> => {
  const bundle = await buildBrowserDataset(
    defineBrowserDataset({ ...definition, ...overrides }),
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

const open = async (overrides: Partial<DatasetDefinition<Asset>> = {}) =>
  openBrowserDataset(await build(overrides), { now: () => NOW });

const ids = (files: Asset[]) => files.map(({ id }) => id);

describe("defineBrowserDataset", () => {
  it("marks the definition as a browser's", () => {
    expect(defineBrowserDataset(definition).kind).toBe("browser");
  });
});

describe("buildBrowserDataset", () => {
  it("hands the load the zone and the locale the dataset reads in", async () => {
    const load = vi.fn(loaded);
    await build({ load, timeZone: "Europe/Amsterdam", locale: "nl-NL" });
    expect(load).toHaveBeenCalledWith({
      timeZone: "Europe/Amsterdam",
      locale: "nl-NL",
    });
  });

  it("holds the config, the stamp, the files as loaded, and nothing of the functions", async () => {
    const bundle = await build({ currency: "EUR" });
    expect(bundle.kind).toBe("browser");
    expect(bundle.version).toBe(1);
    expect(bundle.built).toBe("2026-03-05T12:00:00Z");
    expect(ids(bundle.records)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(bundle.config.fileKey).toBe("id");
    expect(bundle.config.currency).toBe("EUR");
    expect(bundle.config.columns[0]).toEqual({
      key: "name",
      label: "Name",
      sortable: true,
    });
    expect(JSON.stringify(bundle)).toBe(
      JSON.stringify(JSON.parse(JSON.stringify(bundle))),
    );
  });

  it("holds each folder under its path as the index writes it", async () => {
    const { config } = await build();
    expect(config.folders).toEqual({
      media: { label: "Media", link: { to: "/media" } },
      "media/raw": { label: "Raw files" },
    });
  });

  it("indexes each file by its folder, one with none in the root", async () => {
    const { index } = await build();
    expect(index.fields.path?.match).toBe("path");
    expect(index.fields.path?.values).toEqual([
      "",
      "drafts",
      "media",
      "media/drafts",
      "media/raw",
    ]);
  });

  it("matches each column as its type is, and holds none of a type with no matcher", async () => {
    const { index } = await build();
    expect(index.fields.name?.match).toBe("text");
    expect(index.fields.size?.match).toBe("number");
    expect(index.fields.modified?.match).toBe("date");
    expect(index.fields.kind?.match).toBe("text");
    expect(index.fields.thumb).toBeUndefined();
  });

  it("holds nothing of a column that is neither filtered on nor sorted by", async () => {
    const { index } = await build({
      columns: [
        { key: "name", label: "Name", filterable: false },
        { key: "size", label: "Size", filterable: false, sortable: true },
      ],
    });
    expect(index.fields.name).toBeUndefined();
    expect(index.fields.size).toBeDefined();
  });

  it("rejects an operator the column's matcher has none of", async () => {
    await expect(
      build({
        columns: [{ key: "name", label: "Name", operators: ["over"] }],
      }),
    ).rejects.toThrow(/has no operator "over"/);
  });

  it("rejects where the load does", async () => {
    await expect(
      build({ load: () => Promise.reject(new Error("offline")) }),
    ).rejects.toThrow("offline");
  });
});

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
      openBrowserDataset({ ...bundle, kind: "table" as "browser" }),
    ).toThrow(/Not a browser dataset/);
    expect(() => openBrowserDataset({ ...bundle, version: 3 })).toThrow(
      /rebuild it for version 1/,
    );
  });

  it("carries the root crumb's label and link to the config", async () => {
    const { config } = await open({
      rootLabel: "Assets",
      rootLink: { to: "/assets" },
    });
    expect(config.rootLabel).toBe("Assets");
    expect(config.rootLink).toEqual({ to: "/assets" });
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
