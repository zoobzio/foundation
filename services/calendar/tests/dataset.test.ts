// A dataset is built once and opened in a browser: every test builds one
// from a definition, sends it through JSON as a served file is, and asks
// the opened dataset what a calendar would.
import { describe, expect, it, vi } from "vitest";
import { buildSeriesDataset, defineSeriesDataset } from "@zoobzio/dataset";
import type { Field, SeriesBundle, SeriesDefinition } from "@zoobzio/dataset";
import { DatasetService, createDatasetState, headOf } from "@zoobzio/dataset";
import { openCalendarDataset, openCalendarHead } from "../src/dataset";
import { CalendarService } from "../src/service";
import { createCalendarState } from "../src/state";
import type { FetchParams } from "../src/types";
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

const fields: Record<string, Field<JSCalendar.Entry>> = {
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

// A series of entries: each record is read by what an entry calls it.
const build = async (
  overrides: Partial<SeriesDefinition<JSCalendar.Entry>> = {},
): Promise<SeriesBundle<JSCalendar.Entry>> => {
  const bundle = await buildSeriesDataset(
    defineSeriesDataset<JSCalendar.Entry>({
      load: entries,
      key: "uid",
      at: "start",
      label: "title",
      search: (entry) => [entry.title, entry.description],
      fields,
      ...overrides,
    }),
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
      openCalendarDataset({ ...bundle, kind: "records" as "series" }),
    ).toThrow(/Not a series dataset/);
    expect(() => openCalendarDataset({ ...bundle, version: 3 })).toThrow(
      /version 3/,
    );
  });

  it("makes an event of a record that is no entry, by what the series reads of it", async () => {
    type Shift = { id: number; who: string; from: unknown; to?: string };
    const shifts: Shift[] = [
      {
        id: 1,
        who: "Ada",
        from: "2026-03-10T09:00:00Z",
        to: "2026-03-10T17:30:00Z",
      },
      { id: 2, who: "Grace", from: "2026-03-12" },
      { id: 3, who: "Alan", from: "2026-03-14T08:00:00" },
      { id: 4, who: "Nobody", from: "whenever" },
    ];
    const bundle: SeriesBundle<Shift> = JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Shift>({
            load: () => shifts,
            at: "from",
            end: "to",
            label: "who",
            timeZone: "Europe/Amsterdam",
          }),
          { now: () => NOW },
        ),
      ),
    );
    const { search, config } = openCalendarDataset(bundle);
    expect(config.timeZone).toBe("Europe/Amsterdam");
    expect(search(params())).toEqual([
      {
        "@type": "Event",
        uid: "1",
        updated: "2026-03-04T12:00:00Z",
        // 09:00 UTC, as Amsterdam reads it.
        start: "2026-03-10T10:00:00",
        timeZone: "Europe/Amsterdam",
        title: "Ada",
        duration: "PT8H30M",
      },
      {
        "@type": "Event",
        uid: "2",
        updated: "2026-03-04T12:00:00Z",
        start: "2026-03-12T00:00:00",
        timeZone: "Europe/Amsterdam",
        title: "Grace",
        showWithoutTime: true,
      },
      {
        "@type": "Event",
        uid: "3",
        updated: "2026-03-04T12:00:00Z",
        start: "2026-03-14T08:00:00",
        timeZone: "Europe/Amsterdam",
        title: "Alan",
      },
    ]);
    expect(uids(search(params({ query: "grace" })))).toEqual(["2"]);
  });

  it("reads the dataset service it is handed, as any other reader of the series does", async () => {
    const first = openCalendarDataset(await build());
    const second = openCalendarDataset(first.dataset);
    expect(second.dataset).toBe(first.dataset);
    expect(uids(second.search(params()))).toEqual(["standup", "review"]);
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

  it("answers where an occurrence leads, off the property the series names", async () => {
    type Linked = JSCalendar.Event & { url?: string };
    const bundle: SeriesBundle<Linked> = JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Linked>({
            load: () => [
              {
                ...event("standup", "2026-03-02T09:00:00", {
                  recurrenceRule: { frequency: "weekly" },
                }),
                url: "/events/standup",
              },
              event("review", "2026-03-10T14:00:00"),
              { ...event("empty", "2026-03-11T14:00:00"), url: "" },
            ],
            key: "uid",
            at: "start",
            link: "url",
          }),
          { now: () => NOW },
        ),
      ),
    );
    const dataset = openCalendarDataset(bundle);
    const calendar = new CalendarService(
      "linked",
      dataset.config,
      createCalendarState(dataset.config, () => NOW),
      { ...dataset.actions, now: () => NOW },
    );
    await calendar.init();
    const led = (uid: string) =>
      calendar.occurrences
        .filter((found) => found.uid === uid)
        .map((found) => dataset.config.link?.(found));
    // Every occurrence of a recurring entry leads where its record does.
    expect(led("standup").length).toBeGreaterThan(1);
    expect(new Set(led("standup"))).toEqual(new Set(["/events/standup"]));
    expect(led("review")).toEqual([undefined]);
    expect(led("empty")).toEqual([undefined]);
  });

  it("makes no link where the series names none, and links a record that is no entry", async () => {
    expect(openCalendarDataset(await build()).config.link).toBeUndefined();
    type Shift = { id: number; from: string; page: string };
    const bundle: SeriesBundle<Shift> = JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Shift>({
            load: () => [{ id: 7, from: "2026-03-10", page: "/shifts/7" }],
            at: "from",
            link: "page",
          }),
          { now: () => NOW },
        ),
      ),
    );
    const dataset = openCalendarDataset(bundle);
    const calendar = new CalendarService(
      "shifts",
      dataset.config,
      createCalendarState(dataset.config, () => NOW),
      { ...dataset.actions, now: () => NOW },
    );
    await calendar.init();
    expect(
      calendar.occurrences.map((found) => dataset.config.link?.(found)),
    ).toEqual(["/shifts/7"]);
  });
});

