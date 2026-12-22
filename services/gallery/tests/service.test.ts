// Constructor-injected seams — a plain state container, a vi.fn() Actions
// fake over a paged backend, and vi.fn() listeners. Every test drives a
// state transition and asserts both the new state and the side-channel
// contracts (the fetch's params, the events).
import { describe, expect, it, vi } from "vitest";
import { GalleryService } from "../src/service";
import { createGalleryState } from "../src/state";
import type {
  Actions,
  Config,
  FetchParams,
  FetchResult,
  Options,
  State,
} from "../src/types";
import type { Sermon } from "./data";
import { columns, sermon, sermons } from "./data";

const base: Config<Sermon> = { columns, key: "slug", pageSize: 2 };

/**
 * A backend that pages by offset: the rows a speaker filter leaves, by
 * title where the sort names it, and the count of them.
 */
const paged =
  (rows: Sermon[]) =>
  async ({
    pagination: { pageIndex, pageSize },
    sorting,
    filters,
  }: FetchParams): Promise<FetchResult<Sermon>> => {
    const speaker = filters.find((filter) => filter.key === "speaker")?.value;
    const left = rows.filter((row) => !speaker || row.speaker === speaker);
    const [sort] = sorting;
    const found =
      sort?.id === "title"
        ? [...left].sort(
            (a, b) => a.title.localeCompare(b.title) * (sort.desc ? -1 : 1),
          )
        : left;
    const from = pageIndex * pageSize;
    return { data: found.slice(from, from + pageSize), rowCount: found.length };
  };

