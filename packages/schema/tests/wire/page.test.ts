import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  page,
  pageAddress,
  pageBody,
  pageContent,
  pageDraft,
  pageMove,
  pageNode,
  pagePath,
  pageSlug,
  publishedNode,
  publishedPage,
} from "../../src/wire/page";

const ROOT = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";
const ABOUT = "5d0c7a52-1c4b-4f6e-8a3d-9b2e1f0a7c64";
const DATE = "2026-10-17T18:00:00.000Z";

const PLACED = {
  id: ABOUT,
  parentId: ROOT,
  slug: "about",
  position: 0,
  path: "/about",
  title: "About us",
  description: null,
  nav: true,
};
const MADE = {
  kind: "stack",
  config: {},
  regions: { main: [{ id: "a1", type: "prose", payload: { text: "Hi" } }] },
};
const KEPT = {
  status: "draft",
  revision: 1,
  createdAt: DATE,
  updatedAt: DATE,
};
const PAGE = { ...PLACED, ...MADE, ...KEPT };

describe("page", () => {
  it("accepts a page whole, and the root with no parent and no slug", () => {
    expect(page.parse(PAGE)).toEqual(PAGE);
    const root = { ...PAGE, id: ROOT, parentId: null, slug: "", path: "/" };
    expect(page.parse(root)).toEqual(root);
  });

  it("holds the kind to no list and its config to no shape", () => {
    const other = { ...PAGE, kind: "sidebar", config: { side: ["end", 2] } };
    expect(page.parse(other)).toEqual(other);
    expect(page.safeParse({ ...PAGE, kind: "" }).success).toBe(false);
    expect(page.safeParse({ ...PAGE, config: [] }).success).toBe(false);
  });

  it("holds its blocks to the envelope of one", () => {
    expect(
      page.safeParse({ ...PAGE, regions: { main: [{ id: "a1" }] } }).success,
    ).toBe(false);
  });

  it("is a draft or published, at a revision from one", () => {
    expect(page.safeParse({ ...PAGE, status: "archived" }).success).toBe(false);
    expect(page.safeParse({ ...PAGE, revision: 0 }).success).toBe(false);
  });
});

describe("pageNode", () => {
  const leaf = { ...PLACED, kind: "stack", ...KEPT, children: [] };

  it("holds the pages under it, each a node, however deep", () => {
    const staff = {
      ...leaf,
      id: "9a3e5b1c-2d4f-4a6b-8c7d-0e1f2a3b4c5d",
      parentId: ABOUT,
      slug: "staff",
      path: "/about/staff",
    };
    const tree = {
      ...leaf,
      id: ROOT,
      parentId: null,
      slug: "",
      path: "/",
      children: [{ ...leaf, children: [staff] }],
    };
    expect(pageNode.parse(tree)).toEqual(tree);
  });

  it("carries nothing of what a page is made of", () => {
    expect(pageNode.parse({ ...leaf, ...MADE })).toEqual(leaf);
  });

  it("holds a page under it to what a node is", () => {
    expect(pageNode.safeParse({ ...leaf, children: [PLACED] }).success).toBe(
      false,
    );
    const { children: _, ...bare } = leaf;
    expect(pageNode.safeParse(bare).success).toBe(false);
  });

  it("is written once in a document, and refers to itself", () => {
    const document = z.toJSONSchema(z.object({ tree: pageNode }));
    expect(JSON.stringify(document)).toContain("#/$defs/PageNode");
  });
});

describe("the published", () => {
  const live = { ...PLACED, ...MADE, updatedAt: DATE, params: {} };
  const node = { ...PLACED, updatedAt: DATE, children: [] };

  it("carry neither a status nor a revision", () => {
    expect(publishedPage.parse({ ...PAGE, params: {} })).toEqual(live);
    expect(
      publishedNode.parse({ ...node, status: "published", revision: 3 }),
    ).toEqual(node);
  });

  it("carry what the address said of the page's parameters, each as text", () => {
    const person = { ...live, path: "/people/:id", params: { id: "ada" } };
    expect(publishedPage.parse(person)).toEqual(person);
    expect(
      publishedPage.safeParse({ ...PLACED, ...MADE, updatedAt: DATE }).success,
    ).toBe(false);
    expect(
      publishedPage.safeParse({ ...live, params: { id: 1 } }).success,
    ).toBe(false);
  });

  it("nest as the tree does", () => {
    const tree = {
      ...node,
      id: ROOT,
      parentId: null,
      slug: "",
      path: "/",
      children: [node],
    };
    expect(publishedNode.parse(tree)).toEqual(tree);
    expect(publishedNode.safeParse({ ...node, children: [{}] }).success).toBe(
      false,
    );
  });
});

