// The endpoints of the pages, built, over the preset of the database run
// through @bezoar/testing: the tree as whoever keeps the site reads and
// writes it, and the pages that are on the site as a visitor reads them.
import type { Page, PageNode, PublishedNode } from "@zoobzio/schema/types";
import type { Log } from "open-apiary";
import type {
  Database,
  PublishedPagesProvider,
  PublishedQueries,
} from "../.output/types.mjs";

import { toPublishedPage, toPublishedTree } from "@zoobzio/utils/dto";
import { LogContract, NotFoundException, makeApiary } from "open-apiary";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  DatabaseContract,
  PagesContract,
  PublishedPagesContract,
} from "../.output/contracts.mjs";
import bundle from "../.output/index.mjs";
import manifest from "../.output/manifest.json";
import document from "../.output/openapi.json";
import { migrated, open } from "./database";

/** A log that writes nothing, so a run of the tests is quiet. */
class QuietLog implements Log {
  debug = () => {};
  info = () => {};
  warn = () => {};
  error = () => {};
}

const EDITOR = { scopes: ["pages:read", "pages:write"], user: "editor" };
const READER = { scopes: ["pages:read"], user: "reader" };

/** An id no page has. */
const NOBODY = "00000000-0000-4000-8000-000000000000";

let files: Awaited<ReturnType<typeof migrated>>;
let db: Awaited<ReturnType<typeof open>>;
let api: ReturnType<typeof makeApiary<typeof bundle>>;
let root: string;

/** Makes the engine of the preset over the database of the test. */
const serve = () => {
  const { users, identities, views, pages } = db;
  return makeApiary(bundle)
    .register(LogContract, QuietLog)
    .register(
      DatabaseContract,
      class implements Database {
        readonly users = users;
        readonly identities = identities;
        readonly views = views;
        readonly pages = pages;
      },
    );
};

/** Makes a page of the `stack` kind under another, through the API. */
const make = async (parentId: string, slug: string): Promise<Page> => {
  const { body } = await api.invoke(
    "postPages",
    { body: { parentId, slug, title: slug, kind: "stack" } },
    EDITOR,
  );
  return body;
};

const publish = (id: string) =>
  api.invoke("putPagesByIdPublished", { path: { id } }, EDITOR);

/** The tree as the admin reads it. */
const tree = async (): Promise<PageNode> =>
  (await api.invoke("getPages", {}, READER)).body;

/** The paths of a tree, each under the path of the node it is under. */
type Outline = { [path: string]: Outline };
const outline = (node: PageNode | PublishedNode): Outline => ({
  [node.path]: Object.assign({}, ...node.children.map(outline)),
});

beforeAll(async () => {
  files = await migrated();
});

beforeEach(async () => {
  db = await open(files);
  api = serve();
  root = (await tree()).id;
});

afterEach(async () => {
  await api.dispose();
  await db.close();
});

describe("the build", () => {
  it("fills both contracts of the pages itself", () => {
    expect(manifest.providers).toEqual(
      expect.arrayContaining([PagesContract.key, PublishedPagesContract.key]),
    );
    expect(PagesContract.key).toBe("zoobzio.pages");
    expect(PublishedPagesContract.key).toBe("zoobzio.pages.published");
  });

  it("asks no caller of the two the site reads by", () => {
    const { paths } = document;
    expect(paths["/published/tree"].get).not.toHaveProperty("security");
    expect(paths["/published/page"].get).not.toHaveProperty("security");
    expect(paths["/pages"].get.security).toEqual([{ bearer: ["pages:read"] }]);
    expect(paths["/pages/{id}/content"].put.security).toEqual([
      { bearer: ["pages:write"] },
    ]);
  });
});

