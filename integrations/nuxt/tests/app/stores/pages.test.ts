// Gold standard: stores. Exercised through the shim's real useState semantics
// — the contract under test is the keyed shared container, its defaults,
// and the one-time seed.
import { describe, expect, it } from "vitest";
import { accessPages } from "../../../app/stores/pages";
import { fakeTree } from "#test/data/pages";

describe("accessPages", () => {
  it("initializes an empty container", () => {
    const state = accessPages("p1");
    expect(state.tree).toBe(null);
    expect(state.page).toBe(null);
    expect(state.draft).toBe(null);
    expect(state.unread).toBe(null);
    expect(state.conflict).toBe(null);
    expect(state.loading).toBe(false);
    expect(state.opening).toBe(false);
    expect(state.saving).toBe(false);
    expect(state.initialized).toBe(false);
  });

  it("seeds the container from the initial slice", () => {
    const state = accessPages("p1", { tree: fakeTree() });
    expect(state.tree?.children.map((node) => node.id)).toEqual([
      "about",
      "poster",
    ]);
  });

  it("same id shares state across calls, seeded once", () => {
    const first = accessPages("p1", { tree: fakeTree() });
    first.initialized = true;
    const second = accessPages("p1", { tree: null });
    expect(second).toBe(first);
    expect(second.tree?.id).toBe("home");
    expect(second.initialized).toBe(true);
  });

  it("different ids get independent state", () => {
    const a = accessPages("p1");
    const b = accessPages("p2");
    a.loading = true;
    expect(b.loading).toBe(false);
  });
});
