// The loader reads the manifest the app was built with and fetches the
// file a dataset was built into: the tests name datasets in the manifest
// and stand a `fetch` in for the app's own server.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildDirectoryDataset,
  buildRecordsDataset,
  buildSeriesDataset,
  defineDirectoryDataset,
  defineRecordsDataset,
  defineSeriesDataset,
  headOf,
} from "@zoobzio/dataset";
import { openBrowserDataset } from "@zoobzio/browser";
import { openCalendarDataset } from "@zoobzio/calendar";
import { openExplorerDataset } from "@zoobzio/explorer";
import { openTableDataset } from "@zoobzio/table";
import { openTimelineDataset } from "@zoobzio/timeline";
import { datasets } from "#datasets";
import {
  defineBrowserBlock,
  defineCalendarBlock,
  defineExplorerBlock,
  defineTableBlock,
  defineGalleryBlock,
  defineTimelineBlock,
  directoryDatasets,
  headRecordsDataset,
  loadDirectoryDataset,
  loadRecordsDataset,
  loadSeriesDataset,
  openOnce,
  recordsDatasets,
  seriesDatasets,
} from "../../../app/utils/datasets";

/** A series of entries, as a calendar and a timeline both read one. */
const bundle = () =>
  buildSeriesDataset(
    defineSeriesDataset({
      key: "uid",
      at: "start",
      label: "title",
      load: () => [
        {
          "@type": "Event",
          uid: "standup",
          updated: "2026-01-01T00:00:00Z",
          title: "Standup",
          start: "2026-03-02T09:00:00",
        },
      ],
    }),
  );

const orders = () =>
  buildRecordsDataset(
    defineRecordsDataset({
      load: () => [
        { id: "a", customer: "Ada", total: 40 },
        { id: "b", customer: "Grace", total: 15 },
      ],
      key: "id",
      columns: [
        { key: "customer", label: "Customer" },
        { key: "total", label: "Total", type: "number" },
      ],
    }),
  );

const assets = () =>
  buildDirectoryDataset(
    defineDirectoryDataset({
      load: () => [
        { id: "a", name: "readme", folder: "" },
        { id: "b", name: "logo", folder: "media" },
      ],
      path: (asset) => asset.folder,
      key: "id",
      columns: [{ key: "name", label: "Name" }],
    }),
  );

const serve = (status = 200, built: () => Promise<unknown> = bundle) =>
  vi.fn(async () => new Response(JSON.stringify(await built()), { status }));

/** A manifest entry under an address of its own, so no test reads another's. */
let count = 0;
const name = (kind = "series", dataset = "events") => {
  const path = `/_datasets/${dataset}.${++count}.json`;
  datasets[dataset] = { kind, path };
  return path;
};

beforeEach(() => {
  for (const key of Object.keys(datasets)) delete datasets[key];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the names of the app's datasets", () => {
  it("names the datasets of each kind", () => {
    datasets.events = { kind: "series", path: "/a.json" };
    datasets.news = { kind: "series", path: "/b.json" };
    datasets.orders = { kind: "records", path: "/c.json" };
    datasets.assets = { kind: "directory", path: "/d.json" };
    expect(seriesDatasets()).toEqual(["events", "news"]);
    expect(recordsDatasets()).toEqual(["orders"]);
    expect(directoryDatasets()).toEqual(["assets"]);
  });
});

