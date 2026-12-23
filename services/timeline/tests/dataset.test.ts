// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a timeline would.
import { describe, expect, it, vi } from "vitest";
import { buildSeriesDataset, defineSeriesDataset } from "@zoobzio/dataset";
import type { SeriesBundle, SeriesDefinition } from "@zoobzio/dataset";
import { DatasetService, createDatasetState, headOf } from "@zoobzio/dataset";
import { openTimelineDataset, openTimelineHead } from "../src/dataset";
import { TimelineService } from "../src/service";
import { createTimelineState } from "../src/state";
import type { Config, FetchParams } from "../src/types";
import type { Commit } from "./data";
import { commit } from "./data";

const NOW = new Date("2026-03-05T12:00:00Z");

/** Commits as a backend hands them over: in no order. */
const loaded = (): Commit[] => [
  commit("b2", "2026-03-03T08:00:00Z", { message: "Fix the loader" }),
  commit("e5", "2026-03-04T16:00:00Z", {
    message: "Add saved views",
    author: "grace",
  }),
  commit("a1", "2026-02-27T12:00:00Z", { message: "Tidy the changelog" }),
  commit("d4", "2026-03-04T09:00:00Z", { message: "Fix a stale cursor" }),
  commit("c3", "2026-03-03T23:30:00Z", {
    message: "Document the loader",
    author: "grace",
  }),
];

const definition: SeriesDefinition<Commit> = {
  load: loaded,
  key: "sha",
  label: "message",
  fields: {
    author: { label: "Author", read: (held) => held.author },
    at: {
      label: "Made",
      match: "date",
      read: (held) => held.at,
      operators: ["on", "before", "after"],
    },
  },
};

const build = async (
  overrides: Partial<SeriesDefinition<Commit>> = {},
): Promise<SeriesBundle<Commit>> => {
  const bundle = await buildSeriesDataset(
    defineSeriesDataset({ ...definition, ...overrides }),
    { now: () => NOW },
  );
  return JSON.parse(JSON.stringify(bundle));
};

const params = (overrides: Partial<FetchParams> = {}): FetchParams => ({
  cursor: null,
  limit: 30,
  query: "",
  filters: [],
  ...overrides,
});

const shas = (records: Commit[]) => records.map((held) => held.sha);

