// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a calendar would.
import { describe, expect, it, vi } from "vitest";
import {
  buildCalendarDataset,
  defineCalendarDataset,
  openCalendarDataset,
} from "../src/dataset";
import { CalendarService } from "../src/service";
import { createCalendarState } from "../src/state";
import type {
  DatasetBundle,
  DatasetDefinition,
  DatasetField,
  Doc,
  FetchParams,
} from "../src/types";
import type { JSCalendar } from "../src";
import { event } from "./data";

const NOW = new Date("2026-03-04T12:00:00Z");

const MARCH = { start: "2026-03-01T00:00:00Z", end: "2026-04-01T00:00:00Z" };

const entries = (): JSCalendar.Entry[] => [
  event("standup", "2026-01-05T09:00:00", {
    title: "Standup",
    description: "Daily sync",
    categories: { Platform: true, Design: true },
    recurrenceRule: { frequency: "weekly" },
    priority: 1,
    updated: "2026-02-01T23:30:00Z",
  }),
  event("review", "2026-03-10T14:00:00", {
    title: "Désign review",
    categories: { Design: true },
    priority: 5,
    updated: "2026-02-10T08:00:00Z",
  }),
  event("launch", "2026-05-01T10:00:00", {
    title: "Launch",
    description: "Ship the platform",
    categories: { Platform: true },
    priority: 9,
    updated: "2026-03-01T08:00:00Z",
  }),
];

const fields: Record<string, DatasetField> = {
  team: {
    label: "Team",
    read: (entry) => Object.keys(entry.categories ?? {}),
    operators: ["is", "is not", "contains"],
    defaultOperator: "is",
  },
  priority: {
    label: "Priority",
    match: "number",
    read: (entry) => entry.priority,
    operators: ["is", "over", "under"],
  },
  updated: {
    label: "Updated",
    match: "date",
    read: (entry) => entry.updated,
    operators: ["on", "before", "after"],
  },
};

const build = async (
  overrides: Partial<Omit<DatasetDefinition<Doc>, "read">> = {},
): Promise<DatasetBundle> => {
  const bundle = await buildCalendarDataset(
    defineCalendarDataset({ load: entries, fields, ...overrides }),
    { now: () => NOW },
  );
  return JSON.parse(JSON.stringify(bundle));
};

const params = (overrides: Partial<FetchParams> = {}): FetchParams => ({
  range: MARCH,
  query: "",
  filters: [],
  ...overrides,
});

const uids = (found: JSCalendar.Entry[]) => found.map((entry) => entry.uid);

describe("defineCalendarDataset", () => {
  it("marks the definition as a calendar's, with the identity reader", () => {
    const dataset = defineCalendarDataset({ load: entries });
    expect(dataset.kind).toBe("calendar");
    const source = entries();
    expect(dataset.read(source, { timeZone: "UTC", locale: "en-US" })).toBe(
      source,
    );
  });

  it("keeps a reader of the consumer's own form", async () => {
    const dataset = defineCalendarDataset({
      load: () => ({ items: entries() }),
      read: (source: { items: JSCalendar.Entry[] }) => source.items,
    });
    const bundle = await buildCalendarDataset(dataset);
    expect(uids(bundle.entries)).toEqual(["standup", "review", "launch"]);
  });
});