describe("loadSeriesDataset", () => {
  it("fetches the file the dataset was built into, and answers with its dataset service", async () => {
    const path = name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const dataset = await loadSeriesDataset<{ uid: string; title: string }>(
      "events",
    );
    expect(fetch).toHaveBeenCalledWith(path);
    expect(dataset.config.kind).toBe("series");
    expect(dataset.records.map((record) => record.uid)).toEqual(["standup"]);
    // A view of the app's own asks what it likes of it.
    expect(
      dataset
        .read(dataset.search({ text: "stand" }))
        .map((record) => record.title),
    ).toEqual(["Standup"]);
    expect(dataset.search({ text: "nothing" })).toEqual([]);
  });

  it("fetches once for every call", async () => {
    name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadSeriesDataset("events"),
      loadSeriesDataset("events"),
    ]);
    expect(one).toBe(two);
    expect(await loadSeriesDataset("events")).toBe(one);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reads a dataset that was built again", async () => {
    name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const before = await loadSeriesDataset("events");
    name();
    expect(await loadSeriesDataset("events")).not.toBe(before);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("rejects a name the app has no dataset of", async () => {
    await expect(loadSeriesDataset("events")).rejects.toThrow(
      /no dataset "events"/,
    );
  });

  it("rejects a dataset that is no series", async () => {
    name("records");
    await expect(loadSeriesDataset("events")).rejects.toThrow(
      /no series: it is a records/,
    );
  });

  it("rejects a file that is not served, and asks again the next time", async () => {
    name();
    vi.stubGlobal("fetch", serve(404));
    await expect(loadSeriesDataset("events")).rejects.toThrow(/404/);
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    await expect(loadSeriesDataset("events")).resolves.toBeDefined();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("is what a calendar and a timeline both open", async () => {
    name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const dataset = await loadSeriesDataset("events");
    const calendar = openCalendarDataset(dataset);
    const timeline = openTimelineDataset(dataset);
    expect(calendar.dataset).toBe(dataset);
    expect(timeline.dataset).toBe(dataset);
    expect(timeline.config.label).toBe("title");
    expect(
      calendar
        .search({
          range: { start: "2026-03-01T00:00:00Z", end: "2026-04-01T00:00:00Z" },
          query: "",
          filters: [],
        })
        .map((entry) => entry.uid),
    ).toEqual(["standup"]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("loadRecordsDataset", () => {
  it("fetches the file the dataset was built into, once, and a table opens it", async () => {
    const path = name("records", "orders");
    const fetch = serve(200, orders);
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadRecordsDataset<{ id: string; customer: string; total: number }>(
        "orders",
      ),
      loadRecordsDataset("orders"),
    ]);
    expect(one).toBe(two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(path);
    expect(one.records).toHaveLength(2);
    expect(openTableDataset(one).config.columns).toHaveLength(2);
  });

  it("rejects a dataset that is no records, and one the app has none of", async () => {
    name();
    await expect(loadRecordsDataset("events")).rejects.toThrow(
      /no records: it is a series/,
    );
    await expect(loadRecordsDataset("orders")).rejects.toThrow(
      /no dataset "orders"/,
    );
  });
});

describe("headRecordsDataset", () => {
  it("answers with the head the app was built with, and the dataset service, with nothing read", async () => {
    const built = await orders();
    const head = JSON.parse(JSON.stringify(headOf(built)));
    datasets.sales = { kind: "records", path: "/_datasets/sales.h.json", head };
    const fetch = serve(200, async () => built);
    vi.stubGlobal("fetch", fetch);
    try {
      const held = headRecordsDataset("sales");
      expect(held.head).toBe(head);
      expect(held.dataset.ready).toBe(false);
      expect(fetch).not.toHaveBeenCalled();
      // The one a loader answers with, once it has read the file.
      expect(await loadRecordsDataset("sales")).toBe(held.dataset);
      expect(held.dataset.ready).toBe(true);
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      delete datasets.sales;
    }
  });

  it("throws for a dataset built with no head, and one the app has none of", () => {
    datasets.bare = { kind: "records", path: "/_datasets/bare.h.json" };
    try {
      expect(() => headRecordsDataset("bare")).toThrow("no head");
      expect(() => headRecordsDataset("gone")).toThrow('no dataset "gone"');
    } finally {
      delete datasets.bare;
    }
  });
});

describe("loadDirectoryDataset", () => {
  it("fetches the file the dataset was built into, once, and an explorer and a browser open it", async () => {
    const path = name("directory", "assets");
    const fetch = serve(200, assets);
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadDirectoryDataset("assets"),
      loadDirectoryDataset("assets"),
    ]);
    expect(one).toBe(two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(path);
    expect(one.records).toHaveLength(2);
    expect(openExplorerDataset(one).config.fileKey).toBe("id");
    expect(openBrowserDataset(one).config.columns).toHaveLength(1);
  });

  it("rejects a dataset that is no directory, and one the app has none of", async () => {
    name();
    await expect(loadDirectoryDataset("events")).rejects.toThrow(
      /no directory: it is a series/,
    );
    await expect(loadDirectoryDataset("assets")).rejects.toThrow(
      /no dataset "assets"/,
    );
  });
});

describe("openOnce", () => {
  it("opens a dataset once for every call, and again where it was built again", async () => {
    name();
    vi.stubGlobal("fetch", serve());
    const open = vi.fn(openTimelineDataset);
    const load = openOnce(
      (dataset: string) => loadSeriesDataset<object>(dataset),
      (dataset) => open(dataset),
    );
    const [one, two] = await Promise.all([load("events"), load("events")]);
    expect(one).toBe(two);
    expect(one.dataset).toBe(await loadSeriesDataset("events"));
    expect(open).toHaveBeenCalledTimes(1);
    name();
    expect(await load("events")).not.toBe(one);
    expect(open).toHaveBeenCalledTimes(2);
  });

  it("rejects where the load does", async () => {
    const load = openOnce(
      (dataset: string) => loadSeriesDataset<object>(dataset),
      (dataset) => openTimelineDataset(dataset),
    );
    await expect(load("gone")).rejects.toThrow(/no dataset "gone"/);
  });
});

describe("defineCalendarBlock", () => {
  it("is drawn by the calendar renderer, and hands its payload back", async () => {
    name();
    const adapter = defineCalendarBlock({ label: "Calendar" });
    expect(adapter.renderer).toBe("calendar");
    expect(adapter.label).toBe("Calendar");
    const payload = adapter.schema.parse({
      dataset: "events",
      heading: "What's on",
    });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "events",
      heading: "What's on",
    });
  });

  it("takes only a series the app has", () => {
    name();
    datasets.orders = { kind: "records", path: "/b.json" };
    const { schema } = defineCalendarBlock();
    expect(schema.safeParse({ dataset: "events" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "orders" }).success).toBe(false);
    expect(schema.safeParse({ dataset: "gone" }).success).toBe(false);
  });

  it("takes only the datasets it is told to offer", () => {
    name();
    const { schema } = defineCalendarBlock({ datasets: ["services"] });
    expect(schema.safeParse({ dataset: "services" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "events" }).success).toBe(false);
  });

  it("answers with the clauses every block of the type starts from", async () => {
    name();
    const clauses = [{ kind: "filter" as const, key: "team", value: "Youth" }];
    const adapter = defineCalendarBlock({ clauses, draw: { view: "agenda" } });
    expect(adapter.draw).toEqual({ view: "agenda" });
    expect(await adapter.fetch({ dataset: "events" })).toEqual({
      dataset: "events",
      clauses,
    });
  });
});

describe("defineTimelineBlock", () => {
  it("is drawn by the timeline renderer, over the series a calendar block names", async () => {
    name();
    datasets.orders = { kind: "records", path: "/b.json" };
    const clauses = [
      { kind: "filter" as const, key: "topic", value: "Notice" },
    ];
    const adapter = defineTimelineBlock({
      label: "News",
      clauses,
      draw: { group: "month", limit: 8 },
    });
    expect(adapter.renderer).toBe("timeline");
    expect(adapter.draw).toEqual({ group: "month", limit: 8 });
    expect(adapter.schema.safeParse({ dataset: "orders" }).success).toBe(false);
    const payload = adapter.schema.parse({
      dataset: "events",
      heading: "News",
    });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "events",
      heading: "News",
      clauses,
    });
  });

  it("takes only the datasets it is told to offer", () => {
    name();
    const { schema } = defineTimelineBlock({ datasets: ["notices"] });
    expect(schema.safeParse({ dataset: "notices" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "events" }).success).toBe(false);
  });
});

describe("defineTableBlock", () => {
  it("is drawn by the table renderer, and takes only a records dataset the app has", async () => {
    name();
    datasets.orders = { kind: "records", path: "/b.json" };
    const clauses = [
      { kind: "filter" as const, key: "status", value: "Refunded" },
    ];
    const adapter = defineTableBlock({
      label: "Orders",
      clauses,
      draw: { pageSize: 5 },
    });
    expect(adapter.renderer).toBe("table");
    expect(adapter.draw).toEqual({ pageSize: 5 });
    expect(adapter.schema.safeParse({ dataset: "events" }).success).toBe(false);
    const payload = adapter.schema.parse({
      dataset: "orders",
      heading: "Orders",
    });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "orders",
      heading: "Orders",
      clauses,
    });
  });

  it("takes only the datasets it is told to offer", () => {
    datasets.orders = { kind: "records", path: "/b.json" };
    const { schema } = defineTableBlock({ datasets: ["refunds"] });
    expect(schema.safeParse({ dataset: "refunds" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "orders" }).success).toBe(false);
  });
});

