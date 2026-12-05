// What a request about a page carries, as the wire validators parsed it,
// into what a query takes, as the data validators hold it.
import {
  pageArguments,
  pageContentArguments,
  pageDraftArguments,
  pageMoveArguments,
  publishedPageArguments,
} from "@zoobzio/schema/data";
import {
  pageBody,
  pageContent,
  pageDraft,
  pageMove,
} from "@zoobzio/schema/wire";
import { describe, expect, it } from "vitest";

import {
  toPageArguments,
  toPageContentArguments,
  toPageDraftArguments,
  toPageMoveArguments,
  toPublishedPageArguments,
} from "../../src/dao";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";
const ROOT = "5d0c7a52-1c4b-4f6e-8a3d-9b2e1f0a7c64";

describe("toPageDraftArguments", () => {
  it("names the page it is made under, and writes what was left out", () => {
    const made = toPageDraftArguments(
      pageDraft.parse({
        parentId: ROOT,
        slug: "about",
        title: "About",
        kind: "stack",
      }),
    );
    expect(made).toEqual({
      parent: ROOT,
      slug: "about",
      title: "About",
      description: null,
      nav: true,
      kind: "stack",
      config: {},
      regions: {},
    });
    expect(pageDraftArguments.safeParse(made).success).toBe(true);
  });
});

describe("toPageArguments", () => {
  it("puts the id of the path beside the body", () => {
    const body = pageBody.parse({
      slug: "about",
      title: "About",
      description: null,
      nav: false,
    });
    const made = toPageArguments({ id: ID }, body);
    expect(made).toEqual({ id: ID, ...body });
    expect(pageArguments.safeParse(made).success).toBe(true);
  });
});

describe("toPageContentArguments", () => {
  const content = {
    kind: "sidebar",
    config: { side: "end" },
    regions: { main: [{ id: "a1", type: "prose", payload: null }] },
  };

  it("writes the three whole, over the revision that was read", () => {
    const made = toPageContentArguments(
      { id: ID },
      pageContent.parse({ ...content, revision: 4 }),
    );
    expect(made).toEqual({ id: ID, ...content, revision: 4 });
    expect(pageContentArguments.safeParse(made).success).toBe(true);
  });

  it("names no revision for a write over whatever is held", () => {
    const made = toPageContentArguments({ id: ID }, pageContent.parse(content));
    expect(made.revision).toBeNull();
    expect(pageContentArguments.safeParse(made).success).toBe(true);
  });
});

describe("toPageMoveArguments", () => {
  it("names the page it is moved under, and where, or the end", () => {
    const made = toPageMoveArguments(
      { id: ID },
      pageMove.parse({ parentId: ROOT, index: 2 }),
    );
    expect(made).toEqual({ id: ID, parent: ROOT, index: 2 });
    expect(pageMoveArguments.safeParse(made).success).toBe(true);
    expect(
      toPageMoveArguments({ id: ID }, pageMove.parse({ parentId: ROOT })),
    ).toEqual({ id: ID, parent: ROOT, index: null });
  });
});

describe("toPublishedPageArguments", () => {
  it("asks for the path as the database keeps one", () => {
    for (const [asked, kept] of [
      ["/", "/"],
      ["/about", "/about"],
      ["/about/", "/about"],
      ["/about/staff//", "/about/staff"],
      ["//", "/"],
    ] as const) {
      const made = toPublishedPageArguments({ path: asked });
      expect(made).toEqual({ path: kept });
      expect(publishedPageArguments.safeParse(made).success).toBe(true);
    }
  });
});
