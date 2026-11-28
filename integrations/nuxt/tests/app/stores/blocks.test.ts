// Gold standard: stores. Exercised through the shim's real useState semantics
// — the contract under test is the keyed shared container, its defaults,
// and the one-time seed.
import { describe, expect, it } from "vitest";
import { accessBlocks } from "../../../app/stores/blocks";
import { fakeBlocks } from "#test/data/blocks";

describe("accessBlocks", () => {
  it("initializes an empty container", () => {
    const state = accessBlocks("b1");
    expect(state.blocks).toEqual([]);
    expect(state.entries).toEqual({});
    expect(state.loading).toBe(false);
    expect(state.initialized).toBe(false);
  });

  it("seeds the container from the initial slice", () => {
    const state = accessBlocks("b1", { blocks: fakeBlocks() });
    expect(state.blocks.map((block) => block.id)).toEqual([
      "hero",
      "body",
      "recent",
      "week",
    ]);
  });

  it("same id shares state across calls, seeded once", () => {
    const first = accessBlocks("b1", { blocks: fakeBlocks() });
    first.initialized = true;
    const second = accessBlocks("b1", { blocks: [] });
    expect(second).toBe(first);
    expect(second.blocks).toHaveLength(4);
    expect(second.initialized).toBe(true);
  });

  it("different ids get independent state", () => {
    const a = accessBlocks("b1");
    const b = accessBlocks("b2");
    a.loading = true;
    expect(b.loading).toBe(false);
  });
});
