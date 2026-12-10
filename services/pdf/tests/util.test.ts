import { describe, expect, it } from "vitest";
import { PluginError } from "@embedpdf/core";
import {
  annotations,
  entries,
  failure,
  features,
  listed,
  mark,
  query,
  sameAnnotations,
  sameEntries,
  sameSearch,
  search,
} from "../src/util";
import type { Annotation, Entry, Search } from "../src/types";
import type { Annotation as AnnotationRecord } from "@embedpdf/plugin-annotation";
import type { OutlineState } from "@embedpdf/plugin-outline";
import type { SearchState } from "@embedpdf/plugin-search";

const ids = (plugins: { id: string }[]) => plugins.map((plugin) => plugin.id);

describe("features", () => {
  it("offers every feature unless turned off", () => {
    expect(ids(features({}))).toEqual([
      "stage",
      "render",
      "interaction",
      "selection",
      "search",
      "link",
      "outline",
      "annotation",
    ]);
  });

  it("keeps the stage, the renderer, and the tools with every feature off", () => {
    expect(
      ids(
        features({
          selection: false,
          search: false,
          links: false,
          outline: false,
          annotations: false,
        }),
      ),
    ).toEqual(["stage", "render", "interaction"]);
  });

  it("print and save add no plugin", () => {
    expect(ids(features({ print: false, save: false }))).toHaveLength(8);
  });
});

describe("failure", () => {
  it("keeps the code and message of an error of EmbedPDF's", () => {
    const error = new PluginError("not-found", "documents", "no such page");
    expect(failure(error)).toEqual({
      code: "not-found",
      message: "no such page",
    });
  });

  it("reads any other error under an unknown code", () => {
    expect(failure(new Error("boom"))).toEqual({
      code: "unknown",
      message: "boom",
    });
    expect(failure("boom")).toEqual({ code: "unknown", message: "boom" });
  });
});

describe("query", () => {
  it("reads the text plainly unless told otherwise", () => {
    expect(query("a")).toEqual({
      text: "a",
      matchCase: false,
      wholeWord: false,
      regex: false,
    });
  });

  it("carries how the text is read", () => {
    expect(query("a", { case: true, word: true, regex: true })).toEqual({
      text: "a",
      matchCase: true,
      wholeWord: true,
      regex: true,
    });
  });
});

describe("search", () => {
  const state = (over: Partial<SearchState>): SearchState =>
    ({
      query: { text: "needle" },
      status: "complete",
      hitCount: 3,
      activeHitIndex: 1,
      activeHit: null,
      progress: {},
      error: null,
      ...over,
    }) as SearchState;

  it("counts the active hit from one", () => {
    expect(search(state({}))).toEqual({
      query: "needle",
      status: "complete",
      hits: 3,
      hit: 2,
    });
  });

  it("has no active hit and no text with nothing found or asked", () => {
    expect(search(state({ hitCount: 0, activeHitIndex: -1 })).hit).toBe(0);
    expect(search(state({ query: null })).query).toBe("");
  });

  it("sameSearch compares every field", () => {
    const a: Search = { query: "a", status: "complete", hits: 1, hit: 1 };
    expect(sameSearch(a, { ...a })).toBe(true);
    expect(sameSearch(a, { ...a, query: "b" })).toBe(false);
    expect(sameSearch(a, { ...a, status: "searching" })).toBe(false);
    expect(sameSearch(a, { ...a, hits: 2 })).toBe(false);
    expect(sameSearch(a, { ...a, hit: 0 })).toBe(false);
  });
});

describe("entries", () => {
  const ref = (objectNumber: number) =>
    ({ kind: "objectNumber", objectNumber }) as const;
  const outline = {
    rows: [
      {
        item: { ref: ref(7), parent: null, title: "One", target: null },
        depth: 0,
        hasChildren: true,
        expanded: true,
      },
      {
        item: { ref: ref(8), parent: ref(7), title: "Two", target: null },
        depth: 1,
        hasChildren: false,
        expanded: false,
      },
    ],
    current: ref(8),
  } as unknown as OutlineState;

  it("keys each row by its object number and marks the current one", () => {
    expect(entries(outline)).toEqual([
      {
        key: "7",
        title: "One",
        depth: 0,
        parent: true,
        open: true,
        current: false,
      },
      {
        key: "8",
        title: "Two",
        depth: 1,
        parent: false,
        open: false,
        current: true,
      },
    ]);
  });

  it("sameEntries compares row for row", () => {
    const a = entries(outline);
    const b = entries(outline);
    expect(sameEntries(a, b)).toBe(true);
    expect(sameEntries(a, b.slice(0, 1))).toBe(false);
    const fields: Partial<Entry>[] = [
      { key: "9" },
      { title: "Other" },
      { depth: 3 },
      { parent: false },
      { open: false },
      { current: true },
    ];
    for (const field of fields) {
      expect(sameEntries(a, [{ ...a[0]!, ...field }, a[1]!])).toBe(false);
    }
  });
});

describe("annotations", () => {
  const page = { kind: "objectNumber", objectNumber: 4 } as const;
  const record = (over: Record<string, unknown>) =>
    ({
      ref: { kind: "objectNumber", page, objectNumber: 12 },
      page,
      subtype: "highlight",
      contents: null,
      author: null,
      reply: null,
      ...over,
    }) as unknown as AnnotationRecord;

  it("keys one by its object number, or by its page and its place there", () => {
    expect(mark({ kind: "objectNumber", page, objectNumber: 12 })).toBe("12");
    expect(mark({ kind: "baseIndex", page, baseIndex: 2 })).toBe("4.2");
  });

  it("lists what stands on its own: no reply, link, field, or popup", () => {
    expect(listed(record({}))).toBe(true);
    expect(listed(record({ subtype: "text" }))).toBe(true);
    expect(listed(record({ subtype: "text", reply: { type: "reply" } }))).toBe(
      false,
    );
    expect(listed(record({ subtype: "link" }))).toBe(false);
    expect(listed(record({ subtype: "widget" }))).toBe(false);
    expect(listed(record({ subtype: "popup" }))).toBe(false);
  });

  it("reads each record as the container holds it", () => {
    const records = [
      record({}),
      record({
        ref: { kind: "objectNumber", page, objectNumber: 13 },
        subtype: "text",
        contents: "Check this",
        author: "Ada",
      }),
    ];
    expect(annotations(records, () => 2, new Set(["13"]))).toEqual([
      {
        key: "12",
        page: 2,
        kind: "highlight",
        text: "",
        author: "",
        selected: false,
      },
      {
        key: "13",
        page: 2,
        kind: "text",
        text: "Check this",
        author: "Ada",
        selected: true,
      },
    ]);
  });

  it("sameAnnotations compares one for one, field for field", () => {
    const a: Annotation = {
      key: "12",
      page: 1,
      kind: "highlight",
      text: "",
      author: "",
      selected: false,
    };
    expect(sameAnnotations([a], [{ ...a }])).toBe(true);
    expect(sameAnnotations([a], [])).toBe(false);
    expect(sameAnnotations([a], [{ ...a, key: "13" }])).toBe(false);
    expect(sameAnnotations([a], [{ ...a, page: 2 }])).toBe(false);
    expect(sameAnnotations([a], [{ ...a, kind: "ink" }])).toBe(false);
    expect(sameAnnotations([a], [{ ...a, text: "b" }])).toBe(false);
    expect(sameAnnotations([a], [{ ...a, author: "b" }])).toBe(false);
    expect(sameAnnotations([a], [{ ...a, selected: true }])).toBe(false);
  });
});