describe("defineGalleryBlock", () => {
  it("is drawn by the gallery renderer, over the records a table block names, with its card", async () => {
    datasets.sermons = { kind: "records", path: "/s.json" };
    name();
    const clauses = [{ kind: "filter" as const, key: "speaker", value: "Ada" }];
    const card = { eyebrow: "given", title: "title", link: "href" };
    const adapter = defineGalleryBlock({
      label: "Sermons",
      card,
      clauses,
      draw: { pageSize: 7, columns: "3" },
    });
    expect(adapter.renderer).toBe("gallery");
    expect(adapter.draw).toEqual({ pageSize: 7, columns: "3" });
    expect(adapter.schema.safeParse({ dataset: "events" }).success).toBe(false);
    const payload = adapter.schema.parse({
      dataset: "sermons",
      heading: "Sermons",
    });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "sermons",
      heading: "Sermons",
      card,
      clauses,
    });
  });

  it("answers with a name alone where it is told nothing more, and takes only the datasets it is told to offer", async () => {
    datasets.sermons = { kind: "records", path: "/s.json" };
    const plain = defineGalleryBlock();
    expect(await plain.fetch({ dataset: "sermons" })).toEqual({
      dataset: "sermons",
    });
    const { schema } = defineGalleryBlock({ datasets: ["people"] });
    expect(schema.safeParse({ dataset: "people" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "sermons" }).success).toBe(false);
  });
});

