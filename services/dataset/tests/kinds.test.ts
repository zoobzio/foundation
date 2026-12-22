// The three kinds of dataset: records, records in folders, and records
// in time. Every test builds one from a definition and sends it through
// JSON, as a served file is.
import { describe, expect, it, vi } from "vitest";
import {
  buildDirectoryDataset,
  buildRecordsDataset,
  buildSeriesDataset,
  defineDirectoryDataset,
  defineRecordsDataset,
  defineSeriesDataset,
} from "../src/kinds";
import { openDataset } from "../src/open";
import { treeOf } from "../src/tree";
import {
  DIRECTORY_DATASET,
  RECORDS_DATASET,
  SERIES_DATASET,
} from "../src/constants";
import type {
  DirectoryBundle,
  DirectoryDefinition,
  RecordsBundle,
  SeriesBundle,
  SeriesDefinition,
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

const ids = (files: Asset[]) => files.map(({ id }) => id);

describe("a directory dataset", () => {
  it("is marked as one, and stamped with its kind and version", async () => {
    expect(defineDirectoryDataset(definition).kind).toBe("directory");
    const bundle = await build();
    expect(bundle.kind).toBe(DIRECTORY_DATASET.kind);
    expect(bundle.version).toBe(DIRECTORY_DATASET.version);
    expect(bundle.built).toBe("2026-03-05T12:00:00Z");
  });

  it("hands the load the zone and the locale the dataset reads in", async () => {
    const load = vi.fn(loaded);
    await build({ load, timeZone: "Europe/Amsterdam", locale: "nl-NL" });
    expect(load).toHaveBeenCalledWith({
      timeZone: "Europe/Amsterdam",
      locale: "nl-NL",
    });
    await build({ load });
    expect(load).toHaveBeenLastCalledWith({ timeZone: "UTC", locale: "en-US" });
  });

  it("holds the config, the records as loaded, and nothing of the functions", async () => {
    const bundle = await build({ currency: "EUR", label: "name" });
    expect(ids(bundle.records)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(bundle.config.key).toBe("id");
    expect(bundle.config.label).toBe("name");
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

  it("holds the property a file's link is read off, where it names one", async () => {
    expect((await build()).config).not.toHaveProperty("link");
    expect((await build({ link: "name" })).config.link).toBe("name");
  });

  it("holds each folder under its path as the index writes it", async () => {
    const { config } = await build();
    expect(config.folders).toEqual({
      media: { label: "Media", link: { to: "/media" } },
      "media/raw": { label: "Raw files" },
    });
  });

  it("indexes each record by its folder, one with none in the root", async () => {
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

  it("rejects an operator the column's matcher has none of, and where the load does", async () => {
    await expect(
      build({ columns: [{ key: "name", label: "Name", operators: ["over"] }] }),
    ).rejects.toThrow(/has no operator "over"/);
    await expect(
      build({ load: () => Promise.reject(new Error("offline")) }),
    ).rejects.toThrow("offline");
  });

  it("is read as a tree, a branch at a time", async () => {
    const bundle = await build();
    const tree = treeOf(openDataset(bundle, DIRECTORY_DATASET), {
      columns: bundle.config.columns,
      folders: bundle.config.folders ?? {},
      locale: "en-US",
    });
    const media = tree.search({
      path: ["media"],
      sortField: null,
      sortDirection: "asc",
      query: "sketch",
      filters: [],
    });
    expect(media.files).toEqual([]);
    expect(media.folders).toEqual([
      { key: "drafts", label: "drafts", count: 1 },
      { key: "raw", label: "Raw files", count: 1 },
    ]);
    expect(tree.searchable).toBe(true);
    expect(tree.columns.find(({ key }) => key === "kind")?.values).toEqual([
      "Document",
      "Image",
    ]);
  });
});

describe("a records dataset", () => {
  const records = async (): Promise<RecordsBundle<Asset>> =>
    JSON.parse(
      JSON.stringify(
        await buildRecordsDataset(
          defineRecordsDataset<Asset>({
            load: loaded,
            key: "id",
            columns: definition.columns,
            locale: "en-GB",
          }),
          { now: () => NOW },
        ),
      ),
    );

  it("is the records and their columns, with no tree", async () => {
    const bundle = await records();
    expect(bundle.kind).toBe(RECORDS_DATASET.kind);
    expect(bundle.version).toBe(RECORDS_DATASET.version);
    expect(bundle.config).toEqual({
      key: "id",
      columns: definition.columns,
      locale: "en-GB",
    });
    expect(bundle.index.fields.path).toBeUndefined();
    expect(bundle.index.fields.size?.match).toBe("number");
    expect(ids(bundle.records)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
  });

  it("is searched and sorted through its index", async () => {
    const { dataset } = openDataset(await records(), RECORDS_DATASET);
    const found = dataset.search(
      { text: "sketch", filters: [] },
      { key: "size", direction: "asc" },
    );
    expect(ids(dataset.read(found))).toEqual(["g", "e"]);
  });

  it("is not opened as a directory", async () => {
    const bundle = await records();
    expect(() =>
      openDataset(
        { ...bundle, kind: "records" as "directory" },
        DIRECTORY_DATASET,
      ),
    ).toThrow(/Not a directory dataset/);
  });
});

describe("a series dataset", () => {
  type Note = {
    slug: string;
    title: string;
    topic: string;
    at: unknown;
    when?: number;
  };

  const notes = (): Note[] => [
    { slug: "b", title: "Second", topic: "Notice", at: "2026-03-02T09:00:00Z" },
    { slug: "x", title: "Undated", topic: "Story", at: "soon" },
    { slug: "c", title: "Third", topic: "Story", at: "2026-03-03T09:00:00Z" },
    { slug: "a", title: "First", topic: "Notice", at: "2026-03-01T09:00:00Z" },
    {
      slug: "a2",
      title: "First too",
      topic: "Story",
      at: "2026-03-01T09:00:00Z",
    },
    { slug: "y", title: "Timeless", topic: "Story", at: null },
  ];

  const series = async (
    overrides: Partial<SeriesDefinition<Note>> = {},
  ): Promise<SeriesBundle<Note>> =>
    JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Note>({
            load: notes,
            key: "slug",
            label: "title",
            fields: {
              topic: { label: "Topic", read: (note) => note.topic },
            },
            ...overrides,
          }),
          { now: () => NOW },
        ),
      ),
    );

  it("is marked as one, and holds the properties its records are read by", async () => {
    const bundle = await series({ timeZone: "Europe/Amsterdam" });
    expect(bundle.kind).toBe(SERIES_DATASET.kind);
    expect(bundle.version).toBe(SERIES_DATASET.version);
    expect(bundle.config).toEqual({
      key: "slug",
      label: "title",
      timeZone: "Europe/Amsterdam",
    });
    expect(bundle.index.timeZone).toBe("Europe/Amsterdam");
  });

  it("holds the property a record's link is read off, where it names one", async () => {
    const bundle = await series({ link: "slug" });
    expect(bundle.config.link).toBe("slug");
  });

  it("puts the records in the order of their times, one with none after the rest", async () => {
    const bundle = await series();
    expect(bundle.records.map(({ slug }) => slug)).toEqual([
      "a",
      "a2",
      "b",
      "c",
      "x",
      "y",
    ]);
    expect(bundle.timed).toBe(4);
  });

  it("reads the time off the property the definition names", async () => {
    const bundle = await series({
      at: "when",
      load: () =>
        notes().map((note, index) => ({
          ...note,
          at: null,
          when: 10 - index,
        })),
    });
    expect(bundle.records.map(({ slug }) => slug)).toEqual([
      "y",
      "a2",
      "a",
      "c",
      "x",
      "b",
    ]);
    expect(bundle.timed).toBe(6);
  });

  it("looks for the free text in what a record is called, and filters by its fields", async () => {
    const { dataset, query } = openDataset(await series(), SERIES_DATASET);
    expect(
      dataset.read(dataset.search({ text: "first", filters: [] })),
    ).toHaveLength(2);
    expect(
      dataset
        .read(
          dataset.search({
            text: "",
            filters: [{ key: "topic", value: "notice" }],
          }),
        )
        .map(({ slug }) => slug),
    ).toEqual(["a", "b"]);
    expect(query.fields?.topic?.values).toEqual(["Notice", "Story"]);
  });
});