describe("a caller", () => {
  it("reads with one scope and writes with the other", async () => {
    const body = {
      parentId: root,
      slug: "about",
      title: "About",
      kind: "stack",
    };
    expect((await api.respond("getPages", {}, undefined)).status).toBe(401);
    expect(
      (await api.respond("getPages", {}, { scopes: [], user: "x" })).status,
    ).toBe(403);
    expect((await api.respond("getPages", {}, READER)).status).toBe(200);
    expect((await api.respond("postPages", { body }, READER)).status).toBe(403);
    expect((await api.respond("postPages", { body }, EDITOR)).status).toBe(201);
  });

  it("is not asked for by what the site reads", async () => {
    await publish(root);
    expect((await api.respond("getPublishedTree", {}, undefined)).status).toBe(
      200,
    );
    expect(
      (
        await api.respond(
          "getPublishedPage",
          { query: { path: "/" } },
          undefined,
        )
      ).status,
    ).toBe(200);
  });
});

describe("the tree", () => {
  it("is the root alone, on a site that has made no page", async () => {
    expect(await tree()).toMatchObject({
      parentId: null,
      slug: "",
      path: "/",
      title: "Home",
      status: "draft",
      kind: "stack",
      revision: 1,
      children: [],
    });
  });

  it("nests each page under the one it is under, each level in order", async () => {
    const about = await make(root, "about");
    await make(root, "visit");
    await make(about.id, "staff");
    await make(about.id, "beliefs");

    expect(outline(await tree())).toEqual({
      "/": {
        "/about": { "/about/staff": {}, "/about/beliefs": {} },
        "/visit": {},
      },
    });
    const [first] = (await tree()).children;
    expect(first?.children.map((child) => child.slug)).toEqual([
      "staff",
      "beliefs",
    ]);
    expect(first).not.toHaveProperty("regions");
  });
});

describe("a page", () => {
  it("is made a draft, with what it was given and the rest filled", async () => {
    const made = await api.respond(
      "postPages",
      {
        body: {
          parentId: root,
          slug: "about",
          title: "About us",
          description: "Who we are",
          nav: false,
          kind: "sidebar",
          config: { side: "end" },
          regions: { main: [{ id: "a1", type: "prose", payload: "Hi" }] },
        },
      },
      EDITOR,
    );
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({
      parentId: root,
      slug: "about",
      position: 0,
      path: "/about",
      title: "About us",
      description: "Who we are",
      nav: false,
      status: "draft",
      kind: "sidebar",
      config: { side: "end" },
      regions: { main: [{ id: "a1", type: "prose", payload: "Hi" }] },
      revision: 1,
    });

    const bare = await make(root, "visit");
    expect(bare).toMatchObject({
      position: 1,
      description: null,
      nav: true,
      config: {},
      regions: {},
    });
    const read = await api.invoke(
      "getPagesById",
      { path: { id: bare.id } },
      READER,
    );
    expect(read.body).toEqual(bare);
  });

  it("is not made where there is no page, nor where its slug is taken", async () => {
    await make(root, "about");
    const body = { slug: "about", title: "About", kind: "stack" };

    const nowhere = await api.respond(
      "postPages",
      { body: { ...body, parentId: NOBODY } },
      EDITOR,
    );
    expect(nowhere.status).toBe(404);
    expect(nowhere.body).toMatchObject({ code: "page_not_found", id: NOBODY });

    const taken = await api.respond(
      "postPages",
      { body: { ...body, parentId: root } },
      EDITOR,
    );
    expect(taken.status).toBe(409);
    expect(taken.body).toMatchObject({ code: "path_taken" });
  });

  it("is held to a slug of one step, and blocks with an envelope", async () => {
    const body = {
      parentId: root,
      slug: "about",
      title: "About",
      kind: "stack",
    };
    for (const wrong of [
      { slug: "a/b" },
      { slug: "" },
      { kind: "" },
      { regions: { main: [{ id: "a1" }] } },
      {
        regions: {
          main: [
            { id: "a1", type: "x", payload: 1 },
            { id: "a1", type: "y", payload: 2 },
          ],
        },
      },
      { config: ["wide"] },
    ]) {
      const answer = await api.respond(
        "postPages",
        { body: { ...body, ...wrong } },
        EDITOR,
      );
      expect(answer.status).toBe(400);
    }
  });

  it("takes a new slug into the path of every page under it", async () => {
    const about = await make(root, "about");
    await make(about.id, "staff");
    await make(root, "visit");

    const renamed = await api.invoke(
      "putPagesById",
      {
        path: { id: about.id },
        body: {
          slug: "who-we-are",
          title: "Who we are",
          description: "Us",
          nav: false,
        },
      },
      EDITOR,
    );
    expect(renamed.body).toMatchObject({
      path: "/who-we-are",
      title: "Who we are",
      description: "Us",
      nav: false,
      revision: 1,
    });
    expect(outline(await tree())).toEqual({
      "/": { "/who-we-are": { "/who-we-are/staff": {} }, "/visit": {} },
    });

    const taken = await api.respond(
      "putPagesById",
      {
        path: { id: about.id },
        body: { slug: "visit", title: "Visit", description: null, nav: true },
      },
      EDITOR,
    );
    expect(taken.status).toBe(409);
    expect(taken.body).toMatchObject({ code: "path_taken" });
  });

  it("has a slug unless it is the root, which has none", async () => {
    const about = await make(root, "about");
    const body = { title: "Home", description: null, nav: true };

    const rooted = await api.respond(
      "putPagesById",
      { path: { id: root }, body: { ...body, slug: "home" } },
      EDITOR,
    );
    expect(rooted.status).toBe(409);
    expect(rooted.body).toMatchObject({ code: "page_root" });

    const empty = await api.respond(
      "putPagesById",
      { path: { id: about.id }, body: { ...body, slug: "" } },
      EDITOR,
    );
    expect(empty.status).toBe(400);

    // The root is renamed by its title, its slug as it is.
    const titled = await api.invoke(
      "putPagesById",
      { path: { id: root }, body: { ...body, slug: "", title: "Welcome" } },
      EDITOR,
    );
    expect(titled.body).toMatchObject({ path: "/", title: "Welcome" });

    const missing = await api.respond(
      "putPagesById",
      { path: { id: NOBODY }, body: { ...body, slug: "x" } },
      EDITOR,
    );
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ code: "page_not_found", id: NOBODY });
  });
});