describe("defineExplorerBlock and defineBrowserBlock", () => {
  it("are drawn by their renderers, over the same directories", async () => {
    name();
    datasets.assets = { kind: "directory", path: "/b.json" };
    const clauses = [{ kind: "filter" as const, key: "kind", value: "Image" }];
    const explorer = defineExplorerBlock({
      label: "Assets",
      clauses,
      draw: { search: { show: false } },
    });
    const browser = defineBrowserBlock({ label: "Library" });
    expect(explorer.renderer).toBe("explorer");
    expect(browser.renderer).toBe("browser");
    expect(explorer.draw).toEqual({ search: { show: false } });
    for (const { schema } of [explorer, browser]) {
      expect(schema.safeParse({ dataset: "assets" }).success).toBe(true);
      expect(schema.safeParse({ dataset: "events" }).success).toBe(false);
    }
    const payload = explorer.schema.parse({
      dataset: "assets",
      heading: "Assets",
    });
    expect(await explorer.fetch(payload)).toEqual({
      dataset: "assets",
      heading: "Assets",
      clauses,
    });
    expect(await browser.fetch({ dataset: "assets" })).toEqual({
      dataset: "assets",
    });
  });

  it("take only the datasets they are told to offer", () => {
    datasets.assets = { kind: "directory", path: "/b.json" };
    for (const define of [defineExplorerBlock, defineBrowserBlock]) {
      const { schema } = define({ datasets: ["images"] });
      expect(schema.safeParse({ dataset: "images" }).success).toBe(true);
      expect(schema.safeParse({ dataset: "assets" }).success).toBe(false);
    }
  });
});