describe("pageSlug", () => {
  it("is one step of an address", () => {
    for (const slug of ["about", "Who We Are", "2026", "a.b", "über_uns"]) {
      expect(pageSlug.parse(slug)).toBe(slug);
    }
    for (const slug of ["", "a/b", "a\\b", "a?b", "a#b", "50%", ".", ".."]) {
      expect(pageSlug.safeParse(slug).success).toBe(false);
    }
  });
});

describe("pageDraft", () => {
  it("fills what a new page leaves out", () => {
    expect(
      pageDraft.parse({
        parentId: ROOT,
        slug: "about",
        title: "About",
        kind: "stack",
      }),
    ).toEqual({
      parentId: ROOT,
      slug: "about",
      title: "About",
      description: null,
      nav: true,
      kind: "stack",
      config: {},
      regions: {},
    });
  });

  it("needs a page to be under, a slug, a title and a kind", () => {
    const draft = {
      parentId: ROOT,
      slug: "about",
      title: "About",
      kind: "stack",
    };
    for (const key of Object.keys(draft)) {
      const { [key]: _, ...rest } = draft as Record<string, unknown>;
      expect(pageDraft.safeParse(rest).success).toBe(false);
    }
    expect(pageDraft.safeParse({ ...draft, slug: "" }).success).toBe(false);
    expect(pageDraft.safeParse({ ...draft, parentId: null }).success).toBe(
      false,
    );
  });
});

describe("pageBody", () => {
  const body = { slug: "about", title: "About", description: null, nav: false };

  it("takes each member as given, and an empty slug for the root", () => {
    expect(pageBody.parse(body)).toEqual(body);
    expect(pageBody.parse({ ...body, slug: "" }).slug).toBe("");
  });

  it("refuses a slug of more than a step, and a title of nothing", () => {
    expect(pageBody.safeParse({ ...body, slug: "a/b" }).success).toBe(false);
    expect(pageBody.safeParse({ ...body, title: "" }).success).toBe(false);
    expect(pageBody.safeParse({ ...body, description: "" }).success).toBe(
      false,
    );
  });
});

describe("pageContent", () => {
  it("takes the three whole, over a revision or over none", () => {
    expect(pageContent.parse({ ...MADE, revision: 4 })).toEqual({
      ...MADE,
      revision: 4,
    });
    expect(pageContent.parse(MADE).revision).toBeNull();
  });

  it("needs all three, and a revision that is one", () => {
    for (const key of ["kind", "config", "regions"]) {
      const { [key]: _, ...rest } = MADE as Record<string, unknown>;
      expect(pageContent.safeParse(rest).success).toBe(false);
    }
    expect(pageContent.safeParse({ ...MADE, revision: 0 }).success).toBe(false);
    expect(pageContent.safeParse({ ...MADE, revision: 1.5 }).success).toBe(
      false,
    );
  });
});

describe("pageMove", () => {
  it("names a page to be under, and an index or the end", () => {
    expect(pageMove.parse({ parentId: ROOT, index: 2 })).toEqual({
      parentId: ROOT,
      index: 2,
    });
    expect(pageMove.parse({ parentId: ROOT }).index).toBeNull();
    expect(pageMove.safeParse({ parentId: ROOT, index: -1 }).success).toBe(
      false,
    );
    expect(pageMove.safeParse({ index: 0 }).success).toBe(false);
  });
});

describe("the paths", () => {
  it("name a page by its id in a route, and by its address in a query", () => {
    expect(pagePath.parse({ id: ROOT })).toEqual({ id: ROOT });
    expect(pagePath.safeParse({ id: "about" }).success).toBe(false);
    expect(pageAddress.parse({ path: "/about/staff" })).toEqual({
      path: "/about/staff",
    });
    expect(pageAddress.parse({ path: "/" })).toEqual({ path: "/" });
    expect(pageAddress.safeParse({ path: "about" }).success).toBe(false);
    expect(pageAddress.safeParse({}).success).toBe(false);
  });
});
