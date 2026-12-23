// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a gallery would.
import { describe, expect, it, vi } from "vitest";
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import type { RecordsBundle, RecordsDefinition } from "@zoobzio/dataset";
import { DatasetService, createDatasetState, headOf } from "@zoobzio/dataset";
import { openGalleryDataset, openGalleryHead } from "../src/dataset";
import { GalleryService } from "../src/service";
import { createGalleryState } from "../src/state";
import type { FetchParams } from "../src/types";

type Person = {
  id: string;
  name: string;
  role: string;
  joined: string;
  portrait: string;
};

const person = (id: string, name: string, role: string, joined: string) => ({
  id,
  name,
  role,
  joined,
  portrait: `/people/${id}.jpg`,
});

/** People as a backend hands them over. */
const loaded = (): Person[] => [
  person("p1", "Ada Lovelace", "Elder", "2019-04-01"),
  person("p2", "Grace Hopper", "Deacon", "2021-09-12"),
  person("p3", "Alan Turing", "Elder", "2016-01-20"),
  person("p4", "Edith Clarke", "Pastor", "2012-06-03"),
  person("p5", "Ada Byron", "Deacon", "2023-11-05"),
];

const definition: RecordsDefinition<Person> = {
  load: loaded,
  key: "id",
  locale: "en-GB",
  columns: [
    { key: "name", label: "Name", sortable: true },
    { key: "role", label: "Role", type: "enum" },
    {
      key: "joined",
      label: "Joined",
      type: "date",
      sortable: true,
      operators: ["on", "before", "after"],
      defaultOperator: "on",
    },
    { key: "portrait", label: "Portrait", type: "image", sortable: true },
  ],
};

const build = async (
  overrides: Partial<RecordsDefinition<Person>> = {},
): Promise<RecordsBundle<Person>> =>
  JSON.parse(
    JSON.stringify(
      await buildRecordsDataset(
        defineRecordsDataset({ ...definition, ...overrides }),
      ),
    ),
  );

const params = (overrides: Partial<FetchParams> = {}): FetchParams => ({
  pagination: { pageIndex: 0, pageSize: 2 },
  sorting: [],
  query: "",
  filters: [],
  ...overrides,
});

const ids = (records: Person[]) => records.map((record) => record.id);

describe("openGalleryDataset", () => {
  it("answers a page at a time, in the order loaded, and counts every record", async () => {
    const { search } = openGalleryDataset(await build());
    const page = (pageIndex: number) =>
      search(params({ pagination: { pageIndex, pageSize: 2 } }));
    expect(ids(page(0).data)).toEqual(["p1", "p2"]);
    expect(ids(page(1).data)).toEqual(["p3", "p4"]);
    expect(ids(page(2).data)).toEqual(["p5"]);
    expect(page(3).data).toEqual([]);
    expect(page(0).rowCount).toBe(5);
  });

  it("reads a page of the default size where it is asked for none", async () => {
    const { search } = openGalleryDataset(await build());
    expect(
      search(params({ pagination: { pageIndex: 0, pageSize: 0 } })).data,
    ).toHaveLength(5);
  });

  it("answers in the order of the sort, either way", async () => {
    const { search } = openGalleryDataset(await build());
    const sorted = (desc: boolean) =>
      ids(
        search(
          params({
            pagination: { pageIndex: 0, pageSize: 5 },
            sorting: [{ id: "joined", desc }],
          }),
        ).data,
      );
    expect(sorted(false)).toEqual(["p4", "p3", "p1", "p2", "p5"]);
    expect(sorted(true)).toEqual(["p5", "p2", "p1", "p3", "p4"]);
  });

  it("answers what the free text and the filters leave", async () => {
    const { search } = openGalleryDataset(await build());
    const found = search(params({ query: "ada" }));
    expect(ids(found.data)).toEqual(["p1", "p5"]);
    expect(found.rowCount).toBe(2);
    expect(
      ids(search(params({ filters: [{ key: "role", value: "Elder" }] })).data),
    ).toEqual(["p1", "p3"]);
  });

  it("names the dataset's columns as the gallery's, and its key and settings", async () => {
    const { config } = openGalleryDataset(await build());
    expect(config.key).toBe("id");
    expect(config.locale).toBe("en-GB");
    expect(config.searchable).toBe(undefined);
    expect(config.columns.map((column) => column.key)).toEqual([
      "name",
      "role",
      "joined",
      "portrait",
    ]);
    const [name, role, joined, portrait] = config.columns;
    expect(name).toMatchObject({ key: "name", label: "Name", sortable: true });
    expect(name?.type).toBe(undefined);
    expect(role?.type).toBe("enum");
    expect(role?.sortable).toBe(undefined);
    expect(joined?.operators).toEqual(["on", "before", "after"]);
    expect(joined?.defaultOperator).toBe("on");
    // The index holds nothing of a picture: it neither sorts nor filters.
    expect(portrait).toEqual({
      key: "portrait",
      label: "Portrait",
      type: "image",
      filterable: false,
    });
  });

  it("is not searchable where there is nothing to search by", async () => {
    const { config } = openGalleryDataset(
      await build({
        search: false,
        columns: [{ key: "portrait", label: "Portrait", type: "image" }],
      }),
    );
    expect(config.searchable).toBe(false);
  });

  it("drives a gallery: a page, a further one, a sort, and a search", async () => {
    const { config, actions } = openGalleryDataset(await build());
    const settings = { ...config, pageSize: 2 };
    const gallery = new GalleryService<Person>(
      "people",
      settings,
      createGalleryState(settings),
      actions,
    );
    await gallery.init();
    expect(ids(gallery.records)).toEqual(["p1", "p2"]);
    expect(gallery.more).toBe(true);
    await gallery.loadMore();
    expect(ids(gallery.records)).toEqual(["p1", "p2", "p3", "p4"]);
    gallery.sortBy("name");
    await gallery.fetch();
    expect(ids(gallery.records)).toEqual(["p5", "p1"]);
    gallery.query.add({ kind: "filter", key: "role", value: "Elder" });
    await gallery.fetch();
    expect(ids(gallery.records)).toEqual(["p1", "p3"]);
    expect(gallery.more).toBe(false);
  });

  it("serves a gallery off the dataset service an app loaded", async () => {
    const first = openGalleryDataset(await build());
    const second = openGalleryDataset(first.dataset);
    expect(second.dataset).toBe(first.dataset);
    expect(ids(second.search(params()).data)).toEqual(["p1", "p2"]);
  });
});

describe("openGalleryHead", () => {
  const make = async () => {
    const bundle = await build();
    const head = JSON.parse(JSON.stringify(headOf(bundle)));
    const fetch = vi.fn(async () => bundle);
    const dataset = new DatasetService<RecordsBundle<Person>>(
      "held",
      { kind: "records", version: bundle.version },
      createDatasetState(),
      { fetch },
    );
    return { bundle, head, fetch, dataset };
  };

  /** A config as plain data: what of it is not a function. */
  const plain = (config: unknown) => JSON.parse(JSON.stringify(config));

  it("reads its config with nothing loaded", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { config } = openGalleryHead<Person>(head, dataset);
    expect(fetch).not.toHaveBeenCalled();
    const open = openGalleryDataset(bundle).config;
    expect(Object.keys(plain(config)).sort()).toEqual(
      Object.keys(plain(open)).sort(),
    );
  });

  it("loads the dataset by the first fetch, and answers as an open one", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { actions } = openGalleryHead<Person>(head, dataset);
    const found = await actions.fetch(params(), undefined as never);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(found).toEqual(openGalleryDataset(bundle).search(params()));
    await actions.fetch(params(), undefined as never);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
