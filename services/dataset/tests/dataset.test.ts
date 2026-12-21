// A dataset is built once and opened in a browser: the tests build one
// over a few records, send it through JSON as a served file is, and read
// the index and the query's config off the open one.
import { describe, expect, it } from "vitest";
import { buildDataset } from "../src/build";
import { openDataset } from "../src/open";
import { DATASET_PATH } from "../src/constants";
import type { Bundle, Searching } from "../src/types";

type Settings = { title: string };
type Built = Bundle<"talks", Talk, Settings>;

type Talk = { title: string; speaker: string; minutes: number; given: string };

const NOW = new Date("2026-03-05T12:00:00.250Z");

const talks: Talk[] = [
  { title: "Be still", speaker: "Grace", minutes: 30, given: "2026-03-01" },
  { title: "Salt and light", speaker: "Ada", minutes: 45, given: "2026-03-08" },
];

const searching: Searching<Talk> = {
  fields: {
    speaker: { label: "Speaker", read: (talk) => talk.speaker },
    minutes: {
      label: "Minutes",
      match: "number",
      read: (talk) => talk.minutes,
      operators: ["over", "under"],
      defaultOperator: "over",
    },
    given: { label: "Given", match: "date", read: (talk) => talk.given },
    series: { label: "Series", read: () => null, values: ["Lent", "Advent"] },
    note: { label: "Note", read: () => null, values: false },
  },
};

const build = (overrides: Searching<Talk> = {}): Built =>
  JSON.parse(
    JSON.stringify(
      buildDataset(
        talks,
        { ...searching, ...overrides },
        {
          kind: "talks",
          version: 3,
          words: (talk) => talk.title,
          timeZone: "UTC",
          locale: "en-US",
          config: { title: "Talks" },
          now: () => NOW,
        },
      ),
    ),
  );

const open = (bundle: Built = build()) =>
  openDataset(bundle, { kind: "talks", version: 3 }, { now: () => NOW });

describe("buildDataset", () => {
  it("is stamped with its kind, its version, and when it was built", () => {
    const bundle = build();
    expect(bundle.kind).toBe("talks");
    expect(bundle.version).toBe(3);
    expect(bundle.built).toBe("2026-03-05T12:00:00Z");
  });

  it("holds the records, the service's config, and the zone and the locale they were indexed in", () => {
    const bundle = build();
    expect(bundle.records).toEqual(talks);
    expect(bundle.config).toEqual({ title: "Talks" });
    expect(bundle.index.timeZone).toBe("UTC");
    expect(bundle.index.locale).toBe("en-US");
  });

  it("keeps what the query calls each field, and what was said of its values", () => {
    expect(build().fields).toEqual({
      speaker: { label: "Speaker" },
      minutes: { label: "Minutes" },
      given: { label: "Given" },
      series: { label: "Series", values: ["Lent", "Advent"] },
      note: { label: "Note", free: true },
    });
  });

  it("indexes the records by the fields, and by the words the service names", () => {
    const { index } = build();
    expect(index.size).toBe(2);
    expect(index.fields.speaker?.values).toEqual(["Ada", "Grace"]);
    expect(index.fields.minutes?.operators).toEqual(["over", "under"]);
    expect(open().index.search({ text: "salt" })).toEqual([1]);
  });

  it("indexes the words the definition names, or none", () => {
    const named = open(build({ search: (talk) => talk.speaker }));
    expect(named.index.search({ text: "grace" })).toEqual([0]);
    expect(named.index.search({ text: "salt" })).toEqual([]);
    expect(build({ search: false }).index.engine).toBeNull();
  });

  it("leaves out the stop words the definition names", () => {
    expect(build().index.stops).toContain("and");
    expect(build({ stopWords: false }).index.stops).toEqual([]);
    expect(build({ stopWords: ["Salt"] }).index.stops).toEqual(["salt"]);
  });

  it("has no field where the definition names none", () => {
    const bundle = build({ fields: {} });
    expect(bundle.fields).toEqual({});
    expect(bundle.index.fields).toEqual({});
  });

  it("throws for an operator the matcher has none of", () => {
    expect(() =>
      build({
        fields: {
          speaker: { label: "Speaker", read: () => null, operators: ["over"] },
        },
      }),
    ).toThrow(/"speaker".*"over"/);
  });
});

