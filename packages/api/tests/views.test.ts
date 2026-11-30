// The views preset, built, over the views preset of the database run
// through @bezoar/testing: a view is its caller's own, of one list.
import type { ViewsDatabase, ViewSurfaces } from "../.output/views/types.mjs";

import { makeTestBezoar } from "@bezoar/testing";
import { contract } from "@zoobzio/database/views";
import { migrations } from "@zoobzio/database/views/migrations";
import { queries } from "@zoobzio/database/views/queries";
import { makeApiary } from "open-apiary";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import {
  ViewsDatabaseContract,
  ViewSurfacesContract,
} from "../.output/views/contracts.mjs";
import bundle from "../.output/views/index.mjs";
import manifest from "../.output/views/manifest.json";

/** The lists of a site that names them, each by what a view of it holds. */
const SCHEMAS: { [surface: string]: z.ZodType } = {
  orders: z.object({
    sort: z.string().nullable(),
    pageSize: z.number().default(10),
  }),
};

/** The surfaces of a site that names its lists. */
class NamedSurfaces implements ViewSurfaces {
  schema = (surface: string) => SCHEMAS[surface];
}

let db: Awaited<ReturnType<typeof makeTestBezoar<typeof contract>>>;
let api: ReturnType<typeof makeApiary<typeof bundle>>;
let ada: { scopes: string[]; user: string };
let grace: { scopes: string[]; user: string };

/** Makes the service of the preset over the database of the test. */
const serve = () => {
  const { views } = db;
  return makeApiary(bundle).register(
    ViewsDatabaseContract,
    class implements ViewsDatabase {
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
      manifest.endpoints.map((entry) => [
        entry.method,
        entry.route,
        entry.scopes,
      ]),
    ).toEqual([
      ["DELETE", "/views/{surface}/{id}", []],
      ["GET", "/views/{surface}", []],
      ["PUT", "/views/{surface}/{id}", []],
    ]);
  });

  it("fills the surfaces itself and leaves the database open", () => {
    expect(manifest.services).toEqual([ViewSurfacesContract.key]);
    expect(manifest.contracts).toEqual([
      ViewsDatabaseContract.key,
      ViewSurfacesContract.key,
    ]);
    expect(ViewsDatabaseContract.key).toBe("zoobzio.views.database");
  });
});

describe("a caller", () => {
  it("is a 401 when they are no user", async () => {
    const path = { surface: "orders", id: "v1" };
    const body = { name: "Mine", payload: {} };
    for (const caller of [{ scopes: [] }, { scopes: [], user: "ada" }]) {
      const answers = await Promise.all([
        api.respond("getViewsBySurface", { path }, caller),
        api.respond("putViewsBySurfaceById", { path, body }, caller),
        api.respond("deleteViewsBySurfaceById", { path }, caller),
      ]);
      expect(answers.map((answer) => answer.status)).toEqual([401, 401, 401]);
    }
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

describe("the surfaces of a site", () => {
  beforeEach(async () => {
    await api.dispose();
    api = serve().register(ViewSurfacesContract, NamedSurfaces);
  });

  it("hold a payload to the schema of its list, and save what it returns", async () => {
    const path = { surface: "orders", id: "v1" };
    const refused = await api.respond(
      "putViewsBySurfaceById",
      { path, body: { name: "Mine", payload: { sort: 1 } } },
      ada,
    );
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ error: "invalid" });
    expect(await db.views.list({ user: ada.user, surface: "orders" })).toEqual(
      [],
    );

    const { body } = await api.invoke(
      "putViewsBySurfaceById",
      { path, body: { name: "Mine", payload: { sort: null } } },
      ada,
    );
    expect(body.payload).toEqual({ sort: null, pageSize: 10 });
  });

  it("answer a list the site does not have with a 404", async () => {
    const path = { surface: "customers", id: "v1" };
    const answers = await Promise.all([
      api.respond("getViewsBySurface", { path }, ada),
      api.respond(
        "putViewsBySurfaceById",
        { path, body: { name: "Mine", payload: {} } },
        ada,
      ),
      api.respond("deleteViewsBySurfaceById", { path }, ada),
    ]);
    expect(answers.map((answer) => answer.status)).toEqual([404, 404, 404]);
  });
});
