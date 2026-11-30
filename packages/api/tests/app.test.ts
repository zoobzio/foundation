// An app's API built on both presets, as a site would: the kit resolves
// each by the sub-path the package exports it under, serves the endpoints
// of both beside the app's own, and one container fills the contracts of
// all three. The fixture has the layout the kit fixes: its endpoints under
// `src/endpoints`, and the `exports` of what the build writes.
import { mkdir, rm, symlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { makeTestBezoar } from "@bezoar/testing";
import { build } from "@open-apiary/kit";
import { contract } from "@zoobzio/database/views";
import { migrations } from "@zoobzio/database/views/migrations";
import { queries } from "@zoobzio/database/views/queries";
import { makeApiary, UnfilledContractsError } from "open-apiary";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import users from "../.output/users/manifest.json";
import views from "../.output/views/manifest.json";

const root = fileURLToPath(new URL("./fixtures/app/", import.meta.url));

/** The package, as the fixture depends on it: a link to this one. */
const scope = `${root}node_modules/@zoobzio`;

beforeAll(async () => {
  await rm(`${root}node_modules`, { recursive: true, force: true });
  await mkdir(scope, { recursive: true });
  await symlink(fileURLToPath(new URL("../", import.meta.url)), `${scope}/api`);
  await build({ root });
});

afterAll(async () => {
  for (const directory of ["node_modules", ".output", ".apiary"]) {
    await rm(`${root}${directory}`, { recursive: true, force: true });
  }
});

describe("an app on the presets", () => {
  it("serves the endpoints of both beside its own", async () => {
    const { default: manifest } = await import(`${root}.output/manifest.json`, {
      with: { type: "json" },
    });
    const ids = manifest.endpoints.map((entry: { id: string }) => entry.id);
    expect(ids).toEqual(
      [
        ...users.endpoints.map((entry) => entry.id),
        ...views.endpoints.map((entry) => entry.id),
        "getHealth",
      ].sort(),
    );
    expect(manifest.services).toEqual(["zoobzio.views.surfaces"]);
    expect(manifest.contracts).toEqual([
      "zoobzio.users.database",
      "zoobzio.views.database",
      "zoobzio.views.surfaces",
    ]);
    expect(manifest.types).toBe(true);
  });

  it("holds no copy of a preset: a route exports the preset's again", async () => {
    const { readFile } = await import("node:fs/promises");
    const route = await readFile(`${root}.output/routes/getUsers.mjs`, "utf8");
    expect(route).toContain('"@zoobzio/api/users/routes/getUsers"');
    expect(route).not.toContain("handle(");
  });

  it("binds the scopes of a preset to its own security scheme", async () => {
    const { default: document } = await import(`${root}.output/openapi.json`, {
      with: { type: "json" },
    });
    expect(document.paths["/users"].get.security).toEqual([
      { session: ["users:read"] },
    ]);
    expect(Object.keys(document.paths)).toEqual(
      expect.arrayContaining(["/health", "/roles", "/views/{surface}"]),
    );
  });

  it("exports the contracts of both from one module", async () => {
    const contracts = await import(`${root}.output/contracts.mjs`);
    expect(Object.keys(contracts).sort()).toEqual([
      "UsersDatabaseContract",
      "ViewSurfacesContract",
      "ViewsDatabaseContract",
    ]);
  });

  it("fails its check until a class fills the database of each preset", async () => {
    const { default: bundle } = await import(`${root}.output/index.mjs`);
    const check = () => makeApiary(bundle).check();
    expect(check).toThrow(UnfilledContractsError);
    expect(check).toThrow(
      expect.objectContaining({
        contracts: ["zoobzio.users.database", "zoobzio.views.database"],
      }),
    );
  });

  it("runs both over one database, and its own endpoint in place of a preset's", async () => {
    const { default: bundle } = await import(`${root}.output/index.mjs`);
    const { UsersDatabaseContract, ViewsDatabaseContract } = await import(
      `${root}.output/contracts.mjs`
    );
    const db = await makeTestBezoar(contract, { queries, migrations });
    // The bundle is built here, so the service is called by id, untyped.
    // An app fills each database with a class under its `services/`: the
    // test registers them, since its database is made here.
    const api = makeApiary(bundle).register(
      UsersDatabaseContract,
      class {
        readonly users = db.users;
        readonly identities = db.identities;
      },
    );
    api.register(
      ViewsDatabaseContract,
      class {
        readonly views = db.views;
      },
    );
    try {
      expect(() => api.check()).not.toThrow();
      const admin = { scopes: ["users:read", "users:write"] };
      const made = await api.respond(
        "postUsers",
        { body: { email: "ada@example.com" } },
        admin,
      );
      expect(made.status).toBe(201);
      const { id } = made.body as { id: string };

      const path = { surface: "orders", id: "v1" };
      const saved = await api.respond(
        "putViewsBySurfaceById",
        { path, body: { name: "Mine", payload: { sort: "total" } } },
        { scopes: [], user: id },
      );
      expect(saved.status).toBe(200);
      expect(await db.views.list({ user: id, surface: "orders" })).toHaveLength(
        1,
      );

      // The meta endpoint is the app's: it holds the body to its schema.
      const meta = (body: unknown) =>
        api.respond("putUsersByIdMeta", { path: { id }, body }, admin);
      expect((await meta({ theme: "neon" })).status).toBe(400);
      expect(await meta({ theme: "dark" })).toEqual({
        status: 200,
        body: { theme: "dark" },
      });
      expect((await api.respond("getHealth", {}, admin)).body).toEqual({
        ok: true,
      });
    } finally {
      await api.dispose();
      await db.close();
    }
  });
});
