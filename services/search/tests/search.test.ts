// An index built ahead and opened in a browser: every test builds one
// from records and a definition, sends it through JSON as a served file
// is, and asks the opened index what a query would. The records have no
// key of their own, so each is known by its place.
import { describe, expect, it } from "vitest";
import { buildIndex } from "../src/build";
import { openIndex } from "../src/open";
import { pathOf, trailOf } from "../src/match";
import type { Definition, Key, Params } from "../src/types";

type Talk = {
  title: string;
  summary?: string;
  tags: string[];
  minutes: number;
  given: string;
};

const talks: Talk[] = [
  {
    title: "Faith & Works",
    summary: "James 2, and what faith does.",
    tags: ["Epistles", "Faith"],
    minutes: 32,
    given: "2026-02-01T23:30:00Z",
  },
  {
    title: "The Good Shepherd",
    summary: "John 10, and whose voice we know.",
    tags: ["Gospels"],
    minutes: 41,
    given: "2026-02-10",
  },
  {
    title: "Café Théologie",
    tags: ["Faith", "Évangiles"],
    minutes: 55,
    given: "2026-03-01T08:00:00",
  },
  { title: "Untagged", tags: [], minutes: 41, given: "not a date" },
];

const definition: Definition<Talk> = {
  text: (talk) => [talk.title, talk.summary],
  timeZone: "Europe/Amsterdam",
  fields: {
    tag: { read: (talk) => talk.tags, operators: ["is", "is not", "contains"] },
    minutes: {
      match: "number",
      read: (talk) => talk.minutes,
      operators: ["is", "is not", "over", "under"],
    },
    given: {
      match: "date",
      read: (talk) => talk.given,
      operators: ["on", "before", "after"],
    },
  },
};

const open = (
  overrides: Partial<Definition<Talk>> = {},
  records: Talk[] = talks,
) =>
  openIndex(
    JSON.parse(
      JSON.stringify(buildIndex(records, { ...definition, ...overrides })),
    ),
  );

const find = (params: Params) => open().search(params);
const filter = (key: string, value: string, op?: string) =>
  find({ filters: [{ key, value, ...(op && { op }) }] });

describe("buildIndex", () => {
  it("holds every value of a field once, in order, and where each record has them", () => {
    const { fields, size, version } = buildIndex(talks, definition);
    expect(version).toBe(2);
    expect(size).toBe(4);
    expect(fields.tag).toEqual({
      match: "text",
      operators: ["is", "is not", "contains"],
      values: ["Epistles", "Évangiles", "Faith", "Gospels"],
      rows: [[0, 2], [3], [2, 1], []],
    });
    expect(fields.minutes?.values).toEqual([32, 41, 55]);
    expect(fields.minutes?.rows).toEqual([[0], [1], [2], [1]]);
  });

  it("holds a date as the day it is in the zone, and nothing for what is none", () => {
    const { fields } = buildIndex(talks, definition);
    expect(fields.given?.values).toEqual([
      "2026-02-02",
      "2026-02-10",
      "2026-03-01",
    ]);
    expect(fields.given?.rows).toEqual([[0], [1], [2], []]);
  });

  it("indexes no words without a text", () => {
    expect(buildIndex(talks, { fields: definition.fields }).engine).toBeNull();
    expect(buildIndex(talks, definition).engine).not.toBeNull();
  });

  it("holds nothing of the functions", () => {
    const index = buildIndex(talks, definition);
    expect(JSON.parse(JSON.stringify(index))).toEqual(index);
  });

  it("throws for an operator the matcher has none of", () => {
    expect(() =>
      buildIndex(talks, {
        fields: { tag: { read: () => null, operators: ["over"] } },
      }),
    ).toThrow(/"tag".*"over"/);
  });

  it("throws for a default operator the field does not offer", () => {
    expect(() =>
      buildIndex(talks, {
        fields: {
          tag: {
            read: () => null,
            operators: ["is"],
            defaultOperator: "contains",
          },
        },
      }),
    ).toThrow(/"tag".*"contains"/);
  });
});

