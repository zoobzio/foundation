// The loader reads the manifest the app was built with and fetches the
// file a dataset was built into: the tests name datasets in the manifest
// and stand a `fetch` in for the app's own server.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBrowserDataset, defineBrowserDataset } from "@zoobzio/browser";
import { buildCalendarDataset, defineCalendarDataset } from "@zoobzio/calendar";
import { buildExplorerDataset, defineExplorerDataset } from "@zoobzio/explorer";
import { buildTableDataset, defineTableDataset } from "@zoobzio/table";
import { buildTimelineDataset, defineTimelineDataset } from "@zoobzio/timeline";
import { datasets } from "#datasets";
import {
  browserDatasets,
  calendarDatasets,
  defineBrowserBlock,
  defineCalendarBlock,
  defineExplorerBlock,
  defineTableBlock,
  defineTimelineBlock,
  explorerDatasets,
  loadBrowserDataset,
  loadCalendarDataset,
  loadExplorerDataset,
  loadTableDataset,
  loadTimelineDataset,
  tableDatasets,
  timelineDatasets,
} from "../../../app/utils/datasets";

const bundle = () =>
  buildCalendarDataset(
    defineCalendarDataset({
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

const serve = (status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(await bundle()), { status }));

/** A manifest entry under an address of its own, so no test reads another's. */
let count = 0;
const name = (kind = "calendar") => {
  const path = `/_datasets/events.${++count}.json`;
  datasets.events = { kind, path };
  return path;
};

beforeEach(() => {
  for (const key of Object.keys(datasets)) delete datasets[key];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("calendarDatasets", () => {
  it("names the datasets that are calendars", () => {
    datasets.events = { kind: "calendar", path: "/a.json" };
    datasets.orders = { kind: "table", path: "/b.json" };
    expect(calendarDatasets()).toEqual(["events"]);
  });
});

describe("loadCalendarDataset", () => {
  it("fetches the file the dataset was built into, and opens it", async () => {
    const path = name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const dataset = await loadCalendarDataset("events");
    expect(fetch).toHaveBeenCalledWith(path);
    expect(dataset.bundle.records.map((entry) => entry.uid)).toEqual([
      "standup",
    ]);
  });

  it("fetches once for every call", async () => {
    name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadCalendarDataset("events"),
      loadCalendarDataset("events"),
    ]);
    expect(one).toBe(two);
    expect(await loadCalendarDataset("events")).toBe(one);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reads a dataset that was built again", async () => {
    name();
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    const before = await loadCalendarDataset("events");
    name();
    expect(await loadCalendarDataset("events")).not.toBe(before);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("rejects a name the app has no dataset of", async () => {
    await expect(loadCalendarDataset("events")).rejects.toThrow(
      /no dataset "events"/,
    );
  });

  it("rejects a dataset that is no calendar", async () => {
    name("table");
    await expect(loadCalendarDataset("events")).rejects.toThrow(/no calendar/);
  });

  it("rejects a file that is not served, and asks again the next time", async () => {
    name();
    vi.stubGlobal("fetch", serve(404));
    await expect(loadCalendarDataset("events")).rejects.toThrow(/404/);
    const fetch = serve();
    vi.stubGlobal("fetch", fetch);
    await expect(loadCalendarDataset("events")).resolves.toBeDefined();
    expect(fetch).toHaveBeenCalledTimes(1);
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

  it("takes only a calendar dataset the app has", () => {
    name();
    datasets.orders = { kind: "table", path: "/b.json" };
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

const posts = () =>
  buildTimelineDataset(
    defineTimelineDataset({
      load: () => [
        { id: "a", title: "First light", at: "2026-03-01T09:00:00Z" },
        { id: "b", title: "Second wind", at: "2026-03-02T09:00:00Z" },
      ],
      label: "title",
    }),
  );

describe("timelineDatasets", () => {
  it("names the datasets that are timelines", () => {
    datasets.events = { kind: "calendar", path: "/a.json" };
    datasets.news = { kind: "timeline", path: "/b.json" };
    expect(timelineDatasets()).toEqual(["news"]);
    expect(calendarDatasets()).toEqual(["events"]);
  });
});

describe("loadTimelineDataset", () => {
  it("fetches the file the dataset was built into, once, and opens it", async () => {
    datasets.news = { kind: "timeline", path: "/_datasets/news.1.json" };
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await posts())),
    );
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadTimelineDataset("news"),
      loadTimelineDataset("news"),
    ]);
    expect(one).toBe(two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/_datasets/news.1.json");
    expect(one.bundle.records).toHaveLength(2);
    expect(one.config.label).toBe("title");
  });

  it("rejects a dataset that is no timeline, and one the app has none of", async () => {
    name();
    await expect(loadTimelineDataset("events")).rejects.toThrow(
      /no timeline: it is a calendar/,
    );
    await expect(loadTimelineDataset("news")).rejects.toThrow(
      /no dataset "news"/,
    );
  });
});

describe("defineTimelineBlock", () => {
  it("is drawn by the timeline renderer, and takes only a timeline the app has", async () => {
    name();
    datasets.news = { kind: "timeline", path: "/b.json" };
    const clauses = [
      { kind: "filter" as const, key: "topic", value: "Notice" },
    ];
    const adapter = defineTimelineBlock({
      label: "News",
      clauses,
      draw: { group: "month" },
    });
    expect(adapter.renderer).toBe("timeline");
    expect(adapter.draw).toEqual({ group: "month" });
    expect(adapter.schema.safeParse({ dataset: "events" }).success).toBe(false);
    const payload = adapter.schema.parse({ dataset: "news", heading: "News" });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "news",
      heading: "News",
      clauses,
    });
  });

  it("takes only the datasets it is told to offer", () => {
    datasets.news = { kind: "timeline", path: "/b.json" };
    const { schema } = defineTimelineBlock({ datasets: ["notices"] });
    expect(schema.safeParse({ dataset: "notices" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "news" }).success).toBe(false);
  });
});

const orders = () =>
  buildTableDataset(
    defineTableDataset({
      load: () => [
        { id: "a", customer: "Ada", total: 40 },
        { id: "b", customer: "Grace", total: 15 },
      ],
      key: "id",
      columns: [
        { accessorKey: "customer", meta: { label: "Customer" } },
        { accessorKey: "total", meta: { label: "Total", type: "number" } },
      ],
    }),
  );

describe("tableDatasets", () => {
  it("names the datasets that are tables", () => {
    datasets.news = { kind: "timeline", path: "/a.json" };
    datasets.orders = { kind: "table", path: "/b.json" };
    expect(tableDatasets()).toEqual(["orders"]);
    expect(timelineDatasets()).toEqual(["news"]);
  });
});

describe("loadTableDataset", () => {
  it("fetches the file the dataset was built into, once, and opens it", async () => {
    datasets.orders = { kind: "table", path: "/_datasets/orders.1.json" };
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await orders())),
    );
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadTableDataset("orders"),
      loadTableDataset("orders"),
    ]);
    expect(one).toBe(two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/_datasets/orders.1.json");
    expect(one.bundle.records).toHaveLength(2);
    expect(one.config.columns).toHaveLength(2);
  });

  it("rejects a dataset that is no table, and one the app has none of", async () => {
    name();
    await expect(loadTableDataset("events")).rejects.toThrow(
      /no table: it is a calendar/,
    );
    await expect(loadTableDataset("orders")).rejects.toThrow(
      /no dataset "orders"/,
    );
  });
});

