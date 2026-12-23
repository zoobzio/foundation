// The pages of the preset, run through @bezoar/testing: a tree of pages
// under one root, each addressed by its path.
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { contract } from "../.output/index.mjs";
import { migrations } from "../.output/migrations.mjs";
import { migrated, open } from "./database";

let files: Awaited<ReturnType<typeof migrated>>;
let db: Awaited<ReturnType<typeof open>>;
let root: string;

/** An id no page has. */
const NOBODY = "00000000-0000-4000-8000-000000000000";

/** Makes a page of the `stack` kind under another, and returns its id. */
const make = async (parent: string, slug: string): Promise<string> => {
  const page = await db.pages.create.first({
    parent,
    slug,
    title: slug,
    description: null,
    nav: true,
    kind: "stack",
    config: {},
    regions: { main: [] },
  });
  return page!.id;
};

/** The paths of every page, in the order of the tree. */
const paths = async () => (await db.pages.tree()).map((page) => page.path);

/** The constraint that refused a write. */
const refusal = async (write: () => Promise<unknown>): Promise<unknown> => {
  try {
    await write();
  } catch (error) {
    let cause: unknown = error;
    while (typeof cause === "object" && cause !== null) {
      if ("constraint" in cause && typeof cause.constraint === "string") {
        return cause.constraint;
      }
      cause = "cause" in cause ? cause.cause : undefined;
    }
    throw error;
  }
  return undefined;
};

beforeAll(async () => {
  files = await migrated();
});

beforeEach(async () => {
  db = await open(files);
  root = (await db.pages.tree())[0]!.id;
});

afterEach(() => db.close());

describe("the build", () => {
  it("makes the pages after the users and the views", () => {
    expect(migrations.map((migration) => migration.version)).toEqual([
      "0001",
      "0002",
      "0003",
    ]);
    expect(Object.keys(contract.tables)).toContain("pages");
    expect(Object.keys(contract.queries)).toEqual(
      expect.arrayContaining(["pages.tree", "pages.published.resolve"]),
    );
  });
});

describe("the root", () => {
  it("is made with the table: a draft at `/`, under no page", async () => {
    expect(await db.pages.tree()).toMatchObject([
      {
        parent_id: null,
        slug: "",
        path: "/",
        title: "Home",
        status: "draft",
        kind: "stack",
        revision: 1,
      },
    ]);
    expect(await db.pages.fetch.first({ id: root })).toMatchObject({
      config: {},
      regions: {},
    });
  });

  it("is neither removed, moved, nor given a slug", async () => {
    const about = await make(root, "about");

    expect(await db.pages.delete.first({ id: root })).toEqual({
      found: true,
      root: true,
      held: 1,
    });
    expect(await db.pages.move.first({ id: root, parent: about })).toEqual({
      found: true,
      root: true,
      parent_found: true,
      within: true,
    });
    expect(
      await refusal(() =>
        db.pages.update({
          id: root,
          slug: "home",
          title: "Home",
          description: null,
          nav: true,
        }),
      ),
    ).toBe("pages_slug_root");
    expect(await paths()).toEqual(["/", "/about"]);
  });
});

describe("a page", () => {
  it("is made under another, after the pages there, a draft", async () => {
    const about = await db.pages.create.first({
      parent: root,
      slug: "about",
      title: "About us",
      description: "Who we are",
      nav: false,
      kind: "stack",
      config: { width: "narrow" },
      regions: { main: [{ id: "a1", type: "prose", payload: {} }] },
    });
    expect(about).toMatchObject({
      parent_id: root,
      slug: "about",
      position: 0,
      path: "/about",
      title: "About us",
      description: "Who we are",
      nav: false,
      status: "draft",
      kind: "stack",
      config: { width: "narrow" },
      regions: { main: [{ id: "a1", type: "prose", payload: {} }] },
      revision: 1,
    });

    const staff = await make(about!.id, "staff");
    const visit = await make(root, "visit");
    expect(await db.pages.fetch.first({ id: staff })).toMatchObject({
      path: "/about/staff",
      position: 0,
    });
    expect(await db.pages.fetch.first({ id: visit })).toMatchObject({
      path: "/visit",
      position: 1,
    });
  });

  it("is not made under a page there is none of", async () => {
    expect(
      await db.pages.create.first({
        parent: NOBODY,
        slug: "about",
        title: "About",
        description: null,
        nav: true,
        kind: "stack",
        config: {},
        regions: {},
      }),
    ).toBeNull();
  });

  it("has a slug of its own among those beside it, one step long", async () => {
    const about = await make(root, "about");
    await make(about, "staff");
    await make(root, "staff");

    expect(await refusal(() => make(root, "about"))).toBe("pages_path_taken");
    expect(await refusal(() => make(root, "a/b"))).toBe("pages_slug_step");
    expect(await refusal(() => make(root, ".."))).toBe("pages_slug_step");
    expect(await refusal(() => make(root, ""))).toBe("pages_slug_root");
  });

  it("takes the pages under it along when it is renamed", async () => {
    const about = await make(root, "about");
    const staff = await make(about, "staff");
    await make(staff, "elders");
    await make(root, "about-town");

    const renamed = await db.pages.update.first({
      id: about,
      slug: "who-we-are",
      title: "Who we are",
      description: null,
      nav: true,
    });
    expect(renamed).toMatchObject({
      path: "/who-we-are",
      title: "Who we are",
      revision: 1,
    });
    expect(await paths()).toEqual([
      "/",
      "/who-we-are",
      "/who-we-are/staff",
      "/who-we-are/staff/elders",
      "/about-town",
    ]);
    expect(
      await db.pages.update.first({
        id: NOBODY,
        slug: "x",
        title: "X",
        description: null,
        nav: true,
      }),
    ).toBeNull();
  });
});

