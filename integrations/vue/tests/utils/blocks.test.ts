import { describe, expect, it } from "vitest";
import {
  blockEmbedSrc,
  blockKey,
  blockProps,
  blockRenderers,
  blockTime,
  isBlockTree,
} from "../../src/utils/blocks";
import {
  BLOCK_LIST_DRAW,
  BLOCK_PROSE_DRAW_SCHEMA,
} from "../../src/constants/blocks";

describe("blockProps", () => {
  it("is the object fetched, and none for anything else", () => {
    expect(blockProps({ a: 1 })).toEqual({ a: 1 });
    expect(blockProps(null)).toEqual({});
    expect(blockProps("text")).toEqual({});
  });
});

describe("blockRenderers", () => {
  const A = { name: "A" };
  const B = { name: "B" };

  it("lays an entry over the one under its key, member by member", () => {
    const draw = BLOCK_PROSE_DRAW_SCHEMA;
    const merged = blockRenderers(
      { prose: { component: A, draw } },
      { prose: { component: B }, hero: { component: A } },
      undefined,
    );
    expect(merged).toEqual({
      prose: { component: B, draw },
      hero: { component: A },
    });
  });

  it("changes none of the layers", () => {
    const under = { prose: { component: A } };
    blockRenderers(under, { prose: { component: B } });
    expect(under.prose.component).toBe(A);
  });
});

describe("isBlockTree", () => {
  it("tells a tree from text and from nothing", () => {
    expect(isBlockTree({ type: "root", children: [] })).toBe(true);
    expect(isBlockTree("text")).toBe(false);
    expect(isBlockTree(undefined)).toBe(false);
  });
});

describe("blockKey", () => {
  it("is the item's own, or its place", () => {
    expect(blockKey({ key: "a" }, 3)).toBe("a");
    expect(blockKey({}, 3)).toBe("3");
  });
});

describe("blockEmbedSrc", () => {
  it("keeps an http address and a path of the site's own", () => {
    expect(blockEmbedSrc("https://example.com/embed/1")).toBe(
      "https://example.com/embed/1",
    );
    expect(blockEmbedSrc("http://example.com")).toBe("http://example.com");
    expect(blockEmbedSrc(" /map ")).toBe("/map");
  });

  it("loads nothing that would run in the page, or that is no address", () => {
    expect(blockEmbedSrc("javascript:alert(1)")).toBeUndefined();
    expect(blockEmbedSrc("data:text/html,<p>")).toBeUndefined();
    expect(blockEmbedSrc("//example.com/x")).toBeUndefined();
    expect(blockEmbedSrc("not an address")).toBeUndefined();
    expect(blockEmbedSrc("")).toBeUndefined();
  });
});

describe("blockTime", () => {
  const format = BLOCK_LIST_DRAW.time;

  it("reads a time as the settings write it, and keeps the instant", () => {
    expect(blockTime("2026-10-04T18:00:00Z", format)).toEqual({
      time: "Oct 4, 2026",
      datetime: "2026-10-04T18:00:00Z",
    });
    expect(
      blockTime("2026-10-04T18:00:00Z", {
        ...format,
        zone: "America/Denver",
        date: "none",
        time: "short",
      }).time,
    ).toMatch(/12:00/);
  });

  it("has neither for no time, a bad one, or none of it written", () => {
    const none = { time: "", datetime: undefined };
    expect(blockTime(undefined, format)).toEqual(none);
    expect(blockTime("soon", format)).toEqual(none);
    expect(
      blockTime("2026-10-04", { ...format, date: "none", time: "none" }),
    ).toEqual(none);
  });
});