describe("openIndex", () => {
  it("answers with every record, in order, where nothing is asked", () => {
    expect(open().search()).toEqual([0, 1, 2, 3]);
    expect(find({ text: "  ", filters: [] })).toEqual([0, 1, 2, 3]);
    expect(find({ text: "&" })).toEqual([0, 1, 2, 3]);
  });

  it("says what it holds", () => {
    const search = open();
    expect(search.size).toBe(4);
    expect(search.text).toBe(true);
    expect(search.fields.minutes).toEqual({
      match: "number",
      operators: ["is", "is not", "over", "under"],
    });
    expect(search.values("tag")).toEqual([
      "Epistles",
      "Évangiles",
      "Faith",
      "Gospels",
    ]);
    expect(search.values("gone")).toEqual([]);
  });

  it("does not open another version", () => {
    expect(() =>
      openIndex({ ...buildIndex(talks, definition), version: 1 }),
    ).toThrow(/version 1 is not read: rebuild it for version 2/);
  });

  describe("text", () => {
    it("finds every term, case and accents aside", () => {
      expect(find({ text: "SHEPHERD" })).toEqual([1]);
      expect(find({ text: "cafe theologie" })).toEqual([2]);
      expect(find({ text: "faith james" })).toEqual([0]);
      expect(find({ text: "faith shepherd" })).toEqual([]);
    });

    it("finds a word by how it begins, as it is typed", () => {
      expect(find({ text: "shep" })).toEqual([1]);
      expect(find({ text: "good she" })).toEqual([1]);
      expect(find({ text: "theo" })).toEqual([2]);
    });

    it("finds a long word misspelled, and not a short one", () => {
      expect(find({ text: "sheperd" })).toEqual([1]);
      expect(find({ text: "theologi" })).toEqual([2]);
      expect(find({ text: "wirks" })).toEqual([0]);
      expect(find({ text: "fath" })).toEqual([]);
    });

    it("orders by rank where asked, and by place otherwise", () => {
      const records: Talk[] = [
        { ...talks[3]!, title: "On hope", summary: "A word on grace." },
        { ...talks[3]!, title: "Grace, grace, grace", summary: "Grace." },
      ];
      const search = open({}, records);
      expect(search.search({ text: "grace" })).toEqual([0, 1]);
      expect(search.search({ text: "grace" }, "rank")).toEqual([1, 0]);
      expect(search.search({}, "rank")).toEqual([0, 1]);
    });

    describe("stop words", () => {
      const records: Talk[] = [
        { ...talks[3]!, title: "The Beast", summary: "Of the sea." },
        { ...talks[3]!, title: "Theology of hope" },
        { ...talks[3]!, title: "Beauty and order" },
      ];

      it("leaves the words too common to tell out of what is asked", () => {
        const search = open({}, records);
        expect(search.snapshot().stops).toContain("the");
        expect(search.search({ text: "the beast" })).toEqual([0]);
        expect(search.search({ text: "beast of the" })).toEqual([0]);
        expect(search.search({ text: "and order" })).toEqual([2]);
      });

      it("asks a text of nothing else for its last word, as a beginning", () => {
        const search = open({}, records);
        // `the` is in no index: it finds the word it begins.
        expect(search.search({ text: "the" })).toEqual([1]);
        expect(search.search({ text: "of the" })).toEqual([1]);
        expect(search.search({ text: "and" })).toEqual([]);
      });

      it("leaves out the definition's own, as they are compared", () => {
        const search = open({ stopWords: ["Béast"] }, records);
        expect(search.snapshot().stops).toEqual(["beast"]);
        expect(search.search({ text: "the beast" })).toEqual([0, 1]);
        expect(search.search({ text: "sea beast" })).toEqual([0]);
      });

      it("leaves none out where told, or where the locale is not English", () => {
        for (const search of [
          open({ stopWords: false }, records),
          open({ locale: "nl-NL" }, records),
        ]) {
          expect(search.snapshot().stops).toEqual([]);
          expect(search.search({ text: "the" })).toEqual([0, 1]);
          expect(search.search({ text: "and" })).toEqual([2]);
        }
        expect(open({ locale: "en-GB" }, records).snapshot().stops).toContain(
          "the",
        );
      });
    });

    it("finds nothing where the index holds no words", () => {
      const search = open({ text: undefined });
      expect(search.text).toBe(false);
      expect(search.search({ text: "faith" })).toEqual([]);
      expect(search.search({ text: " " })).toEqual([0, 1, 2, 3]);
    });
  });

  describe("filters", () => {
    it("matches text by any of a record's values", () => {
      expect(filter("tag", "faith")).toEqual([0, 2]);
      expect(filter("tag", "FAITH", "is")).toEqual([0, 2]);
      expect(filter("tag", "evangiles")).toEqual([2]);
      expect(filter("tag", "Faith", "is not")).toEqual([1, 3]);
      expect(filter("tag", "pel", "contains")).toEqual([1]);
      expect(filter("tag", "s", "contains")).toEqual([0, 1, 2]);
      expect(filter("tag", "none")).toEqual([]);
    });

    it("matches numbers", () => {
      expect(filter("minutes", "41")).toEqual([1, 3]);
      expect(filter("minutes", "41", "is not")).toEqual([0, 2]);
      expect(filter("minutes", "40", "over")).toEqual([1, 2, 3]);
      expect(filter("minutes", "41", "over")).toEqual([2]);
      expect(filter("minutes", "41", "under")).toEqual([0]);
      expect(filter("minutes", "10", "under")).toEqual([]);
      expect(filter("minutes", "long", "over")).toEqual([]);
      expect(filter("minutes", "", "is")).toEqual([]);
    });

    it("matches days", () => {
      expect(filter("given", "2026-02-10", "on")).toEqual([1]);
      expect(filter("given", "2026-02-10")).toEqual([1]);
      expect(filter("given", "2026-02-10", "before")).toEqual([0]);
      expect(filter("given", "2026-02-10", "after")).toEqual([2]);
      expect(filter("given", "2026-02-05", "after")).toEqual([1, 2]);
      expect(filter("given", "February", "on")).toEqual([]);
    });

    it("reads a filter with no operator as the field's default", () => {
      const search = open({
        fields: {
          tag: {
            read: (talk) => talk.tags,
            operators: ["is", "contains"],
            defaultOperator: "contains",
          },
        },
      });
      expect(
        search.search({ filters: [{ key: "tag", value: "pel" }] }),
      ).toEqual([1]);
    });

    it("passes every filter, with the text", () => {
      expect(
        find({
          filters: [
            { key: "tag", value: "Faith" },
            { key: "minutes", op: "over", value: "40" },
          ],
        }),
      ).toEqual([2]);
      expect(
        find({
          filters: [
            { key: "minutes", op: "is", value: "41" },
            { key: "tag", op: "is not", value: "Gospels" },
          ],
        }),
      ).toEqual([3]);
      expect(
        find({ text: "faith", filters: [{ key: "tag", value: "Epistles" }] }),
      ).toEqual([0]);
      expect(
        find({ text: "shepherd", filters: [{ key: "tag", value: "Faith" }] }),
      ).toEqual([]);
    });

    it("finds nothing for a filter it cannot read", () => {
      expect(filter("owner", "Ada")).toEqual([]);
      expect(filter("tag", "1", "over")).toEqual([]);
      expect(filter("given", "2026-02-10", "is")).toEqual([]);
    });
  });

  describe("sorts", () => {
    const sort = (order: Parameters<ReturnType<typeof open>["search"]>[1]) =>
      open().search({}, order);

    it("orders by a field, as its matcher orders values", () => {
      // minutes: 32, 41, 55, 41
      expect(sort({ key: "minutes" })).toEqual([0, 1, 3, 2]);
      expect(sort({ key: "minutes", direction: "desc" })).toEqual([2, 1, 3, 0]);
      // given: 02-02, 02-10, 03-01, none
      expect(sort({ key: "given", direction: "desc" })).toEqual([2, 1, 0, 3]);
    });

    it("orders text in the index's locale, case and accents in their place", () => {
      const records = ["zebra", "Éclair", "apple", "eclipse"].map(
        (title): Talk => ({ ...talks[3]!, title }),
      );
      const search = open(
        { fields: { title: { read: (talk) => talk.title } } },
        records,
      );
      expect(search.search({}, { key: "title" })).toEqual([2, 1, 3, 0]);
      expect(search.search({}, { key: "title", direction: "desc" })).toEqual([
        0, 3, 1, 2,
      ]);
    });

    it("sorts a record of many values by its least going up and its greatest going down", () => {
      // tags: [Epistles, Faith], [Gospels], [Faith, Évangiles], []
      expect(sort({ key: "tag" })).toEqual([0, 2, 1, 3]);
      expect(sort({ key: "tag", direction: "desc" })).toEqual([1, 0, 2, 3]);
    });

    it("puts a record of no value last, either way", () => {
      expect(sort({ key: "given" })).toEqual([0, 1, 2, 3]);
      expect(sort({ key: "given", direction: "desc" }).at(-1)).toBe(3);
      expect(sort({ key: "tag" }).at(-1)).toBe(3);
    });

    it("breaks the ties of one sort by the next, and the last by place", () => {
      expect(
        sort([{ key: "minutes" }, { key: "given", direction: "desc" }]),
      ).toEqual([0, 1, 3, 2]);
      expect(
        sort([
          { key: "minutes", direction: "desc" },
          { key: "tag", direction: "desc" },
        ]),
      ).toEqual([2, 1, 3, 0]);
      expect(sort([])).toEqual([0, 1, 2, 3]);
    });

    it("orders what the text and the filters leave", () => {
      const search = open();
      expect(
        search.search(
          { filters: [{ key: "minutes", op: "over", value: "40" }] },
          { key: "minutes", direction: "desc" },
        ),
      ).toEqual([2, 1, 3]);
      expect(
        search.search({ text: "the" }, { key: "minutes", direction: "desc" }),
      ).toEqual([2]);
    });

    it("orders nothing by a field the index has none of", () => {
      expect(sort({ key: "gone" })).toEqual([0, 1, 2, 3]);
      expect(
        sort([{ key: "gone" }, { key: "minutes", direction: "desc" }]),
      ).toEqual([2, 1, 3, 0]);
    });

    it("orders a few found and many found alike, over many", () => {
      const many: Talk[] = Array.from({ length: 3000 }, (_, i) => ({
        title: `Talk ${i}`,
        tags: [`series-${i % 50}`],
        minutes: (i * 37) % 101,
        given: `2026-${String(1 + (i % 12)).padStart(2, "0")}-15`,
      }));
      const search = open({}, many);
      const walked = (keep: (talk: Talk) => boolean) =>
        many
          .map((talk, i) => ({ talk, i }))
          .filter(({ talk }) => keep(talk))
          .sort(
            (a, b) =>
              b.talk.minutes - a.talk.minutes ||
              (a.talk.given < b.talk.given
                ? -1
                : a.talk.given > b.talk.given
                  ? 1
                  : a.i - b.i),
          )
          .map(({ i }) => i);
      const order = [
        { key: "minutes", direction: "desc" as const },
        { key: "given" },
      ];
      // Everything, most of it, and a few: each takes its own way there.
      expect(search.search({}, order)).toEqual(walked(() => true));
      expect(
        search.search(
          { filters: [{ key: "tag", op: "is not", value: "series-3" }] },
          order,
        ),
      ).toEqual(walked((talk) => talk.tags[0] !== "series-3"));
      expect(
        search.search({ filters: [{ key: "tag", value: "series-3" }] }, order),
      ).toEqual(walked((talk) => talk.tags[0] === "series-3"));
      // What a search found is kept until another is asked.
      expect(search.search({}, order)).toBe(search.search({}, order));
      expect(search.search({}, order)).toEqual(walked(() => true));
    });
  });

  it("answers as a walk of every record would, over many", () => {
    const many: Talk[] = Array.from({ length: 5000 }, (_, i) => ({
      title: `Talk ${i} ${i % 7 === 0 ? "jubilee" : "ordinary"}`,
      tags: [`series-${i % 50}`, i % 3 === 0 ? "Faith" : "Hope"],
      minutes: 20 + (i % 40),
      given: `2026-${String(1 + (i % 12)).padStart(2, "0")}-15`,
    }));
    const search = open({}, many);
    const walked = many.flatMap((talk, i) =>
      talk.title.includes("jubilee") &&
      talk.tags.includes("Faith") &&
      !talk.tags.includes("series-21") &&
      talk.minutes > 50 &&
      talk.given < "2026-07-01"
        ? [i]
        : [],
    );
    expect(walked.length).toBeGreaterThan(0);
    expect(
      search.search({
        text: "jubilee",
        filters: [
          { key: "tag", op: "is", value: "faith" },
          { key: "tag", op: "is not", value: "series-21" },
          { key: "minutes", op: "over", value: "50" },
          { key: "given", op: "before", value: "2026-07-01" },
        ],
      }),
    ).toEqual(walked);
  });
});