describe("buildCalendarDataset", () => {
  it("hands the load the zone and the locale the dataset reads in", async () => {
    const load = vi.fn(entries);
    await build({ load, timeZone: "Europe/Amsterdam", locale: "nl-NL" });
    expect(load).toHaveBeenCalledWith({
      timeZone: "Europe/Amsterdam",
      locale: "nl-NL",
    });
  });

  it("holds the config, the stamp, and nothing of the functions", async () => {
    const bundle = await build({ timeZone: "Europe/Amsterdam", view: "week" });
    expect(bundle.kind).toBe("calendar");
    expect(bundle.version).toBe(1);
    expect(bundle.built).toBe("2026-03-04T12:00:00Z");
    expect(bundle.config).toEqual({
      timeZone: "Europe/Amsterdam",
      view: "week",
    });
    expect(bundle.fields.team).toEqual({ label: "Team" });
    expect(JSON.parse(JSON.stringify(bundle))).toEqual(bundle);
  });

  it("indexes each field off each entry, by its matcher", async () => {
    const { index } = await build({ timeZone: "Europe/Amsterdam" });
    expect(index.size).toBe(3);
    expect(index.fields.team).toEqual({
      match: "text",
      operators: ["is", "is not", "contains"],
      defaultOperator: "is",
      values: ["Design", "Platform"],
      rows: [[1, 0], [0], [1]],
    });
    expect(index.fields.priority?.values).toEqual([1, 5, 9]);
    // An instant is the day it is in the dataset's zone.
    expect(index.fields.updated?.values).toEqual([
      "2026-02-02",
      "2026-02-10",
      "2026-03-01",
    ]);
  });

  it("indexes the words of each entry, and spans the ones that do not recur", async () => {
    const bundle = await build();
    expect(bundle.index.engine).not.toBeNull();
    expect((await build({ search: false })).index.engine).toBeNull();
    expect(bundle.spans).toEqual([
      null,
      ["2026-03-10T14:00:00Z", "2026-03-10T15:00:00Z"],
      ["2026-05-01T10:00:00Z", "2026-05-01T11:00:00Z"],
    ]);
  });

  it("suggests what a field is told to, or nothing", async () => {
    const bundle = await build({
      fields: {
        team: { ...fields.team!, values: ["Design"] },
        free: { label: "Free", read: (entry) => entry.title, values: false },
      },
    });
    expect(bundle.fields.team?.values).toEqual(["Design"]);
    expect(bundle.fields.free).toEqual({ label: "Free", free: true });
    const { config } = openCalendarDataset(bundle);
    expect(config.fields?.team?.values).toEqual(["Design"]);
    expect(config.fields?.free?.values).toBeUndefined();
  });

  it("rejects an operator the matcher has none of", async () => {
    await expect(
      build({
        fields: {
          team: { label: "Team", read: () => null, operators: ["over"] },
        },
      }),
    ).rejects.toThrow(/"team".*"over"/);
  });

  it("rejects a default operator the field does not offer", async () => {
    await expect(
      build({
        fields: {
          team: {
            label: "Team",
            read: () => null,
            operators: ["is"],
            defaultOperator: "contains",
          },
        },
      }),
    ).rejects.toThrow(/"team".*"contains"/);
  });

  it("rejects where the load does", async () => {
    await expect(
      build({ load: () => Promise.reject(new Error("down")) }),
    ).rejects.toThrow("down");
  });
});