describe("what a page is made of", () => {
  const content = {
    kind: "sidebar",
    config: { side: "end" },
    regions: {
      main: [{ id: "a1", type: "prose", payload: { text: "Hi" } }],
      aside: [],
    },
  };

  it("is written whole, over the revision that was read", async () => {
    const about = await make(root, "about");
    const written = await api.invoke(
      "putPagesByIdContent",
      { path: { id: about.id }, body: { ...content, revision: 1 } },
      EDITOR,
    );
    expect(written.body).toMatchObject({ ...content, revision: 2 });
  });

  it("is a 409 with the revision it has come to, when written since", async () => {
    const about = await make(root, "about");
    const path = { id: about.id };
    await api.invoke(
      "putPagesByIdContent",
      { path, body: { ...content, revision: 1 } },
      EDITOR,
    );

    const late = await api.respond(
      "putPagesByIdContent",
      { path, body: { kind: "stack", config: {}, regions: {}, revision: 1 } },
      EDITOR,
    );
    expect(late.status).toBe(409);
    expect(late.body).toMatchObject({ code: "page_stale", revision: 2 });
    const held = await api.invoke("getPagesById", { path }, READER);
    expect(held.body).toMatchObject({ ...content, revision: 2 });
  });

  it("is written over whatever is held when no revision is named", async () => {
    const about = await make(root, "about");
    const path = { id: about.id };
    await api.invoke("putPagesByIdContent", { path, body: content }, EDITOR);
    const again = await api.invoke(
      "putPagesByIdContent",
      { path, body: { ...content, kind: "stack" } },
      EDITOR,
    );
    expect(again.body).toMatchObject({ kind: "stack", revision: 3 });
  });

  it("is a 404 for a page that is not there, and a 400 for no block", async () => {
    const missing = await api.respond(
      "putPagesByIdContent",
      { path: { id: NOBODY }, body: content },
      EDITOR,
    );
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ code: "page_not_found", id: NOBODY });

    const wrong = await api.respond(
      "putPagesByIdContent",
      {
        path: { id: root },
        body: { ...content, regions: { main: [{ type: "prose" }] } },
      },
      EDITOR,
    );
    expect(wrong.status).toBe(400);
  });
});

