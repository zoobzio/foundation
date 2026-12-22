// Gold standard: stores. Exercised through the shim's real useState semantics
// — the contract under test is the keyed shared container and its
// config-driven defaults.
import { describe, expect, it } from "vitest";
import { accessGallery } from "../../../app/stores/gallery";

describe("accessGallery", () => {
  it("initializes the container from the config defaults", () => {
    const clauses = [{ kind: "filter" as const, key: "speaker", value: "ada" }];
    const state = accessGallery("g1", {
      initialClauses: clauses,
      sort: { field: "title", direction: "desc" },
    });
    expect(state.records).toEqual([]);
    expect(state.rowCount).toBe(0);
    expect(state.pages).toBe(0);
    expect(state.loading).toBe(false);
    expect(state.appending).toBe(false);
    expect(state.initialized).toBe(false);
    expect(state.sortField).toBe("title");
    expect(state.sortDirection).toBe("desc");
    expect(state.clauses).toEqual(clauses);
  });

  it("same id shares state across calls, shaped once", () => {
    const first = accessGallery("g1", { sort: { field: "title" } });
    first.pages = 2;
    const second = accessGallery("g1", { sort: { field: "given" } });
    expect(second).toBe(first);
    expect(second.pages).toBe(2);
    expect(second.sortField).toBe("title");
  });

  it("different ids get independent state", () => {
    const a = accessGallery("g1");
    const b = accessGallery("g2");
    a.sortField = "title";
    expect(b.sortField).toBeNull();
  });
});