/** A promise settled from outside, so a test orders what comes back. */
const deferred = <V>() => {
  let resolve!: (value: V) => void;
  const promise = new Promise<V>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const make = (
  overrides: {
    rows?: Sermon[];
    config?: Partial<Config<Sermon>>;
    actions?: Partial<Actions<Sermon>>;
    state?: State<Sermon>;
    options?: Options<Sermon>;
  } = {},
) => {
  const config = { ...base, ...overrides.config };
  const state = overrides.state ?? createGalleryState(config);
  const fetch = vi.fn(paged(overrides.rows ?? sermons));
  const actions: Actions<Sermon> = { fetch, ...overrides.actions };
  const service = new GalleryService<Sermon>(
    "sermons",
    config,
    state,
    actions,
    overrides.options,
  );
  return { service, state, fetch, actions };
};

const loaded = async (rest: Parameters<typeof make>[0] = {}) => {
  const made = make(rest);
  await made.service.init();
  return made;
};

const slugs = (records: Sermon[]) => records.map((record) => record.slug);

const first = (overrides: Partial<FetchParams> = {}): FetchParams => ({
  pagination: { pageIndex: 0, pageSize: 2 },
  sorting: [],
  query: "",
  filters: [],
  ...overrides,
});

describe("a fresh gallery", () => {
  it("holds nothing, and reads its defaults", () => {
    const { service } = make({ config: { pageSize: undefined } });
    expect(service.records).toEqual([]);
    expect(service.rowCount).toBe(0);
    expect(service.pages).toBe(0);
    expect(service.more).toBe(false);
    expect(service.loading).toBe(false);
    expect(service.appending).toBe(false);
    expect(service.initialized).toBe(false);
    expect(service.sortField).toBeNull();
    expect(service.sortDirection).toBe("asc");
    expect(service.pageSize).toBe(10);
    expect(service.searchable).toBe(true);
    expect(service.refreshable).toBe(true);
    expect(service.locale).toBe("en-US");
    expect(service.currency).toBe("USD");
    expect(service.timeZone).toBe("UTC");
  });

  it("reads what the config names in their place", () => {
    const { service } = make({
      config: {
        pageSize: 0,
        searchable: false,
        refreshable: false,
        locale: "nl-NL",
        currency: "EUR",
        timeZone: "Europe/Amsterdam",
      },
    });
    expect(service.pageSize).toBe(10);
    expect(service.searchable).toBe(false);
    expect(service.refreshable).toBe(false);
    expect(service.locale).toBe("nl-NL");
    expect(service.currency).toBe("EUR");
    expect(service.timeZone).toBe("Europe/Amsterdam");
  });

  it("starts on the sort the config names", async () => {
    const { service, fetch } = await loaded({
      config: { sort: { field: "title" } },
    });
    expect(service.sortField).toBe("title");
    expect(service.sortDirection).toBe("asc");
    expect(fetch).toHaveBeenCalledWith(
      first({ sorting: [{ id: "title", desc: false }] }),
      service,
    );
    const down = createGalleryState<Sermon>({
      sort: { field: "title", direction: "desc" },
    });
    expect(down.sortDirection).toBe("desc");
  });
});

describe("a record and a column", () => {
  it("reads a record's key by the property the config names, or `id`", () => {
    const { service } = make();
    expect(service.keyOf(sermon("x9", "Xray"))).toBe("x9");
    const plain = new GalleryService<{ id: number }>(
      "plain",
      { columns: [] },
      createGalleryState(),
      { fetch: async () => ({ data: [], rowCount: 0 }) },
    );
    expect(plain.keyOf({ id: 7 })).toBe("7");
  });

  it("finds a column by its key, and lists the ones the records sort by", () => {
    const { service } = make();
    expect(service.column("speaker")?.label).toBe("Speaker");
    expect(service.column("nope")).toBe(undefined);
    expect(service.sortableColumns.map((column) => column.key)).toEqual([
      "title",
      "given",
    ]);
  });
});

describe("loading", () => {
  it("init fetches the first page once", async () => {
    const { service, fetch } = make();
    const heard = vi.fn();
    service.on("loaded", heard);
    expect(await service.init()).toBe(true);
    expect(await service.init()).toBe(true);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(first(), service);
    expect(slugs(service.records)).toEqual(["e5", "d4"]);
    expect(service.rowCount).toBe(5);
    expect(service.pages).toBe(1);
    expect(service.more).toBe(true);
    expect(heard).toHaveBeenCalledExactlyOnceWith({
      id: "sermons",
      count: 2,
      rowCount: 5,
      more: true,
    });
  });

  it("has no more where the first page holds them all", async () => {
    const { service } = await loaded({ rows: sermons.slice(0, 2) });
    expect(service.more).toBe(false);
    const none = await loaded({ rows: [] });
    expect(none.service.pages).toBe(1);
    expect(none.service.more).toBe(false);
  });

  it("settles loading and emits when the fetch fails", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("down"));
    const { service } = make({ actions: { fetch } });
    const heard = vi.fn();
    service.on("loaded", heard);
    await expect(service.init()).rejects.toThrow("down");
    expect(service.loading).toBe(false);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("load replaces the records with no fetch, as the first page", () => {
    const { service, fetch } = make();
    service.load({ data: [sermon("z0", "Zulu")], rowCount: 9 });
    expect(fetch).not.toHaveBeenCalled();
    expect(slugs(service.records)).toEqual(["z0"]);
    expect(service.rowCount).toBe(9);
    expect(service.pages).toBe(1);
    expect(service.initialized).toBe(true);
  });
});

describe("loadMore", () => {
  it("adds the page after the records held, until there is none", async () => {
    const { service, fetch } = await loaded();
    const heard = vi.fn();
    service.on("appended", heard);
    await service.loadMore();
    expect(fetch).toHaveBeenLastCalledWith(
      first({ pagination: { pageIndex: 1, pageSize: 2 } }),
      service,
    );
    expect(slugs(service.records)).toEqual(["e5", "d4", "c3", "b2"]);
    expect(service.pages).toBe(2);
    expect(heard).toHaveBeenLastCalledWith({
      id: "sermons",
      count: 4,
      added: 2,
      rowCount: 5,
      more: true,
    });
    await service.loadMore();
    expect(slugs(service.records)).toEqual(["e5", "d4", "c3", "b2", "a1"]);
    expect(service.more).toBe(false);
    await service.loadMore();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("does nothing before the first fetch", async () => {
    const { service, fetch } = make();
    await service.loadMore();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("marks itself while the page is out, and asks for one at a time", async () => {
    const { service, fetch } = await loaded();
    const out = deferred<FetchResult<Sermon>>();
    fetch.mockImplementationOnce(() => out.promise);
    const done = service.loadMore();
    expect(service.appending).toBe(true);
    expect(service.loading).toBe(false);
    await service.loadMore();
    expect(fetch).toHaveBeenCalledTimes(2);
    out.resolve({ data: [sermon("c3", "Charlie")], rowCount: 5 });
    await done;
    expect(service.appending).toBe(false);
  });

  it("settles when the page fails, and keeps what it holds", async () => {
    const { service, fetch } = await loaded();
    fetch.mockRejectedValueOnce(new Error("down"));
    await expect(service.loadMore()).rejects.toThrow("down");
    expect(service.appending).toBe(false);
    expect(slugs(service.records)).toEqual(["e5", "d4"]);
    expect(service.pages).toBe(1);
  });

  it("leaves out a record it already holds, and still moves on a page", async () => {
    const { service, fetch } = await loaded();
    fetch.mockResolvedValueOnce({
      data: [sermon("d4", "Delta"), sermon("c3", "Charlie")],
      rowCount: 6,
    });
    await service.loadMore();
    expect(slugs(service.records)).toEqual(["e5", "d4", "c3"]);
    expect(service.rowCount).toBe(6);
    expect(service.pages).toBe(2);
  });

  it("drops a page that comes back after the records were fetched anew", async () => {
    const { service, fetch } = await loaded();
    const out = deferred<FetchResult<Sermon>>();
    fetch.mockImplementationOnce(() => out.promise);
    const done = service.loadMore();
    await service.fetch();
    expect(service.appending).toBe(false);
    out.resolve({ data: [sermon("stale", "Stale")], rowCount: 5 });
    await done;
    expect(slugs(service.records)).toEqual(["e5", "d4"]);
    expect(service.pages).toBe(1);
  });
});

describe("fetch", () => {
  it("starts over from the first page: the pages added after it are let go", async () => {
    const { service, fetch } = await loaded();
    await service.loadMore();
    await service.fetch();
    expect(fetch).toHaveBeenLastCalledWith(first(), service);
    expect(slugs(service.records)).toEqual(["e5", "d4"]);
    expect(service.pages).toBe(1);
    expect(service.more).toBe(true);
  });
});

describe("sorting", () => {
  it("sorts by a field from the first up, then the other way, from the first page", async () => {
    const { service, fetch } = await loaded();
    await service.loadMore();
    const heard = vi.fn();
    service.on("sorted", heard);
    service.sortBy("title");
    expect(heard).toHaveBeenLastCalledWith({
      id: "sermons",
      sortField: "title",
      sortDirection: "asc",
    });
    await vi.waitFor(() => expect(service.loading).toBe(false));
    expect(fetch).toHaveBeenLastCalledWith(
      first({ sorting: [{ id: "title", desc: false }] }),
      service,
    );
    expect(slugs(service.records)).toEqual(["a1", "b2"]);
    expect(service.pages).toBe(1);
    service.sortBy("title");
    await vi.waitFor(() => expect(service.loading).toBe(false));
    expect(service.sortDirection).toBe("desc");
    expect(slugs(service.records)).toEqual(["e5", "d4"]);
    service.sortBy("given_at");
    expect(service.sortField).toBe("given_at");
    expect(service.sortDirection).toBe("asc");
  });

  it("names a column's sort field, and says whether the records sort by it", () => {
    const { service } = make();
    const [title, , given] = columns;
    if (!title || !given) throw new Error("no columns");
    expect(service.sortFieldFor(title)).toBe("title");
    expect(service.sortFieldFor(given)).toBe("given_at");
    service.sortBy("given_at");
    expect(service.isSorted(given)).toBe(true);
    expect(service.isSorted(title)).toBe(false);
  });

  it("keeps the sort as a further page is asked for", async () => {
    const { service, fetch } = await loaded({
      config: { sort: { field: "title", direction: "desc" } },
    });
    await service.loadMore();
    expect(fetch).toHaveBeenLastCalledWith(
      first({
        pagination: { pageIndex: 1, pageSize: 2 },
        sorting: [{ id: "title", desc: true }],
      }),
      service,
    );
    expect(slugs(service.records)).toEqual(["e5", "d4", "c3", "b2"]);
  });
});

describe("the state container", () => {
  it("passes writes through the middleware and emits each change", async () => {
    const { service } = make({
      options: {
        set: { state: { records: (records) => records.slice(0, 1) } },
      },
    });
    const heard = vi.fn();
    service.on("change", heard);
    await service.init();
    expect(slugs(service.records)).toEqual(["e5"]);
    expect(heard.mock.calls.map(([change]) => change.field)).toEqual(
      expect.arrayContaining(["loading", "records", "rowCount", "pages"]),
    );
  });
});

describe("search", () => {
  it("has a field for each filterable column, as the column declares it", () => {
    const { service } = make({
      config: {
        columns: [
          ...columns,
          { key: "slug", label: "Cover", type: "image" },
          { key: "title", label: "Hidden", filterable: false },
        ],
      },
    });
    const { fields } = service.query.config;
    expect(Object.keys(fields)).toEqual(["title", "speaker", "given"]);
    expect(fields.speaker).toEqual({
      label: "Speaker",
      values: ["ada", "grace"],
    });
    expect(fields.given?.operators).toEqual(["on", "before", "after"]);
    expect(fields.given?.defaultOperator).toBe("on");
    // A date column that names no values suggests days.
    expect(fields.given?.values).toBeTypeOf("function");
  });

  it("a change to the clauses fetches anew with them, from the first page, and emits filtered", async () => {
    const { service, fetch } = await loaded();
    await service.loadMore();
    const heard = vi.fn();
    service.on("filtered", heard);
    service.query.add({ kind: "filter", key: "speaker", value: "grace" });
    await vi.waitFor(() => expect(service.loading).toBe(false));
    const filters = [{ key: "speaker", value: "grace" }];
    expect(fetch).toHaveBeenLastCalledWith(first({ filters }), service);
    expect(slugs(service.records)).toEqual(["d4", "b2"]);
    expect(service.rowCount).toBe(2);
    expect(service.pages).toBe(1);
    expect(service.more).toBe(false);
    expect(heard).toHaveBeenCalledExactlyOnceWith({
      id: "sermons",
      query: "",
      filters,
    });
  });

  it("starts from the config's clauses, and hands the fetch the free text", async () => {
    const { service, fetch } = await loaded({
      config: {
        initialClauses: [
          { kind: "literal", key: "text", value: "hope" },
          { kind: "filter", key: "speaker", value: "ada" },
        ],
      },
    });
    expect(fetch).toHaveBeenCalledWith(
      first({ query: "hope", filters: [{ key: "speaker", value: "ada" }] }),
      service,
    );
  });
});

describe("views", () => {
  const saved = {
    sortField: "title",
    sortDirection: "desc" as const,
    clauses: [{ kind: "filter" as const, key: "speaker", value: "grace" }],
    interval: 0,
  };

  it("snapshots the sort, the clauses, and the interval", () => {
    const { service } = make({ config: { sort: { field: "title" } } });
    expect(service.snapshot()).toEqual({
      sortField: "title",
      sortDirection: "asc",
      clauses: [],
      interval: 0,
    });
  });

  it("restores a snapshot in one fetch, from the first page, and emits", async () => {
    const { service, fetch } = await loaded();
    await service.loadMore();
    const heard = vi.fn();
    service.on("restored", heard);
    fetch.mockClear();
    service.restore(saved);
    await vi.waitFor(() => expect(service.loading).toBe(false));
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      first({
        sorting: [{ id: "title", desc: true }],
        filters: [{ key: "speaker", value: "grace" }],
      }),
      service,
    );
    expect(slugs(service.records)).toEqual(["d4", "b2"]);
    expect(heard).toHaveBeenCalledExactlyOnceWith({
      id: "sermons",
      snapshot: saved,
    });
  });

  it("fetches nothing before init", () => {
    const { service, fetch } = make();
    service.restore(saved);
    expect(fetch).not.toHaveBeenCalled();
    expect(service.snapshot()).toEqual(saved);
  });
});

describe("sync", () => {
  it("has no sync without a refresh", () => {
    expect(make().service.sync).toBe(undefined);
  });

  it("has a sync over the container with one, on the config's interval", () => {
    const { service, state } = make({
      config: { sync: { interval: 30_000 } },
      actions: { refresh: () => false },
    });
    expect(service.sync?.interval).toBe(30_000);
    expect(state.interval).toBe(30_000);
  });

  it("marks a fetch with the mark the result names", async () => {
    const fetch = vi.fn(async () => ({
      data: sermons.slice(0, 2),
      rowCount: 5,
      since: "v7",
    }));
    const { state } = await loaded({
      actions: { fetch, refresh: () => false },
    });
    expect(state.since).toBe("v7");
  });

  it("polls the refresh with the first page's params and the mark", async () => {
    const refresh = vi.fn(() => false);
    const { service, state } = await loaded({ actions: { refresh } });
    await service.loadMore();
    await service.sync?.poll();
    expect(refresh).toHaveBeenCalledExactlyOnceWith(
      { ...first(), since: state.since },
      service,
    );
    // Nothing changed: what was added stays.
    expect(service.pages).toBe(2);
  });

  it("lands what a refresh brings as the first page: the pages added after it are let go", async () => {
    const refresh = vi.fn(async () => ({
      data: [sermon("f6", "Foxtrot"), sermon("e5", "Echo")],
      rowCount: 6,
    }));
    const { service } = await loaded({ actions: { refresh } });
    await service.loadMore();
    await service.sync?.poll();
    expect(slugs(service.records)).toEqual(["f6", "e5"]);
    expect(service.rowCount).toBe(6);
    expect(service.pages).toBe(1);
    expect(service.loading).toBe(false);
  });

  it("fetches the first page again where the refresh says so", async () => {
    const { service, fetch } = await loaded({
      actions: { refresh: () => true },
    });
    await service.loadMore();
    await service.sync?.poll();
    expect(fetch).toHaveBeenLastCalledWith(first(), service);
    expect(slugs(service.records)).toEqual(["e5", "d4"]);
    expect(service.pages).toBe(1);
  });

  it("restores the interval of a snapshot through the sync", () => {
    const { service } = make({
      config: { sync: { intervals: [0, 5_000] } },
      actions: { refresh: () => false },
    });
    service.restore({ ...service.snapshot(), interval: 5_000 });
    expect(service.sync?.interval).toBe(5_000);
  });
});