describe("a move", () => {
  const move = (id: string, parentId: string, index?: number) =>
    api.respond(
      "putPagesByIdPosition",
      { path: { id }, body: { parentId, index } },
      EDITOR,
    );

  it("puts a page under another, with all it holds, and returns it there", async () => {
    const about = await make(root, "about");
    const visit = await make(root, "visit");
    const staff = await make(about.id, "staff");
    await make(staff.id, "elders");

    const moved = await move(staff.id, visit.id);
    expect(moved.status).toBe(200);
    expect(moved.body).toMatchObject({
      id: staff.id,
      parentId: visit.id,
      path: "/visit/staff",
      position: 0,
    });
    expect(outline(await tree())).toEqual({
      "/": {
        "/about": {},
        "/visit": { "/visit/staff": { "/visit/staff/elders": {} } },
      },
    });
  });

  it("orders a page among those beside it", async () => {
    await make(root, "a");
    await make(root, "b");
    const c = await make(root, "c");

    await move(c.id, root, 0);
    expect((await tree()).children.map((child) => child.slug)).toEqual([
      "c",
      "a",
      "b",
    ]);
    await move(c.id, root);
    expect((await tree()).children.map((child) => child.slug)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("says what stood in its way", async () => {
    const about = await make(root, "about");
    const staff = await make(about.id, "staff");
    await make(root, "staff");

    const missing = await move(NOBODY, root);
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ code: "page_not_found", id: NOBODY });

    const nowhere = await move(about.id, NOBODY);
    expect(nowhere.status).toBe(404);
    expect(nowhere.body).toMatchObject({ code: "page_not_found", id: NOBODY });

    const rooted = await move(root, about.id);
    expect(rooted.status).toBe(409);
    expect(rooted.body).toMatchObject({ code: "page_root" });

    const within = await move(about.id, staff.id);
    expect(within.status).toBe(409);
    expect(within.body).toMatchObject({ code: "page_within" });

    const taken = await move(staff.id, root);
    expect(taken.status).toBe(409);
    expect(taken.body).toMatchObject({ code: "path_taken" });

    expect(outline(await tree())).toEqual({
      "/": { "/about": { "/about/staff": {} }, "/staff": {} },
    });
  });
});

describe("a removal", () => {
  const remove = (id: string) =>
    api.respond("deletePagesById", { path: { id } }, EDITOR);

  it("takes a page that holds none, with a 204", async () => {
    const about = await make(root, "about");
    await make(root, "visit");
    const removed = await remove(about.id);
    expect(removed.status).toBe(204);
    expect(removed.body).toBeUndefined();
    expect(outline(await tree())).toEqual({ "/": { "/visit": {} } });
  });

  it("leaves the root, a page that holds others, and says so", async () => {
    const about = await make(root, "about");
    await make(about.id, "staff");
    await make(about.id, "beliefs");

    const held = await remove(about.id);
    expect(held.status).toBe(409);
    expect(held.body).toMatchObject({ code: "page_held", held: 2 });

    const rooted = await remove(root);
    expect(rooted.status).toBe(409);
    expect(rooted.body).toMatchObject({ code: "page_root" });

    const missing = await remove(NOBODY);
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ code: "page_not_found", id: NOBODY });
  });
});

