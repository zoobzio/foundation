// The rows of the pages, as the data validators of `@zoobzio/schema` take
// them, into what the wire validators take: a page whole, and the rows of
// a tree nested into one.
import {
  pageNodeRow,
  pageRow,
  publishedNodeRow,
  publishedPageRow,
} from "@zoobzio/schema/data";
import {
  page,
  pageNode,
  publishedNode,
  publishedPage,
} from "@zoobzio/schema/wire";
import { describe, expect, it } from "vitest";

import {
  toPage,
  toPageTree,
  toPublishedPage,
  toPublishedTree,
  toRegions,
} from "../../src/dto";

const MADE = new Date("2026-10-17T18:00:00.000Z");
const SAVED = new Date("2026-10-18T09:30:00.000Z");

/** A UUID for a number, so a test names its pages by one. */
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** A row of the tree: a page by its number, under another, at a path. */
const node = (n: number, parent: number | null, path: string, position = 0) =>
  pageNodeRow.parse({
    id: id(n),
    parent_id: parent === null ? null : id(parent),
    slug: path.slice(path.lastIndexOf("/") + 1),
    position,
    path,
    title: path,
    description: null,
    nav: true,
    status: "published",
    kind: "stack",
    revision: 1,
    created_at: MADE,
    updated_at: SAVED,
  });

const REGIONS = {
  main: [{ id: "a1", type: "prose", payload: { text: "Hi" } }],
  aside: [],
};

const ROW = pageRow.parse({
  ...node(2, 1, "/about"),
  status: "draft",
  description: "Who we are",
  nav: false,
  config: { width: "narrow" },
  regions: REGIONS,
  revision: 4,
});

describe("toPage", () => {
  it("names each column as the API does, and writes a date as ISO text", () => {
    const made = toPage(ROW);
    expect(made).toEqual({
      id: id(2),
      parentId: id(1),
      slug: "about",
      position: 0,
      path: "/about",
      title: "/about",
      description: "Who we are",
      nav: false,
      kind: "stack",
      config: { width: "narrow" },
      regions: REGIONS,
      status: "draft",
      revision: 4,
      createdAt: "2026-10-17T18:00:00.000Z",
      updatedAt: "2026-10-18T09:30:00.000Z",
    });
    expect(page.parse(made)).toEqual(made);
  });

  it("reads the root, under no page", () => {
    const made = toPage({ ...ROW, parent_id: null, slug: "", path: "/" });
    expect(made).toMatchObject({ parentId: null, slug: "", path: "/" });
    expect(page.safeParse(made).success).toBe(true);
  });
});

describe("toRegions", () => {
  it("reads each list as it was stored", () => {
    expect(toRegions(REGIONS)).toEqual(REGIONS);
    expect(toRegions({})).toEqual({});
  });

  it("reads a column that is no object as none, and a member that is no list as empty", () => {
    expect(toRegions(null)).toEqual({});
    expect(toRegions([REGIONS.main])).toEqual({});
    expect(toRegions({ main: "prose", aside: null })).toEqual({
      main: [],
      aside: [],
    });
  });

  it("leaves out a member of a list that is no block", () => {
    const [block] = REGIONS.main;
    expect(
      toRegions({ main: [null, "prose", { id: "b2" }, block, { type: "x" }] }),
    ).toEqual({ main: [block] });
  });
});

describe("toPublishedPage", () => {
  it("makes the page the site draws, with no status and no revision", () => {
    const { status: _, revision: __, created_at: ___, ...live } = ROW;
    const made = toPublishedPage(
      publishedPageRow.parse({ ...live, params: { id: "ada", odd: 1 } }),
    );
    expect(made).toEqual({
      id: id(2),
      parentId: id(1),
      slug: "about",
      position: 0,
      path: "/about",
      title: "/about",
      description: "Who we are",
      nav: false,
      kind: "stack",
      config: { width: "narrow" },
      regions: REGIONS,
      updatedAt: "2026-10-18T09:30:00.000Z",
      // What the address said of its parameters, each as text.
      params: { id: "ada" },
    });
    expect(publishedPage.parse(made)).toEqual(made);
    expect(
      toPublishedPage(publishedPageRow.parse({ ...live, params: null })).params,
    ).toEqual({});
  });
});