describe("defineTableBlock", () => {
  it("is drawn by the table renderer, and takes only a table the app has", async () => {
    name();
    datasets.orders = { kind: "table", path: "/b.json" };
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
    datasets.orders = { kind: "table", path: "/b.json" };
    const { schema } = defineTableBlock({ datasets: ["refunds"] });
    expect(schema.safeParse({ dataset: "refunds" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "orders" }).success).toBe(false);
  });
});

const assets = () =>
  buildExplorerDataset(
    defineExplorerDataset({
      load: () => [
        { id: "a", name: "readme", folder: "" },
        { id: "b", name: "logo", folder: "media" },
      ],
      path: (asset) => asset.folder,
      fileKey: "id",
      columns: [{ key: "name", label: "Name" }],
    }),
  );

describe("explorerDatasets", () => {
  it("names the datasets that are explorers", () => {
    datasets.orders = { kind: "table", path: "/a.json" };
    datasets.assets = { kind: "explorer", path: "/b.json" };
    expect(explorerDatasets()).toEqual(["assets"]);
    expect(tableDatasets()).toEqual(["orders"]);
  });
});

describe("loadExplorerDataset", () => {
  it("fetches the file the dataset was built into, once, and opens it", async () => {
    datasets.assets = { kind: "explorer", path: "/_datasets/assets.1.json" };
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await assets())),
    );
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadExplorerDataset("assets"),
      loadExplorerDataset("assets"),
    ]);
    expect(one).toBe(two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/_datasets/assets.1.json");
    expect(one.bundle.records).toHaveLength(2);
    expect(one.config.columns).toHaveLength(1);
  });

  it("rejects a dataset that is no explorer, and one the app has none of", async () => {
    name();
    await expect(loadExplorerDataset("events")).rejects.toThrow(
      /no explorer: it is a calendar/,
    );
    await expect(loadExplorerDataset("assets")).rejects.toThrow(
      /no dataset "assets"/,
    );
  });
});

