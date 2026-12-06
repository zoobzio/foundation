import { describe, expect, it } from "vitest";
import { flatten, normalize, readPage, replace, same } from "../src/util";
import type { Node } from "../src/types";
import { kinds, makeSite } from "./data";

describe("same", () => {
  it("compares data, whatever the order of its keys", () => {
    expect(same({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(
      true,
    );
    expect(same({ a: 1, b: undefined }, { a: 1 })).toBe(true);
    expect(same([1, 2], [2, 1])).toBe(false);
    expect(same({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(same({ a: [] }, { a: {} })).toBe(false);
    expect(same(null, {})).toBe(false);
  });
});

describe("normalize", () => {
  it("drops a slash at the end, and keeps the root's", () => {
    expect(normalize("/about/")).toBe("/about");
    expect(normalize("/about/staff//")).toBe("/about/staff");
    expect(normalize("/")).toBe("/");
    expect(normalize("")).toBe("/");
  });
});

describe("the tree", () => {
  it("flattens in its order: a node, then those under it", async () => {
    const tree = await makeSite().tree();
    expect(flatten(tree).map((node) => node.path)).toEqual([
      "/",
      "/about",
      "/about/staff",
      "/visit",
    ]);
    expect(flatten(null)).toEqual([]);
  });

  it("replaces one node's own members, and builds down to it alone", async () => {
    const tree = await makeSite().tree();
    const [about, visit] = tree.children as [Node, Node];
    const staff = about.children[0] as Node;
    const { children: _, ...placed } = staff;

    const next = replace(tree, { ...placed, title: "Our staff" });
    expect(next).not.toBe(tree);
    expect(next.children[0]).not.toBe(about);
    expect(next.children[0]?.children[0]?.title).toBe("Our staff");
    // What was not on the way down is the object it was.
    expect(next.children[1]).toBe(visit);
    expect(staff.title).toBe("staff");

    expect(replace(tree, { ...placed, id: "gone" })).toBe(tree);
  });
});

describe("readPage", () => {
  const main = [{ id: "a1", type: "text", payload: {} }];
  const aside = [{ id: "a2", type: "text", payload: {} }];

  it("reads the config through the kind's schema", () => {
    const reading = readPage(kinds, {
      kind: "sidebar",
      config: { side: "end" },
      regions: {},
    });
    expect(reading).toMatchObject({
      ok: true,
      kind: { key: "sidebar" },
      config: { side: "end", width: 320 },
    });
  });

  it("draws a list for each region of the kind, and holds the rest", () => {
    const reading = readPage(kinds, {
      kind: "stack",
      config: {},
      regions: { aside, main },
    });
    expect(reading).toMatchObject({
      ok: true,
      regions: { main },
      held: { aside },
    });

    const empty = readPage(kinds, {
      kind: "sidebar",
      config: { side: "start" },
      regions: { main },
    });
    expect(empty.ok && empty.regions).toEqual({ main, aside: [] });
    expect(empty.ok && Object.keys(empty.regions)).toEqual(["main", "aside"]);
    expect(empty.ok && empty.held).toEqual({});
  });

  it("says which of the two it could not read", () => {
    const unknown = readPage(kinds, {
      kind: "gallery",
      config: {},
      regions: {},
    });
    expect(unknown).toMatchObject({ ok: false, stage: "kind" });
    expect(!unknown.ok && unknown.cause).toBeInstanceOf(Error);

    const wrong = readPage(kinds, {
      kind: "sidebar",
      config: { side: "top" },
      regions: {},
    });
    expect(wrong).toMatchObject({ ok: false, stage: "config" });
    // A key of every object is no kind.
    expect(
      readPage(kinds, { kind: "toString", config: {}, regions: {} }).ok,
    ).toBe(false);
  });

  it("reads through a roster as through a registry", () => {
    const roster = [{ ...kinds.stack, key: "stack" }];
    expect(
      readPage(roster, { kind: "stack", config: {}, regions: {} }).ok,
    ).toBe(true);
    expect(
      readPage(roster, { kind: "sidebar", config: {}, regions: {} }),
    ).toMatchObject({ ok: false, stage: "kind" });
  });
});