/** The paths of a tree, each under the path of the node it is under. */
type Outline = { [path: string]: Outline };
const outline = (
  tree: { path: string; children: unknown[] } | null,
): Outline =>
  tree === null
    ? {}
    : {
        [tree.path]: Object.assign(
          {},
          ...tree.children.map((child) =>
            outline(child as { path: string; children: unknown[] }),
          ),
        ),
      };

describe("toPageTree", () => {
  // The rows as `pages.tree` returns them: a page, then the pages under it.
  const ROWS = [
    node(1, null, "/"),
    node(2, 1, "/about", 0),
    node(3, 2, "/about/staff", 0),
    node(4, 3, "/about/staff/elders", 0),
    node(5, 2, "/about/beliefs", 1),
    node(6, 1, "/visit", 1),
  ];

  it("nests each page under the one it is under, each level in order", () => {
    const tree = toPageTree(ROWS);
    expect(outline(tree)).toEqual({
      "/": {
        "/about": {
          "/about/staff": { "/about/staff/elders": {} },
          "/about/beliefs": {},
        },
        "/visit": {},
      },
    });
    expect(tree?.children.map((child) => child.path)).toEqual([
      "/about",
      "/visit",
    ]);
    expect(tree?.children[0]?.children.map((child) => child.path)).toEqual([
      "/about/staff",
      "/about/beliefs",
    ]);
    expect(pageNode.parse(tree)).toEqual(tree);
  });

  it("makes each node what the API says a page is, without what it holds", () => {
    const tree = toPageTree([ROWS[0]!]);
    expect(tree).toEqual({
      id: id(1),
      parentId: null,
      slug: "",
      position: 0,
      path: "/",
      title: "/",
      description: null,
      nav: true,
      kind: "stack",
      status: "published",
      revision: 1,
      createdAt: "2026-10-17T18:00:00.000Z",
      updatedAt: "2026-10-18T09:30:00.000Z",
      children: [],
    });
  });

  it("keeps the order of the rows, whatever order a level came in", () => {
    // A page before the page it is under: nested all the same.
    const tree = toPageTree([ROWS[2]!, ROWS[5]!, ROWS[1]!, ROWS[0]!]);
    expect(outline(tree)).toEqual({
      "/": { "/visit": {}, "/about": { "/about/staff": {} } },
    });
  });

  it("is null for no rows, and leaves out a page whose parent is not there", () => {
    expect(toPageTree([])).toBeNull();
    expect(outline(toPageTree([ROWS[0]!, ROWS[2]!, ROWS[3]!]))).toEqual({
      "/": {},
    });
  });
});

describe("toPublishedTree", () => {
  const live = (...args: Parameters<typeof node>) => {
    const {
      status: _,
      revision: __,
      created_at: ___,
      kind: ____,
      ...row
    } = node(...args);
    return publishedNodeRow.parse(row);
  };

  it("nests the pages on the site, each as a menu lists it", () => {
    const tree = toPublishedTree([
      live(1, null, "/"),
      live(2, 1, "/about"),
      live(3, 2, "/about/staff"),
    ]);
    expect(outline(tree)).toEqual({
      "/": { "/about": { "/about/staff": {} } },
    });
    expect(tree?.children[0]).toEqual({
      id: id(2),
      parentId: id(1),
      slug: "about",
      position: 0,
      path: "/about",
      title: "/about",
      description: null,
      nav: true,
      updatedAt: "2026-10-18T09:30:00.000Z",
      children: [expect.objectContaining({ path: "/about/staff" })],
    });
    expect(publishedNode.parse(tree)).toEqual(tree);
  });

  it("is null for a site that shows nothing", () => {
    expect(toPublishedTree([])).toBeNull();
  });
});
