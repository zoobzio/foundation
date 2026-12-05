import { describe, expect, it } from "vitest";

import { block, blocks, regions } from "../../src/wire/block";

const BLOCK = { id: "a1", type: "sermons", payload: { limit: 3 } };

describe("block", () => {
  it("accepts the envelope alone, and one with a draw and settings", () => {
    expect(block.parse(BLOCK)).toEqual(BLOCK);
    const full = {
      ...BLOCK,
      draw: { columns: 2, gap: { row: "wide" } },
      settings: { watch: true, failure: "throw" },
    };
    expect(block.parse(full)).toEqual(full);
  });

  it("holds the type and the payload to no list and no shape", () => {
    for (const payload of [null, "about", 3, ["a"], { deep: { er: [] } }]) {
      const held = { id: "b2", type: "anything", payload };
      expect(block.parse(held)).toEqual(held);
    }
  });

  it("needs an id, a type and a payload that is JSON", () => {
    expect(block.safeParse({ ...BLOCK, id: "" }).success).toBe(false);
    expect(block.safeParse({ ...BLOCK, type: "" }).success).toBe(false);
    expect(block.safeParse({ id: "a1", type: "sermons" }).success).toBe(false);
    expect(block.safeParse({ ...BLOCK, payload: new Date() }).success).toBe(
      false,
    );
  });

  it("refuses a draw that is no object, and a setting it has none of", () => {
    expect(block.safeParse({ ...BLOCK, draw: ["columns"] }).success).toBe(
      false,
    );
    expect(
      block.safeParse({ ...BLOCK, settings: { failure: "ignore" } }).success,
    ).toBe(false);
  });
});

describe("blocks", () => {
  it("is a list in order, empty or not", () => {
    const list = [BLOCK, { ...BLOCK, id: "b2" }];
    expect(blocks.parse(list)).toEqual(list);
    expect(blocks.parse([])).toEqual([]);
  });

  it("refuses two blocks under one id, and says which", () => {
    const result = blocks.safeParse([BLOCK, { ...BLOCK, type: "week" }]);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([1, "id"]);
  });
});

describe("regions", () => {
  it("holds a list under each name, and none at all", () => {
    const held = { main: [BLOCK], aside: [] };
    expect(regions.parse(held)).toEqual(held);
    expect(regions.parse({})).toEqual({});
  });

  it("lets one id stand in two lists, and not twice in one", () => {
    expect(regions.safeParse({ main: [BLOCK], aside: [BLOCK] }).success).toBe(
      true,
    );
    expect(regions.safeParse({ main: [BLOCK, BLOCK] }).success).toBe(false);
  });

  it("refuses a name that is empty, and a member that is no list", () => {
    expect(regions.safeParse({ "": [] }).success).toBe(false);
    expect(regions.safeParse({ main: BLOCK }).success).toBe(false);
    expect(regions.safeParse([[BLOCK]]).success).toBe(false);
  });
});