describe("what a page is made of", () => {
  const made = {
    kind: "sidebar",
    config: { side: "end" },
    regions: { main: [], aside: [{ id: "b1", type: "list", payload: {} }] },
  };

  it("is written whole, over the revision that was read", async () => {
    const about = await make(root, "about");

    const written = await db.pages.write.first({
      id: about,
      revision: 1,
      ...made,
    });
    expect(written).toMatchObject({ ...made, revision: 2 });

    // A second writer, who read the first revision: nothing is written,
    // and the page is as the first left it.
    expect(
      await db.pages.write.first({
        id: about,
        revision: 1,
        kind: "stack",
        config: {},
        regions: {},
      }),
    ).toBeNull();
    expect(await db.pages.fetch.first({ id: about })).toMatchObject({
      ...made,
      revision: 2,
    });
  });

  it("is written over whatever is held when no revision is given", async () => {
    const about = await make(root, "about");
    await db.pages.write({ id: about, revision: 1, ...made });

    const written = await db.pages.write.first({
      id: about,
      revision: null,
      kind: "stack",
      config: {},
      regions: {},
    });
    expect(written).toMatchObject({ kind: "stack", revision: 3 });
    expect(
      await db.pages.write.first({ id: NOBODY, revision: null, ...made }),
    ).toBeNull();
  });
});

describe("the tree", () => {
  it("lists a page, then the pages under it, each level in order", async () => {
    const about = await make(root, "about");
    await make(root, "visit");
    await make(about, "staff");
    await make(about, "beliefs");

    expect(await paths()).toEqual([
      "/",
      "/about",
      "/about/staff",
      "/about/beliefs",
      "/visit",
    ]);
  });

  it("moves a page among those beside it", async () => {
    await make(root, "a");
    await make(root, "b");
    const c = await make(root, "c");

    expect(
      await db.pages.move.first({ id: c, parent: root, index: 0 }),
    ).toEqual({ found: true, root: false, parent_found: true, within: false });
    expect(await paths()).toEqual(["/", "/c", "/a", "/b"]);

    await db.pages.move({ id: c, parent: root, index: 1 });
    expect(await paths()).toEqual(["/", "/a", "/c", "/b"]);

    // Past the end is the end, as no index is.
    await db.pages.move({ id: c, parent: root, index: 9 });
    expect(await paths()).toEqual(["/", "/a", "/b", "/c"]);
    await db.pages.move({ id: c, parent: root, index: 0 });
    await db.pages.move({ id: c, parent: root, index: null });
    expect(await paths()).toEqual(["/", "/a", "/b", "/c"]);
    expect((await db.pages.tree()).map((page) => page.position)).toEqual([
      0, 0, 1, 2,
    ]);
  });

  it("moves a page under another, with all it holds", async () => {
    const a = await make(root, "a");
    const b = await make(root, "b");
    await make(root, "c");
    await make(a, "x");
    const y = await make(a, "y");
    await make(y, "deep");
    await make(b, "z");

    await db.pages.move({ id: y, parent: b, index: 0 });
    expect(await paths()).toEqual([
      "/",
      "/a",
      "/a/x",
      "/b",
      "/b/y",
      "/b/y/deep",
      "/b/z",
      "/c",
    ]);

    // The pages it left close up, and the pages it joined made room.
    await db.pages.move({ id: a, parent: b, index: 1 });
    expect(await paths()).toEqual([
      "/",
      "/b",
      "/b/y",
      "/b/y/deep",
      "/b/a",
      "/b/a/x",
      "/b/z",
      "/c",
    ]);
    const tree = await db.pages.tree();
    expect(
      Object.fromEntries(tree.map((page) => [page.path, page.position])),
    ).toMatchObject({ "/b": 0, "/c": 1, "/b/y": 0, "/b/a": 1, "/b/z": 2 });
  });

  it("moves no page under itself, nor where there is no page", async () => {
    const a = await make(root, "a");
    const x = await make(a, "x");
    const deep = await make(x, "deep");

    expect(await db.pages.move.first({ id: a, parent: a })).toMatchObject({
      within: true,
    });
    expect(await db.pages.move.first({ id: a, parent: deep })).toMatchObject({
      within: true,
    });
    expect(await db.pages.move.first({ id: a, parent: NOBODY })).toEqual({
      found: true,
      root: false,
      parent_found: false,
      within: false,
    });
    expect(await db.pages.move.first({ id: NOBODY, parent: root })).toEqual({
      found: false,
      root: false,
      parent_found: true,
      within: false,
    });
    expect(await paths()).toEqual(["/", "/a", "/a/x", "/a/x/deep"]);
  });

  it("refuses a move to where the slug is taken", async () => {
    const a = await make(root, "a");
    await make(a, "x");
    const x = await make(root, "x");

    expect(await refusal(() => db.pages.move({ id: x, parent: a }))).toBe(
      "pages_path_taken",
    );
    expect(await paths()).toEqual(["/", "/a", "/a/x", "/x"]);
  });

  it("removes a page that holds none, and closes up after it", async () => {
    const a = await make(root, "a");
    const b = await make(root, "b");
    await make(root, "c");
    await make(a, "x");

    expect(await db.pages.delete.first({ id: a })).toEqual({
      found: true,
      root: false,
      held: 1,
    });
    expect(await db.pages.delete.first({ id: b })).toEqual({
      found: true,
      root: false,
      held: 0,
    });
    expect(await db.pages.delete.first({ id: NOBODY })).toEqual({
      found: false,
      root: false,
      held: 0,
    });
    expect(await paths()).toEqual(["/", "/a", "/a/x", "/c"]);
    expect((await db.pages.tree()).map((page) => page.position)).toEqual([
      0, 0, 0, 1,
    ]);
  });
});