// A moment a visitor sorts by: filtered by its day, as a date is, and
// ordered by its instant.
describe("a datetime field", () => {
  type Order = { id: string; placed: string | null };

  const orders: Order[] = [
    { id: "evening", placed: "2026-03-05T22:15:00Z" },
    { id: "morning", placed: "2026-03-05T09:30:00+01:00" },
    { id: "next", placed: "2026-03-05T23:30:00Z" },
    { id: "local", placed: "2026-03-05T12:00:00" },
    { id: "day", placed: "2026-03-05" },
    { id: "none", placed: null },
    { id: "unread", placed: "soon" },
    { id: "same", placed: "2026-03-05T21:15:00-01:00" },
  ];

  const build = (records: Order[] = orders, timeZone = "Europe/Amsterdam") =>
    buildIndex(records, {
      timeZone,
      fields: {
        placed: { match: "datetime", read: (order) => order.placed },
        day: { match: "date", read: (order) => order.placed },
      },
    });
  const opened = (records?: Order[], timeZone?: string) =>
    openIndex(JSON.parse(JSON.stringify(build(records, timeZone))));
  const ids = (places: readonly Key[], records: Order[] = orders) =>
    places.map((place) => records[Number(place)]?.id);

  it("holds each time as it reads in the zone, the earliest first", () => {
    const { fields } = build();
    expect(fields.placed?.values).toEqual([
      "2026-03-05",
      "2026-03-05T09:30:00+01:00",
      "2026-03-05T12:00:00",
      "2026-03-05T23:15:00+01:00",
      "2026-03-06T00:30:00+01:00",
    ]);
    expect(fields.placed?.rows).toEqual([[3], [1], [4], [2], [0], [], [], [3]]);
  });

  it("is filtered by the day a time is in the zone", () => {
    const search = opened();
    const filter = (value: string, op?: string) =>
      ids(
        search.search({
          filters: [{ key: "placed", value, ...(op && { op }) }],
        }),
      );
    expect(filter("2026-03-05")).toEqual([
      "evening",
      "morning",
      "local",
      "day",
      "same",
    ]);
    expect(filter("2026-03-06", "on")).toEqual(["next"]);
    expect(filter("2026-03-06", "before")).toEqual([
      "evening",
      "morning",
      "local",
      "day",
      "same",
    ]);
    expect(filter("2026-03-05", "after")).toEqual(["next"]);
    expect(filter("2026-03-05", "before")).toEqual([]);
    expect(filter("2026-03-05T09:30:00Z")).toEqual([]);
    expect(filter("2026-03-05", "is")).toEqual([]);
  });

  it("keeps the records a date field of the same values keeps", () => {
    const search = opened();
    for (const op of ["on", "before", "after"])
      for (const value of ["2026-03-04", "2026-03-05", "2026-03-06"])
        expect(
          search.search({ filters: [{ key: "placed", op, value }] }),
        ).toEqual(search.search({ filters: [{ key: "day", op, value }] }));
  });

  it("is sorted by the instant, where a date is sorted by the day", () => {
    const search = opened();
    expect(ids(search.search({}, { key: "placed" }))).toEqual([
      "day",
      "morning",
      "local",
      "evening",
      "same",
      "next",
      "none",
      "unread",
    ]);
    expect(
      ids(search.search({}, { key: "placed", direction: "desc" })),
    ).toEqual([
      "next",
      "evening",
      "same",
      "local",
      "morning",
      "day",
      "none",
      "unread",
    ]);
    expect(ids(search.search({}, { key: "day", direction: "desc" }))).toEqual([
      "next",
      "evening",
      "morning",
      "local",
      "day",
      "same",
      "none",
      "unread",
    ]);
  });

  it("orders the hour a clock is set back by as it passed", () => {
    // 01:30 in New York on 2026-11-01 is told twice: at 05:30Z, and at 06:30Z.
    const records: Order[] = [
      { id: "second", placed: "2026-11-01T06:30:00Z" },
      { id: "after", placed: "2026-11-01T07:00:00Z" },
      { id: "first", placed: "2026-11-01T05:30:00Z" },
    ];
    const search = opened(records, "America/New_York");
    expect(search.values("placed")).toEqual([
      "2026-11-01T01:30:00-04:00",
      "2026-11-01T01:30:00-05:00",
      "2026-11-01T02:00:00-05:00",
    ]);
    expect(ids(search.search({}, { key: "placed" }), records)).toEqual([
      "first",
      "second",
      "after",
    ]);
    expect(
      ids(
        search.search({ filters: [{ key: "placed", value: "2026-11-01" }] }),
        records,
      ),
    ).toEqual(["second", "after", "first"]);
  });

  it("offers a date's operators, and no other", () => {
    expect(() =>
      buildIndex(orders, {
        fields: {
          placed: {
            match: "datetime",
            read: (order) => order.placed,
            operators: ["on", "over"],
          },
        },
      }),
    ).toThrow(/"placed".*datetime.*"over"/);
  });
});