describe("openTimelineDataset", () => {
  it("answers a batch at a time, the cursor how many came before", async () => {
    const { search } = openTimelineDataset(await build());
    const first = search(params({ limit: 2 }));
    expect(shas(first.data)).toEqual(["e5", "d4"]);
    expect(first.cursor).toBe("2");
    const second = search(params({ limit: 2, cursor: first.cursor ?? null }));
    expect(shas(second.data)).toEqual(["c3", "b2"]);
    expect(second.cursor).toBe("4");
    const last = search(params({ limit: 2, cursor: second.cursor ?? null }));
    expect(shas(last.data)).toEqual(["a1"]);
    expect(last.cursor).toBeNull();
  });

  it("runs the earliest first where it is told to, a record of no time last either way", async () => {
    const load = () => [
      commit("none", "not a time"),
      commit("first", "2026-03-04T09:00:00Z"),
      commit("second", "2026-03-04T09:00:00Z"),
      commit("later", "2026-03-05T09:00:00Z"),
    ];
    const { search } = openTimelineDataset(await build({ load }));
    expect(shas(search(params()).data)).toEqual([
      "later",
      "second",
      "first",
      "none",
    ]);
    expect(shas(search(params(), "asc").data)).toEqual([
      "first",
      "second",
      "later",
      "none",
    ]);
    expect(shas(search(params({ limit: 2, cursor: "2" }), "asc").data)).toEqual(
      ["later", "none"],
    );
  });

  it("has no batch after one that reaches the end", async () => {
    const { search } = openTimelineDataset(await build());
    expect(search(params({ limit: 5 })).cursor).toBeNull();
    expect(search(params({ limit: 2, cursor: "9" }))).toEqual({
      data: [],
      cursor: null,
    });
  });

  it("looks for the free text in a record's name, in the timeline's order", async () => {
    const { search } = openTimelineDataset(await build());
    expect(shas(search(params({ query: "loader" })).data)).toEqual([
      "c3",
      "b2",
    ]);
    expect(shas(search(params({ query: "fix the" })).data)).toEqual([
      "d4",
      "b2",
    ]);
    expect(shas(search(params({ query: "cursr" })).data)).toEqual(["d4"]);
    expect(search(params({ query: "rebase" })).data).toEqual([]);
  });

  it("looks in the words the definition names, or none", async () => {
    const named = openTimelineDataset(
      await build({ search: (held) => [held.message, held.author] }),
    );
    expect(shas(named.search(params({ query: "grace" })).data)).toEqual([
      "e5",
      "c3",
    ]);
    const none = openTimelineDataset(await build({ search: false }));
    expect(none.config.literals).toEqual({});
    expect(none.search(params({ query: "loader" })).data).toEqual([]);
  });

  it("passes every filter, a batch at a time", async () => {
    const { search } = openTimelineDataset(
      await build({ timeZone: "Europe/Amsterdam" }),
    );
    const filters = [{ key: "author", value: "ada" }];
    const first = search(params({ filters, limit: 2 }));
    expect(shas(first.data)).toEqual(["d4", "b2"]);
    expect(
      shas(
        search(params({ filters, limit: 2, cursor: first.cursor ?? null }))
          .data,
      ),
    ).toEqual(["a1"]);
    // 23:30 UTC is the next day in Amsterdam.
    expect(
      shas(
        search(
          params({ filters: [{ key: "at", op: "on", value: "2026-03-04" }] }),
        ).data,
      ),
    ).toEqual(["e5", "d4", "c3"]);
    expect(
      search(params({ filters: [{ key: "gone", value: "x" }] })).data,
    ).toEqual([]);
  });

  it("gives the query its fields, and days to a date field", async () => {
    const { config } = openTimelineDataset(await build(), {
      now: () => NOW,
    });
    expect(config.key).toBe("sha");
    expect(config.label).toBe("message");
    expect(config).not.toHaveProperty("limit");
    expect(config.searchable).toBe(true);
    expect(config.fields?.author).toEqual({
      label: "Author",
      values: ["ada", "grace"],
    });
    expect(config.fields?.at?.operators).toEqual(["on", "before", "after"]);
    expect(config.fields?.at?.values).toBeTypeOf("function");
  });

  it("does not open another kind, or another version", async () => {
    const bundle = await build();
    expect(() =>
      openTimelineDataset({ ...bundle, kind: "records" as "series" }),
    ).toThrow(/Not a series dataset/);
    expect(() => openTimelineDataset({ ...bundle, version: 3 })).toThrow(
      /version 3/,
    );
  });

  it("serves any number of timelines, each its own", async () => {
    const dataset = openTimelineDataset(await build());
    // The size of a batch is the timeline's, laid over the dataset's.
    const config: Config<Commit> = { ...dataset.config, limit: 2 };
    const make = (id: string, order?: "asc") =>
      new TimelineService<Commit>(
        id,
        { ...config, ...(order && { order }) },
        createTimelineState(config),
        { ...dataset.actions, now: () => NOW },
      );
    const one = make("one");
    const two = make("two");
    await Promise.all([one.init(), two.init()]);
    expect(shas(one.records)).toEqual(["e5", "d4"]);

    two.query.add({ kind: "filter", key: "author", value: "grace" });
    await vi.waitFor(() => expect(shas(two.records)).toEqual(["e5", "c3"]));
    expect(two.more).toBe(false);

    // One reads on from where it stood, whatever the other asked since.
    await one.loadMore();
    await one.loadMore();
    expect(shas(one.records)).toEqual(["e5", "d4", "c3", "b2", "a1"]);
    expect(one.more).toBe(false);
    expect(one.groups.map((group) => group.key)).toEqual([
      "2026-03-04",
      "2026-03-03",
      "2026-02-27",
    ]);

    // And a third runs the same records the other way.
    const up = make("up", "asc");
    await up.init();
    expect(shas(up.records)).toEqual(["a1", "b2"]);
  });

  it("answers where a record leads, off the property the series names", async () => {
    expect(openTimelineDataset(await build()).config.link).toBeUndefined();
    type Post = { slug: string; at: string; url?: string | number };
    const bundle: SeriesBundle<Post> = JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Post>({
            load: () => [
              { slug: "a", at: "2026-03-01T09:00:00Z", url: "/news/a" },
              { slug: "b", at: "2026-03-02T09:00:00Z" },
              { slug: "c", at: "2026-03-03T09:00:00Z", url: "" },
              { slug: "d", at: "2026-03-04T09:00:00Z", url: 4 },
            ],
            key: "slug",
            link: "url",
          }),
          { now: () => NOW },
        ),
      ),
    );
    const { config } = openTimelineDataset(bundle);
    expect(bundle.records.map((record) => config.link?.(record))).toEqual([
      "/news/a",
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe("openTimelineHead", () => {
  const make = async () => {
    const bundle = await build();
    const head = JSON.parse(JSON.stringify(headOf(bundle)));
    const fetch = vi.fn(async () => bundle);
    const dataset = new DatasetService<SeriesBundle<Commit>>(
      "held",
      { kind: "series", version: bundle.version },
      createDatasetState(),
      { fetch },
    );
    return { bundle, head, fetch, dataset };
  };

  /** A config as plain data: what of it is not a function. */
  const plain = (config: unknown) => JSON.parse(JSON.stringify(config));

  it("reads its config with nothing loaded", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { config } = openTimelineHead<Commit>(head, dataset);
    expect(fetch).not.toHaveBeenCalled();
    const open = openTimelineDataset(bundle).config;
    expect(Object.keys(plain(config)).sort()).toEqual(
      Object.keys(plain(open)).sort(),
    );
  });

  it("loads the dataset by the first fetch, and answers as an open one", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { actions } = openTimelineHead<Commit>(head, dataset);
    const found = await actions.fetch(params(), { order: "asc" } as never);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(found).toEqual(openTimelineDataset(bundle).search(params(), "asc"));
    await actions.fetch(params(), { order: "asc" } as never);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
