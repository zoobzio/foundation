// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a timeline would.
import { describe, expect, it, vi } from "vitest";
import {
  buildTimelineDataset,
  defineTimelineDataset,
  openTimelineDataset,
} from "../src/dataset";
import { TimelineService } from "../src/service";
import { createTimelineState } from "../src/state";
import type {
  DatasetBundle,
  DatasetDefinition,
  FetchParams,
} from "../src/types";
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

const definition: DatasetDefinition<Commit> = {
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
  overrides: Partial<DatasetDefinition<Commit>> = {},
): Promise<DatasetBundle<Commit>> => {
  const bundle = await buildTimelineDataset(
    defineTimelineDataset({ ...definition, ...overrides }),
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

describe("defineTimelineDataset", () => {
  it("marks the definition as a timeline's", () => {
    expect(defineTimelineDataset(definition).kind).toBe("timeline");
  });
});

describe("buildTimelineDataset", () => {
  it("hands the load the zone and the locale the dataset reads in", async () => {
    const load = vi.fn(loaded);
    await build({ load, timeZone: "Europe/Amsterdam", locale: "nl-NL" });
    expect(load).toHaveBeenCalledWith({
      timeZone: "Europe/Amsterdam",
      locale: "nl-NL",
    });
  });

  it("puts the records in the order the timeline runs", async () => {
    expect(shas((await build()).records)).toEqual([
      "e5",
      "d4",
      "c3",
      "b2",
      "a1",
    ]);
    expect(shas((await build({ order: "asc" })).records)).toEqual([
      "a1",
      "b2",
      "c3",
      "d4",
      "e5",
    ]);
  });

  it("keeps records of one time as they were loaded, and one of no time last", async () => {
    const load = () => [
      commit("none", "not a time"),
      commit("first", "2026-03-04T09:00:00Z"),
      commit("second", "2026-03-04T09:00:00Z"),
      commit("later", "2026-03-05T09:00:00Z"),
    ];
    expect(shas((await build({ load })).records)).toEqual([
      "later",
      "first",
      "second",
      "none",
    ]);
    expect(shas((await build({ load, order: "asc" })).records)).toEqual([
      "first",
      "second",
      "later",
      "none",
    ]);
  });

  it("holds the config, the stamp, and nothing of the functions", async () => {
    const bundle = await build({ group: "month", limit: 2 });
    expect(bundle.kind).toBe("timeline");
    expect(bundle.version).toBe(2);
    expect(bundle.built).toBe("2026-03-05T12:00:00Z");
    expect(bundle.config).toEqual({
      key: "sha",
      label: "message",
      group: "month",
      limit: 2,
    });
    expect(bundle.fields).toEqual({
      author: { label: "Author" },
      at: { label: "Made" },
    });
    expect(bundle.index.size).toBe(5);
    expect(bundle.index.fields.author?.values).toEqual(["ada", "grace"]);
  });

  it("rejects an operator the matcher has none of", async () => {
    await expect(
      build({
        fields: {
          author: { label: "Author", read: () => null, operators: ["over"] },
        },
      }),
    ).rejects.toThrow(/"author".*"over"/);
  });

  it("rejects where the load does", async () => {
    await expect(
      build({ load: () => Promise.reject(new Error("down")) }),
    ).rejects.toThrow("down");
  });
});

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
    const { config } = openTimelineDataset(await build({ limit: 2 }), {
      now: () => NOW,
    });
    expect(config.key).toBe("sha");
    expect(config.limit).toBe(2);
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
      openTimelineDataset({ ...bundle, kind: "calendar" as "timeline" }),
    ).toThrow(/Not a timeline dataset/);
    expect(() => openTimelineDataset({ ...bundle, version: 3 })).toThrow(
      /version 3/,
    );
  });

  it("serves any number of timelines, each its own", async () => {
    const dataset = openTimelineDataset(await build({ limit: 2 }));
    const make = (id: string) =>
      new TimelineService<Commit>(
        id,
        dataset.config,
        createTimelineState(dataset.config),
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
  });
});