describe("openCalendarDataset", () => {
  it("answers with the recurring entries whole and the rest inside the range", async () => {
    const { search } = openCalendarDataset(await build());
    expect(uids(search(params()))).toEqual(["standup", "review"]);
    expect(
      uids(
        search(
          params({
            range: {
              start: "2026-05-01T00:00:00Z",
              end: "2026-06-01T00:00:00Z",
            },
          }),
        ),
      ),
    ).toEqual(["standup", "launch"]);
  });

  it("keeps an entry that reaches into the range", async () => {
    const { search } = openCalendarDataset(
      await build({
        load: () => [
          event("trip", "2026-02-27T00:00:00", { duration: "P3D" }),
          event("gone", "2026-02-20T00:00:00", { duration: "P1D" }),
        ],
        fields: {},
      }),
    );
    expect(uids(search(params()))).toEqual(["trip"]);
  });

  it("looks for every term of the free text, case and accents aside", async () => {
    const { search } = openCalendarDataset(await build());
    const year = { start: "2026-01-01T00:00:00Z", end: "2027-01-01T00:00:00Z" };
    const find = (query: string) =>
      uids(search(params({ range: year, query })));
    expect(find("DESIGN")).toEqual(["review"]);
    expect(find("platform ship")).toEqual(["launch"]);
    expect(find("sync  ")).toEqual(["standup"]);
    expect(find("ship standup")).toEqual([]);
  });

  it("leaves stop words out of what is asked, unless told not to", async () => {
    const year = { start: "2026-01-01T00:00:00Z", end: "2027-01-01T00:00:00Z" };
    const find = async (query: string, stopWords?: false) =>
      uids(
        openCalendarDataset(
          await build({ ...(stopWords === false && { stopWords }) }),
        ).search(params({ range: year, query })),
      );
    expect(await find("ship the platform")).toEqual(["launch"]);
    expect(await find("the standup")).toEqual(["standup"]);
    // Asked for as a word, `the` is in none of the standup's.
    expect(await find("the standup", false)).toEqual([]);
  });

  it("looks in the words the definition names", async () => {
    const { search } = openCalendarDataset(
      await build({ search: (entry) => Object.keys(entry.categories ?? {}) }),
    );
    expect(uids(search(params({ query: "platform" })))).toEqual(["standup"]);
    expect(uids(search(params({ query: "review" })))).toEqual([]);
  });

  describe("filters", () => {
    const year = { start: "2026-01-01T00:00:00Z", end: "2027-01-01T00:00:00Z" };
    const filter = async (key: string, value: string, op?: string) => {
      const { search } = openCalendarDataset(await build());
      return uids(
        search(
          params({
            range: year,
            filters: [{ key, value, ...(op && { op }) }],
          }),
        ),
      );
    };

    it("matches text by any of an entry's values", async () => {
      expect(await filter("team", "design")).toEqual(["standup", "review"]);
      expect(await filter("team", "Design", "is not")).toEqual(["launch"]);
      expect(await filter("team", "plat", "contains")).toEqual([
        "standup",
        "launch",
      ]);
    });

    it("matches numbers", async () => {
      expect(await filter("priority", "5")).toEqual(["review"]);
      expect(await filter("priority", "4", "over")).toEqual([
        "review",
        "launch",
      ]);
      expect(await filter("priority", "5", "under")).toEqual(["standup"]);
      expect(await filter("priority", "high", "over")).toEqual([]);
    });

    it("matches days", async () => {
      expect(await filter("updated", "2026-02-10", "on")).toEqual(["review"]);
      expect(await filter("updated", "2026-02-10", "before")).toEqual([
        "standup",
      ]);
      expect(await filter("updated", "2026-02-10", "after")).toEqual([
        "launch",
      ]);
      expect(await filter("updated", "February", "on")).toEqual([]);
    });

    it("passes every filter, and nothing for one it cannot read", async () => {
      const { search } = openCalendarDataset(await build());
      const find = (filters: FetchParams["filters"]) =>
        uids(search(params({ range: year, filters })));
      expect(
        find([
          { key: "team", value: "Platform" },
          { key: "priority", op: "over", value: "4" },
        ]),
      ).toEqual(["launch"]);
      expect(find([{ key: "owner", value: "Ada" }])).toEqual([]);
      expect(find([{ key: "team", op: "over", value: "1" }])).toEqual([]);
    });
  });

  it("gives the query its fields, and days to a date field", async () => {
    const { config } = openCalendarDataset(await build(), { now: () => NOW });
    expect(config.searchable).toBe(true);
    expect(config.literals).toBeUndefined();
    expect(config.fields?.team).toEqual({
      label: "Team",
      operators: ["is", "is not", "contains"],
      defaultOperator: "is",
      values: ["Design", "Platform"],
    });
    expect(config.fields?.priority?.values).toBeUndefined();
    expect(config.fields?.updated?.values).toBeTypeOf("function");
  });

  it("has no free text where the dataset has none", async () => {
    const dataset = openCalendarDataset(await build({ search: false }));
    expect(dataset.config.literals).toEqual({});
    expect(dataset.search(params({ query: "standup" }))).toEqual([]);
    const bare = openCalendarDataset(
      await build({ search: false, fields: {} }),
    );
    expect(bare.config.searchable).toBe(false);
    expect(bare.config.fields).toBeUndefined();
  });

  it("does not open another kind, or another version", async () => {
    const bundle = await build();
    expect(() =>
      openCalendarDataset({ ...bundle, kind: "table" as "calendar" }),
    ).toThrow(/Not a calendar dataset/);
    expect(() => openCalendarDataset({ ...bundle, version: 2 })).toThrow(
      /version 2/,
    );
  });

  it("serves any number of calendars, each its own", async () => {
    const dataset = openCalendarDataset(await build({ timeZone: "UTC" }));
    const make = (id: string) => {
      const config = { ...dataset.config, view: "month" as const };
      return new CalendarService(
        id,
        config,
        createCalendarState(config, () => NOW),
        { ...dataset.actions, now: () => NOW },
      );
    };
    const one = make("one");
    const two = make("two");
    await Promise.all([one.init(), two.init()]);

    two.query.add({ kind: "filter", key: "team", value: "Platform" });
    await vi.waitFor(() => expect(uids(two.entries)).toEqual(["standup"]));

    expect(uids(one.entries)).toEqual(["standup", "review"]);
    expect(one.occurrences.map((found) => found.key)).toContain("review");
    expect(two.occurrences.every((found) => found.uid === "standup")).toBe(
      true,
    );
  });
});