describe("openDataset", () => {
  it("gives the query each field, with the operators the index holds", () => {
    const { query } = open();
    expect(query.searchable).toBe(true);
    expect(query.literals).toBeUndefined();
    expect(query.fields?.minutes).toEqual({
      label: "Minutes",
      operators: ["over", "under"],
      defaultOperator: "over",
    });
  });

  it("suggests the values held for text, days for a date, and what the definition said", () => {
    const { query } = open();
    expect(query.fields?.speaker?.values).toEqual(["Ada", "Grace"]);
    expect(query.fields?.given?.values).toBeTypeOf("function");
    expect(query.fields?.series?.values).toEqual(["Lent", "Advent"]);
    expect(query.fields?.note).toEqual({ label: "Note" });
    expect(query.fields?.minutes?.values).toBeUndefined();
  });

  it("suggests days for a datetime, as for a date", () => {
    const { query, index } = open(
      build({
        fields: {
          aired: {
            label: "Aired",
            match: "datetime",
            read: (talk) => `${talk.given}T19:00:00Z`,
          },
        },
      }),
    );
    expect(query.fields?.aired?.values).toBeTypeOf("function");
    expect(index.search({}, { key: "aired", direction: "desc" })).toEqual([
      1, 0,
    ]);
  });

  it("answers a search from the index", () => {
    const { index } = open();
    expect(
      index.search({ filters: [{ key: "minutes", op: "over", value: "40" }] }),
    ).toEqual([1]);
  });

  it("takes no literal where the dataset holds no words", () => {
    const { query } = open(build({ search: false }));
    expect(query.literals).toEqual({});
    expect(query.searchable).toBe(true);
  });

  it("has nothing to search by with no words and no field", () => {
    expect(open(build({ search: false, fields: {} })).query).toEqual({
      literals: {},
      searchable: false,
    });
  });

  it("does not open another kind, or another version", () => {
    expect(() => open({ ...build(), kind: "calendar" as "talks" })).toThrow(
      "Not a talks dataset: calendar",
    );
    expect(() => open({ ...build(), version: 2 })).toThrow(
      /talks dataset of version 2 is not read: rebuild it for version 3/,
    );
  });
});

describe("a dataset with a path", () => {
  const filed = (path: Searching<Talk>["path"]) => build({ path });
  const under = (bundle: Built, value: string) =>
    open(bundle).index.search({
      filters: [{ key: DATASET_PATH, op: "under", value }],
    });

  it("is indexed by it, and tells the query nothing of it without a label", () => {
    const bundle = filed((talk) => ["talks", talk.speaker]);
    expect(bundle.fields[DATASET_PATH]).toBeUndefined();
    expect(bundle.index.fields[DATASET_PATH]?.match).toBe("path");

    const { index, query } = open(bundle);
    expect(query.fields?.[DATASET_PATH]).toBeUndefined();
    expect(under(bundle, "talks")).toEqual([0, 1]);
    expect(under(bundle, "talks/Ada")).toEqual([1]);
    expect(index.branch(DATASET_PATH, "talks", index.search())).toEqual({
      records: [],
      folders: [
        { key: "Ada", path: "talks/Ada", count: 1 },
        { key: "Grace", path: "talks/Grace", count: 1 },
      ],
    });
  });

  it("is a field of the query with a label, suggesting the folders held", () => {
    const bundle = filed({
      label: "Folder",
      read: (talk) => `talks/${talk.speaker}`,
      operators: ["in", "under"],
    });
    expect(bundle.fields[DATASET_PATH]).toEqual({ label: "Folder" });
    expect(open(bundle).query.fields?.[DATASET_PATH]).toEqual({
      label: "Folder",
      operators: ["in", "under"],
      values: ["talks/Ada", "talks/Grace"],
    });
    expect(under(bundle, "talks/Grace")).toEqual([0]);
  });

  it("has no field of the path's key", () => {
    expect(() =>
      build({
        path: () => [],
        fields: { [DATASET_PATH]: { label: "Path", read: () => null } },
      }),
    ).toThrow(/has no field "path" of its own/);
  });
});