describe("a path field", () => {
  type Doc = { name: string; dir: string[] | string | null; size: number };

  const docs: Doc[] = [
    { name: "readme", dir: [], size: 1 },
    { name: "logo", dir: ["media", "logos"], size: 5 },
    { name: "mark", dir: "media/logos", size: 3 },
    { name: "sunrise", dir: ["media", "photos"], size: 9 },
    { name: "cover", dir: ["media"], size: 7 },
    { name: "Minutes", dir: ["Media"], size: 2 },
    { name: "notes", dir: ["a/b", "c"], size: 4 },
    { name: "loose", dir: null, size: 6 },
    { name: "sunset", dir: ["media", "photos", "2026"], size: 8 },
  ];

  const tree = openIndex(
    JSON.parse(
      JSON.stringify(
        buildIndex(docs, {
          text: (doc) => doc.name,
          fields: {
            dir: { match: "path", read: (doc) => doc.dir },
            size: { match: "number", read: (doc) => doc.size },
          },
        }),
      ),
    ),
  );

  const within = (value: string, op?: string) =>
    tree.search({ filters: [{ key: "dir", value, ...(op && { op }) }] });

  it("writes a path so that no folder's name reads as two", () => {
    expect(pathOf(["media", "logos"])).toBe("media/logos");
    expect(pathOf([])).toBe("");
    expect(pathOf(["a/b", "c\\d"])).toBe("a\\/b/c\\\\d");
    expect(trailOf("a\\/b/c\\\\d")).toEqual(["a/b", "c\\d"]);
    expect(trailOf("/media//logos/")).toEqual(["media", "logos"]);
  });

  it("holds each folder with a record once, as a tree is walked", () => {
    expect(tree.values("dir")).toEqual([
      "",
      "a\\/b/c",
      "media",
      "media/logos",
      "media/photos",
      "media/photos/2026",
      "Media",
    ]);
    expect(tree.fields.dir).toEqual({ match: "path" });
  });

  it("keeps what is in a folder", () => {
    expect(within("media", "in")).toEqual([4]);
    expect(within("media/logos", "in")).toEqual([1, 2]);
    expect(within("", "in")).toEqual([0]);
  });

  it("keeps what is in a folder or anywhere under it, and so without an operator", () => {
    expect(within("media", "under")).toEqual([1, 2, 3, 4, 8]);
    expect(within("media/photos")).toEqual([3, 8]);
    expect(within("/media/photos/")).toEqual([3, 8]);
  });

  it("keeps every record in the tree under the root, and none that is nowhere", () => {
    expect(within("", "under")).toEqual([0, 1, 2, 3, 4, 5, 6, 8]);
  });

  it("compares folders whole, and to the letter", () => {
    expect(within("med")).toEqual([]);
    expect(within("Media")).toEqual([5]);
    expect(within("a")).toEqual([]);
    expect(within("a\\/b")).toEqual([6]);
  });

  it("passes with the text and the other filters", () => {
    expect(
      tree.search({
        text: "sun",
        filters: [{ key: "dir", op: "under", value: "media" }],
      }),
    ).toEqual([3, 8]);
    expect(
      tree.search({
        filters: [
          { key: "dir", op: "under", value: "media" },
          { key: "size", op: "over", value: "6" },
        ],
      }),
    ).toEqual([3, 4, 8]);
  });

  it("is sorted as the tree is walked, a record nowhere last", () => {
    expect(tree.search({}, { key: "dir" })).toEqual([
      0, 6, 4, 1, 2, 3, 8, 5, 7,
    ]);
  });

  it("offers in and under, and no other", () => {
    expect(() =>
      buildIndex(docs, {
        fields: {
          dir: { match: "path", read: (doc) => doc.dir, operators: ["is"] },
        },
      }),
    ).toThrow(/has no operator "is"/);
    expect(within("media", "is")).toEqual([]);
  });

  describe("a branch", () => {
    const all = tree.search();

    it("is the records found in a folder, and the folders under it that hold the rest", () => {
      expect(tree.branch("dir", "", all)).toEqual({
        records: [0],
        folders: [
          { key: "a/b", path: "a\\/b", count: 1 },
          { key: "media", path: "media", count: 5 },
          { key: "Media", path: "Media", count: 1 },
        ],
      });
      expect(tree.branch("dir", "media", all)).toEqual({
        records: [4],
        folders: [
          { key: "logos", path: "media/logos", count: 2 },
          { key: "photos", path: "media/photos", count: 2 },
        ],
      });
      expect(tree.branch("dir", ["media", "logos"], all)).toEqual({
        records: [1, 2],
        folders: [],
      });
    });

    it("is cut from what one search found, with the folders that lead to it", () => {
      const found = tree.search({ text: "sun" });
      expect(tree.branch("dir", [], found)).toEqual({
        records: [],
        folders: [{ key: "media", path: "media", count: 2 }],
      });
      expect(tree.branch("dir", ["media", "photos"], found)).toEqual({
        records: [3],
        folders: [{ key: "2026", path: "media/photos/2026", count: 1 }],
      });
      expect(tree.branch("dir", "media/logos", found)).toEqual({
        records: [],
        folders: [],
      });
    });

    it("keeps its records in the order they were found", () => {
      const found = tree.search({}, { key: "size", direction: "desc" });
      expect(tree.branch("dir", "media/logos", found).records).toEqual([1, 2]);
      const up = tree.search({}, { key: "size" });
      expect(tree.branch("dir", "media/logos", up).records).toEqual([2, 1]);
    });

    it("is empty for a field that is no path, or that the index has none of", () => {
      expect(tree.branch("size", "", all)).toEqual({
        records: [],
        folders: [],
      });
      expect(tree.branch("nothing", "", all)).toEqual({
        records: [],
        folders: [],
      });
    });
  });
});
