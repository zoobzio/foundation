// The endpoints of the views, built, over the preset of the database run
// through @bezoar/testing: a view is its caller's own, of one list.
import type { Log } from "open-apiary";
import type { Database, ViewsService } from "../.output/types.mjs";

import { makeTestBezoar } from "@bezoar/testing";
import { contract } from "@zoobzio/database";
import { migrations } from "@zoobzio/database/migrations";
import { queries } from "@zoobzio/database/queries";
import { LogContract, makeApiary } from "open-apiary";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DatabaseContract, ViewsContract } from "../.output/contracts.mjs";
import bundle from "../.output/index.mjs";
import manifest from "../.output/manifest.json";
import document from "../.output/openapi.json";

/** A log that writes nothing, so a run of the tests is quiet. */
class QuietLog implements Log {
  debug = () => {};
  info = () => {};
  warn = () => {};
  error = () => {};
}

let db: Awaited<ReturnType<typeof makeTestBezoar<typeof contract>>>;
let api: ReturnType<typeof makeApiary<typeof bundle>>;
let ada: { scopes: string[]; user: string };
let grace: { scopes: string[]; user: string };

/** Makes the service of the preset over the database of the test. */
const serve = () => {
  const { users, identities, views } = db;
  return makeApiary(bundle)
    .register(LogContract, QuietLog)
    .register(
      DatabaseContract,
      class implements Database {
        readonly users = users;
        readonly identities = identities;
        readonly views = views;
      },
    );
};

beforeEach(async () => {
  db = await makeTestBezoar(contract, { queries, migrations });
  const make = async (email: string) => ({
    scopes: [],
    user: (await db.users.create.first({ email }))!.id,
  });
  ada = await make("ada@example.com");
  grace = await make("grace@example.com");
  api = serve();
});

afterEach(async () => {
  await api.dispose();
  await db.close();
});

describe("the build", () => {
  it("has the three endpoints, none behind a scope", () => {
    expect(
      manifest.endpoints
        .filter((entry) => entry.tags.includes("views"))
        .map((entry) => [entry.method, entry.route, entry.scopes]),
    ).toEqual([
      ["DELETE", "/views/{surface}/{id}", []],
      ["GET", "/views/{surface}", []],
      ["PUT", "/views/{surface}/{id}", []],
    ]);
  });

  it("fills the views itself and leaves the database open", () => {
    expect(manifest.services).toContain(ViewsContract.key);
    expect(manifest.services).not.toContain(DatabaseContract.key);
    expect(manifest.contracts).toEqual([
      DatabaseContract.key,
      "zoobzio.roles",
      "zoobzio.users",
      ViewsContract.key,
    ]);
    expect(ViewsContract.key).toBe("zoobzio.views");
  });
});

describe("a caller", () => {
  it("is a 401 when there is none, and needs no scope", async () => {
    const path = { surface: "orders", id: "v1" };
    const body = { name: "Mine", payload: {} };
    const answers = await Promise.all([
      api.respond("getViewsBySurface", { path }, undefined),
      api.respond("putViewsBySurfaceById", { path, body }, undefined),
      api.respond("deleteViewsBySurfaceById", { path }, undefined),
    ]);
    expect(answers.map((answer) => answer.status)).toEqual([401, 401, 401]);
    expect(answers[0]?.body).toMatchObject({ code: "unauthorized" });
    expect((await api.respond("getViewsBySurface", { path }, ada)).status).toBe(
      200,
    );
  });

  it("is in the document of each endpoint, with no scope", () => {
    const operations = Object.values(document.paths)
      .flatMap((item) => Object.values(item))
      .filter((operation) => operation.tags.includes("views"));
    expect(operations).toHaveLength(3);
    expect(operations.map((operation) => operation.security)).toEqual(
      operations.map(() => [{ bearer: [] }]),
    );
  });
});

describe("a view", () => {
  const path = { surface: "orders", id: "v1" };

  it("is saved under the id its maker gave it, and saved over", async () => {
    const saved = await api.invoke(
      "putViewsBySurfaceById",
      { path, body: { name: "By total", payload: { sort: "total" } } },
      ada,
    );
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({
      id: "v1",
      name: "By total",
      payload: { sort: "total" },
    });

    const over = await api.invoke(
      "putViewsBySurfaceById",
      { path, body: { name: "Recent", payload: ["created", 25] } },
      ada,
    );
    expect(over.body).toMatchObject({
      name: "Recent",
      payload: ["created", 25],
    });
    expect(over.body.createdAt).toBe(saved.body.createdAt);

    const { body } = await api.invoke("getViewsBySurface", { path }, ada);
    expect(body).toEqual([over.body]);
  });

  it("is its user's own, under an id another may use too", async () => {
    const body = (name: string) => ({ name, payload: { by: name } });
    await api.invoke("putViewsBySurfaceById", { path, body: body("ada") }, ada);
    await api.invoke(
      "putViewsBySurfaceById",
      { path, body: body("grace") },
      grace,
    );
    const mine = await api.invoke("getViewsBySurface", { path }, ada);
    expect(mine.body.map((view) => view.name)).toEqual(["ada"]);

    // Ada removes hers, and Grace's stays.
    expect(
      (await api.respond("deleteViewsBySurfaceById", { path }, ada)).status,
    ).toBe(204);
    expect(
      (await api.respond("deleteViewsBySurfaceById", { path }, ada)).status,
    ).toBe(404);
    const theirs = await api.invoke("getViewsBySurface", { path }, grace);
    expect(theirs.body.map((view) => view.name)).toEqual(["grace"]);
  });

  it("is of one list, and not of another", async () => {
    const body = { name: "Mine", payload: {} };
    await api.invoke("putViewsBySurfaceById", { path, body }, ada);
    const other = await api.invoke(
      "getViewsBySurface",
      { path: { surface: "customers" } },
      ada,
    );
    expect(other.body).toEqual([]);
  });

  it("needs a name and a payload", async () => {
    for (const body of [{ name: "", payload: {} }, { name: "Mine" }]) {
      const { status } = await api.respond(
        "putViewsBySurfaceById",
        { path, body },
        ada,
      );
      expect(status).toBe(400);
    }
  });
});

describe("the views of a site", () => {
  it("are the class under the contract, which a site replaces", async () => {
    const NOW = "2026-01-01T00:00:00.000Z";
    /** Views kept nowhere: a list is empty, and a save answers with what it took. */
    class NoViews implements ViewsService {
      list = async () => [];
      save: ViewsService["save"] = async (path, body) => ({
        id: path.id,
        name: body.name,
        payload: body.payload,
        createdAt: NOW,
        updatedAt: NOW,
      });
      remove = async () => {};
    }
    await api.dispose();
    api = serve().register(ViewsContract, NoViews);

    const path = { surface: "orders", id: "v1" };
    const saved = await api.invoke(
      "putViewsBySurfaceById",
      { path, body: { name: "Mine", payload: {} } },
      ada,
    );
    expect(saved.body).toMatchObject({ id: "v1", createdAt: NOW });
    expect(await db.views.list({ user: ada.user, surface: "orders" })).toEqual(
      [],
    );
  });
});