describe("the site", () => {
  /** The paths that are on the site, in the order of the tree. */
  const live = async () =>
    (await db.pages.published.tree()).map((page) => page.path);

  it("shows nothing until its home is published", async () => {
    const about = await make(root, "about");
    await db.pages.publish({ id: about });

    expect(await live()).toEqual([]);
    expect(await db.pages.published.resolve.first({ path: "/" })).toBeNull();
    expect(
      await db.pages.published.resolve.first({ path: "/about" }),
    ).toBeNull();
  });

  it("shows a page when it and every page above it are", async () => {
    const about = await make(root, "about");
    const staff = await make(about, "staff");
    await make(root, "visit");
    await db.pages.publish({ id: root });
    await db.pages.publish({ id: staff });

    expect(await live()).toEqual(["/"]);
    expect(
      await db.pages.published.resolve.first({ path: "/about/staff" }),
    ).toBeNull();

    const published = await db.pages.publish.first({ id: about });
    expect(published).toMatchObject({ status: "published", revision: 1 });
    expect(await live()).toEqual(["/", "/about", "/about/staff"]);
    expect(
      await db.pages.published.resolve.first({ path: "/about/staff" }),
    ).toMatchObject({
      id: staff,
      path: "/about/staff",
      kind: "stack",
      regions: { main: [] },
    });
    expect(
      await db.pages.published.resolve.first({ path: "/nowhere" }),
    ).toBeNull();

    // A draft takes what is under it off the site with it.
    await db.pages.unpublish({ id: about });
    expect(await live()).toEqual(["/"]);
    expect(await db.pages.fetch.first({ id: staff })).toMatchObject({
      status: "published",
    });
    expect(await db.pages.publish.first({ id: NOBODY })).toBeNull();
  });

  it("answers an address with the page whose path holds its parameters", async () => {
    const people = await make(root, "people");
    const person = await make(people, ":id");
    const books = await make(person, "books");
    const book = await make(books, ":book");
    const added = await make(people, "new");
    const featured = await make(people, "featured");
    const bio = await make(featured, "bio");
    for (const id of [
      root,
      people,
      person,
      books,
      book,
      added,
      featured,
      bio,
    ]) {
      await db.pages.publish({ id });
    }
    const at = (path: string) => db.pages.published.resolve.first({ path });

    // A page with no parameter in its path has none.
    expect(await at("/")).toMatchObject({ id: root, params: {} });
    expect(await at("/people")).toMatchObject({ id: people, params: {} });

    expect(await at("/people/ada")).toMatchObject({
      id: person,
      path: "/people/:id",
      params: { id: "ada" },
    });
    expect(await at("/people/ada/books/notes")).toMatchObject({
      id: book,
      path: "/people/:id/books/:book",
      params: { id: "ada", book: "notes" },
    });
    // A parameter is one step, and never none.
    expect(await at("/people/ada/lovelace")).toBeNull();

    // A page of that very slug is taken before a parameter,
    expect(await at("/people/new")).toMatchObject({ id: added, params: {} });
    expect(await at("/people/featured/bio")).toMatchObject({ id: bio });
    // and the parameter where the page of that slug has not the rest.
    expect(await at("/people/featured/books")).toMatchObject({
      id: books,
      params: { id: "featured" },
    });
    // A parameter's own slug is a value of it, as any step is.
    expect(await at("/people/:id")).toMatchObject({
      id: person,
      params: { id: ":id" },
    });

    // A draft takes the pages under it off the site, whatever answers.
    await db.pages.unpublish({ id: person });
    expect(await at("/people/ada")).toBeNull();
    expect(await at("/people/ada/books")).toBeNull();
    expect(await at("/people/new")).toMatchObject({ id: added });
  });
});