describe("the site", () => {
  const live = () => api.respond("getPublishedTree", {}, undefined);
  const at = (path: string) =>
    api.respond("getPublishedPage", { query: { path } }, undefined);

  it("shows no page until its home is published", async () => {
    const about = await make(root, "about");
    await publish(about.id);

    expect((await live()).status).toBe(404);
    expect((await at("/")).status).toBe(404);
    expect((await at("/about")).status).toBe(404);
  });

  it("shows a page when it and every page above it are published", async () => {
    const about = await make(root, "about");
    const staff = await make(about.id, "staff");
    await make(root, "visit");
    await publish(root);
    await publish(staff.id);

    const tree = await api.invoke("getPublishedTree", {}, undefined);
    expect(outline(tree.body)).toEqual({ "/": {} });
    expect((await at("/about/staff")).status).toBe(404);

    const published = await publish(about.id);
    expect(published.body).toMatchObject({ status: "published", revision: 1 });
    const grown = await api.invoke("getPublishedTree", {}, undefined);
    expect(outline(grown.body)).toEqual({
      "/": { "/about": { "/about/staff": {} } },
    });
  });

  it("answers an address with the page whose path holds its parameters", async () => {
    const people = await make(root, "people");
    const person = await make(people.id, ":id");
    const added = await make(people.id, "new");
    for (const id of [root, people.id, person.id, added.id]) await publish(id);

    const ada = await api.invoke(
      "getPublishedPage",
      { query: { path: "/people/ada/" } },
      undefined,
    );
    expect(ada.body).toMatchObject({
      id: person.id,
      path: "/people/:id",
      params: { id: "ada" },
    });
    // A page of that very slug is taken before the parameter,
    const fresh = await api.invoke(
      "getPublishedPage",
      { query: { path: "/people/new" } },
      undefined,
    );
    expect(fresh.body).toMatchObject({ id: added.id, params: {} });
    // and a parameter is one step of the address, no more.
    expect((await at("/people/ada/lovelace")).status).toBe(404);
  });

  it("answers with a page as the site draws it, at its path", async () => {
    const about = await make(root, "about");
    await api.invoke(
      "putPagesByIdContent",
      {
        path: { id: about.id },
        body: {
          kind: "stack",
          config: {},
          regions: { main: [{ id: "a1", type: "prose", payload: "Hi" }] },
        },
      },
      EDITOR,
    );
    await publish(root);
    await publish(about.id);

    const found = await at("/about");
    expect(found.status).toBe(200);
    expect(found.body).toMatchObject({
      id: about.id,
      path: "/about",
      kind: "stack",
      regions: { main: [{ id: "a1", type: "prose", payload: "Hi" }] },
    });
    expect(found.body).not.toHaveProperty("status");
    expect(found.body).not.toHaveProperty("revision");
    expect(Object.keys(grownNode(await live()))).not.toContain("status");

    // A slash at the end of a path is not part of it.
    expect((await at("/about/")).body).toEqual(found.body);
    expect((await at("/")).body).toMatchObject({ path: "/" });
    expect((await at("/nowhere")).status).toBe(404);
    expect((await at("about")).status).toBe(400);
  });

  it("loses a page, and all under it, when the page is unpublished", async () => {
    const about = await make(root, "about");
    const staff = await make(about.id, "staff");
    await Promise.all([root, about.id, staff.id].map(publish));
    expect((await at("/about/staff")).status).toBe(200);

    const drafted = await api.invoke(
      "deletePagesByIdPublished",
      { path: { id: about.id } },
      EDITOR,
    );
    expect(drafted.body).toMatchObject({ status: "draft" });
    expect((await at("/about")).status).toBe(404);
    expect((await at("/about/staff")).status).toBe(404);
    expect((await at("/")).status).toBe(200);
  });

  it("is read by a class of the app's own, where it has one", async () => {
    // What an app whose visitors read by a role of their own puts under
    // the contract: a class over the queries of that role.
    const queries: PublishedQueries = db.pages.published;
    const asked: string[] = [];
    class VisitorPages implements PublishedPagesProvider {
      async tree() {
        asked.push("tree");
        const tree = toPublishedTree(await queries.tree());
        if (tree === null) throw new NotFoundException("no page");
        return tree;
      }

      async resolve(path: string) {
        asked.push(path);
        const row = await queries.resolve.first({ path });
        if (row === null) throw new NotFoundException("no page");
        return toPublishedPage(row);
      }
    }

    await publish(root);
    await api.dispose();
    api = serve().register(PublishedPagesContract, VisitorPages);
    expect((await live()).status).toBe(200);
    expect((await at("/")).status).toBe(200);
    expect((await at("/nowhere")).status).toBe(404);
    expect(asked).toEqual(["tree", "/", "/nowhere"]);
  });
});

/** The body of an answer, as a node of the site's tree. */
const grownNode = (answer: { body: unknown }): object =>
  typeof answer.body === "object" && answer.body !== null ? answer.body : {};
