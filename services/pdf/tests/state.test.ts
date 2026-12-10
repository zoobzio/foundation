import { describe, expect, it } from "vitest";
import { createPdfState } from "../src/state";
import { PDF_NO_SEARCH, PDF_STATE_FIELDS } from "../src/constants";

describe("createPdfState", () => {
  it("starts idle at revision zero with no page and nothing searched", () => {
    expect(createPdfState()).toEqual({
      status: "idle",
      error: null,
      revision: 0,
      pages: 0,
      page: 0,
      zoom: 1,
      mode: "automatic",
      rotation: 0,
      tool: null,
      selected: false,
      search: { query: "", status: "idle", hits: 0, hit: 0 },
      outline: [],
      annotations: [],
    });
  });

  it("each call returns an independent container", () => {
    const a = createPdfState();
    const b = createPdfState();
    a.search.query = "needle";
    a.outline.push({
      key: "1",
      title: "One",
      depth: 0,
      parent: false,
      open: false,
      current: false,
    });
    a.annotations.push({
      key: "9",
      page: 1,
      kind: "highlight",
      text: "",
      author: "",
      selected: false,
    });
    expect(b.search.query).toBe("");
    expect(b.outline).toEqual([]);
    expect(b.annotations).toEqual([]);
    expect(PDF_NO_SEARCH.query).toBe("");
  });

  it("PDF_STATE_FIELDS names exactly the container's fields", () => {
    expect(Object.keys(PDF_STATE_FIELDS).sort()).toEqual(
      Object.keys(createPdfState()).sort(),
    );
  });
});