describe("defineExplorerBlock", () => {
  it("is drawn by the explorer renderer, and takes only an explorer the app has", async () => {
    name();
    datasets.assets = { kind: "explorer", path: "/b.json" };
    const clauses = [{ kind: "filter" as const, key: "kind", value: "Image" }];
    const adapter = defineExplorerBlock({
      label: "Assets",
      clauses,
      draw: { search: false },
    });
    expect(adapter.renderer).toBe("explorer");
    expect(adapter.draw).toEqual({ search: false });
    expect(adapter.schema.safeParse({ dataset: "events" }).success).toBe(false);
    const payload = adapter.schema.parse({
      dataset: "assets",
      heading: "Assets",
    });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "assets",
      heading: "Assets",
      clauses,
    });
  });

  it("takes only the datasets it is told to offer", () => {
    datasets.assets = { kind: "explorer", path: "/b.json" };
    const { schema } = defineExplorerBlock({ datasets: ["images"] });
    expect(schema.safeParse({ dataset: "images" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "assets" }).success).toBe(false);
  });
});

const library = () =>
  buildBrowserDataset(
    defineBrowserDataset({
      load: () => [
        { id: "a", name: "readme", folder: "" },
        { id: "b", name: "logo", folder: "media" },
      ],
      path: (asset) => asset.folder,
      fileKey: "id",
      columns: [{ key: "name", label: "Name" }],
    }),
  );

describe("browserDatasets", () => {
  it("names the datasets that are browsers", () => {
    datasets.orders = { kind: "table", path: "/a.json" };
    datasets.library = { kind: "browser", path: "/b.json" };
    expect(browserDatasets()).toEqual(["library"]);
    expect(tableDatasets()).toEqual(["orders"]);
  });
});

describe("loadBrowserDataset", () => {
  it("fetches the file the dataset was built into, once, and opens it", async () => {
    datasets.library = { kind: "browser", path: "/_datasets/library.1.json" };
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await library())),
    );
    vi.stubGlobal("fetch", fetch);
    const [one, two] = await Promise.all([
      loadBrowserDataset("library"),
      loadBrowserDataset("library"),
    ]);
    expect(one).toBe(two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/_datasets/library.1.json");
    expect(one.bundle.records).toHaveLength(2);
    expect(one.config.columns).toHaveLength(1);
  });

  it("rejects a dataset that is no browser, and one the app has none of", async () => {
    name();
    await expect(loadBrowserDataset("events")).rejects.toThrow(
      /no browser: it is a calendar/,
    );
    await expect(loadBrowserDataset("library")).rejects.toThrow(
      /no dataset "library"/,
    );
  });
});

describe("defineBrowserBlock", () => {
  it("is drawn by the browser renderer, and takes only a browser the app has", async () => {
    name();
    datasets.library = { kind: "browser", path: "/b.json" };
    const clauses = [{ kind: "filter" as const, key: "kind", value: "Image" }];
    const adapter = defineBrowserBlock({
      label: "Assets",
      clauses,
      draw: { search: false },
    });
    expect(adapter.renderer).toBe("browser");
    expect(adapter.draw).toEqual({ search: false });
    expect(adapter.schema.safeParse({ dataset: "events" }).success).toBe(false);
    const payload = adapter.schema.parse({
      dataset: "library",
      heading: "Assets",
    });
    expect(await adapter.fetch(payload)).toEqual({
      dataset: "library",
      heading: "Assets",
      clauses,
    });
  });

  it("takes only the datasets it is told to offer", () => {
    datasets.library = { kind: "browser", path: "/b.json" };
    const { schema } = defineBrowserBlock({ datasets: ["images"] });
    expect(schema.safeParse({ dataset: "images" }).success).toBe(true);
    expect(schema.safeParse({ dataset: "library" }).success).toBe(false);
  });
});
