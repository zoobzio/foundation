import type { Root } from "hast";

import { describe, expect, it } from "vitest";
import { tocEntries, tocVisible } from "../../src/utils/toc";
import { headed } from "#test/data/blocks";

describe("tocEntries", () => {
  it("lists the headings that have an id, in order, each at its depth", () => {
    expect(tocEntries(headed)).toEqual([
      { id: "who-we-are", depth: 1, text: "Who we are" },
      { id: "our-story", depth: 2, text: "Our story" },
      { id: "the-early-years", depth: 3, text: "The early years" },
    ]);
  });

  it("reads a heading's text through the elements it holds", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "h2",
          properties: { id: "grace" },
          children: [
            { type: "text", value: "Grace " },
            {
              type: "element",
              tagName: "em",
              properties: {},
              children: [{ type: "text", value: "and" }],
            },
            { type: "text", value: " peace" },
          ],
        },
      ],
    };
    expect(tocEntries(tree)).toEqual([
      { id: "grace", depth: 2, text: "Grace and peace" },
    ]);
  });

  it("stops at the depth it is given", () => {
    expect(tocEntries(headed, 1).map(({ id }) => id)).toEqual(["who-we-are"]);
    expect(tocEntries(headed, 4).map(({ id }) => id)).toContain("a-footnote");
  });

  it("has none for a tree with no heading", () => {
    expect(tocEntries({ type: "root", children: [] })).toEqual([]);
  });
});

describe("tocVisible", () => {
  it("a section is on screen from its heading to the next one", () => {
    expect(tocVisible([-400, 200, 900], 0, 800)).toEqual([0, 1]);
  });

  it("the last section runs to the end of the page", () => {
    expect(tocVisible([-900, -400], 0, 800)).toEqual([1]);
  });

  it("a section that ends under what covers the top is not on screen", () => {
    expect(tocVisible([-400, 50, 300], 60, 800)).toEqual([1, 2]);
  });

  it("none is on screen above the first heading", () => {
    expect(tocVisible([900, 1200], 0, 800)).toEqual([]);
  });
});