describe("openCalendarHead", () => {
  const make = async () => {
    const bundle = await build();
    const head = JSON.parse(JSON.stringify(headOf(bundle)));
    const fetch = vi.fn(async () => bundle);
    const dataset = new DatasetService<SeriesBundle<JSCalendar.Entry>>(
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
    const { config } = openCalendarHead<JSCalendar.Entry>(head, dataset);
    expect(fetch).not.toHaveBeenCalled();
    const open = openCalendarDataset(bundle).config;
    expect(Object.keys(plain(config)).sort()).toEqual(
      Object.keys(plain(open)).sort(),
    );
  });

  it("loads the dataset by the first fetch, and answers as an open one", async () => {
    const { bundle, head, fetch, dataset } = await make();
    const { actions } = openCalendarHead<JSCalendar.Entry>(head, dataset);
    const found = await actions.fetch(params(), undefined as never);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(found).toEqual(openCalendarDataset(bundle).search(params()));
    await actions.fetch(params(), undefined as never);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("leads where a record does by what the entry made of it holds", async () => {
    type Service = { id: string; when: string; name: string; url: string };
    const bundle: SeriesBundle<Service> = JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Service>({
            load: () => [
              {
                id: "s1",
                when: "2026-03-08T10:00:00Z",
                name: "Morning service",
                url: "/services/s1",
              },
            ],
            key: "id",
            at: "when",
            label: "name",
            link: "url",
          }),
          { now: () => NOW },
        ),
      ),
    );
    const dataset = new DatasetService<SeriesBundle<Service>>(
      "services",
      { kind: "series", version: bundle.version },
      createDatasetState(),
      { fetch: async () => bundle },
    );
    const { config, actions } = openCalendarHead<Service>(
      JSON.parse(JSON.stringify(headOf(bundle))),
      dataset,
    );
    const [entry] = await actions.fetch(params(), undefined as never);
    expect(entry).toMatchObject({ uid: "s1", url: "/services/s1" });
    // The entry as a page built ahead hands it on: through JSON, to a
    // calendar that has read no record.
    const fresh = openCalendarHead<Service>(
      JSON.parse(JSON.stringify(headOf(bundle))),
      dataset,
    );
    const handed = JSON.parse(JSON.stringify(entry));
    expect(fresh.config.link?.({ uid: "s1", entry: handed } as never)).toBe(
      "/services/s1",
    );
    expect(config.link?.({ uid: "s1", entry: handed } as never)).toBe(
      "/services/s1",
    );
  });
});
