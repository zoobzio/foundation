// Gold standard: stores. Exercised through the shim's real useState semantics
// — the contract under test is the keyed shared container, the root
// defaults, and the one-time seed, not the proxy plumbing.
import type { FakeEntry } from "#test/data/explorer";

import { describe, expect, it } from "vitest";
import { accessExplorer } from "../../../app/stores/explorer";

describe("accessExplorer", () => {
  it("initializes the container with nothing held and every folder closed", () => {
    const state = accessExplorer<FakeEntry>("e1");
    expect(state.initialized).toBe(false);
    expect(state.loading).toBe(false);
    expect(state.branches).toEqual({});
    expect(state.pending).toEqual([]);
    expect(state.expanded).toEqual([]);
    expect(state.sortField).toBeNull();
    expect(state.sortDirection).toBe("asc");
    expect(state.selected).toEqual(new Set());
    expect(state.selectedFolders).toEqual(new Set());
  });

  it("seeds the container from the initial slice", () => {
    const state = accessExplorer<FakeEntry>("e2", {
      expanded: ["media"],
      sortField: "size",
      sortDirection: "desc",
      selectedFolders: new Set(["media"]),
    });
    expect(state.expanded).toEqual(["media"]);
    expect(state.sortField).toBe("size");
    expect(state.sortDirection).toBe("desc");
    expect(state.selectedFolders).toEqual(new Set(["media"]));
    expect(state.branches).toEqual({});
  });

  it("starts the sync on the config's interval", () => {
    const state = accessExplorer<FakeEntry>("e-sync", undefined, {
      sync: { interval: 30_000 },
    });
    expect(state.interval).toBe(30_000);
  });

  it("hands every call under one id the record as it stands", () => {
    const first = accessExplorer<FakeEntry>("e3");
    first.expanded = ["media"];
    const second = accessExplorer<FakeEntry>("e3", { expanded: ["archive"] });
    expect(second).toBe(first);
    expect(second.expanded).toEqual(["media"]);
    expect(accessExplorer<FakeEntry>("e4").expanded).toEqual([]);
  });
});
