// An app's API built on the preset, as a site would: the kit resolves it
// by the name of the package, serves its endpoints beside the app's own,
// and one container fills the contracts of both. The fixture has the layout the kit fixes: its endpoints under
// `src/endpoints`, and the `exports` of what the build writes.
import { mkdir, rm, symlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { makeTestBezoar } from "@bezoar/testing";
import { build } from "@open-apiary/kit";
import { contract } from "@zoobzio/database";
import { migrations } from "@zoobzio/database/migrations";
import { queries } from "@zoobzio/database/queries";
import { LogContract, makeApiary, UnfilledContractsError } from "open-apiary";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import preset from "../.output/manifest.json";

const root = fileURLToPath(new URL("./fixtures/app/", import.meta.url));

/** The package, as the fixture depends on it: a link to this one. */
const scope = `${root}node_modules/@zoobzio`;

beforeAll(async () => {
  await rm(`${root}node_modules`, { recursive: true, force: true });
  await mkdir(scope, { recursive: true });
  await symlink(
    fileURLToPath(new URL("../", import.meta.url)),
    `${scope}/operations`,
  );
  await build({ root });
});

afterAll(async () => {
  for (const directory of ["node_modules", ".output", ".apiary"]) {
    await rm(`${root}${directory}`, { recursive: true, force: true });
  }
});

describe("an app on the preset", () => {
  it("serves the endpoints of the preset beside its own", async () => {
    const { default: manifest } = await import(`${root}.output/manifest.json`, {
      with: { type: "json" },
    });
    const ids = manifest.endpoints.map((entry: { id: string }) => entry.id);
    expect(ids).toEqual(
      [...preset.endpoints.map((entry) => entry.id), "getHealth"].sort(),
    );
    expect(manifest.providers).toEqual([
      "zoobzio.pages",
      "zoobzio.pages.published",
      "zoobzio.roles",
      "zoobzio.users",
      "zoobzio.views",
    ]);
    expect(manifest.contracts).toEqual([
      "zoobzio.database",
      "zoobzio.pages",
      "zoobzio.pages.published",
      "zoobzio.roles",
      "zoobzio.users",
      "zoobzio.views",
    ]);
    expect(manifest.types).toBe(true);
  });

  it("holds no copy of the preset: a route exports the preset's again", async () => {
    const { readFile } = await import("node:fs/promises");
    const route = await readFile(`${root}.output/routes/getUsers.mjs`, "utf8");
    expect(route).toContain('"@zoobzio/operations/routes/getUsers"');
    expect(route).not.toContain("handle(");
  });

  it("binds the scopes of the preset to its own security scheme", async () => {
    const { default: document } = await import(`${root}.output/openapi.json`, {
      with: { type: "json" },
    });
    expect(document.paths["/users"].get.security).toEqual([
      { session: ["users:read"] },
    ]);
    expect(Object.keys(document.paths)).toEqual(
      expect.arrayContaining([
        "/health",
        "/roles",
        "/views/{surface}",
        "/pages/{id}/content",
        "/published/page",
      ]),
    );
  });

  it("exports the contracts of the preset from its own module", async () => {
    const contracts = await import(`${root}.output/contracts.mjs`);
    expect(Object.keys(contracts).sort()).toEqual([
      "DatabaseContract",
      "PagesContract",
      "PublishedPagesContract",
      "RolesContract",
      "UsersContract",
      "ViewsContract",
    ]);
  });

  it("fails its check until a class fills the database of the preset", async () => {
    const { default: bundle } = await import(`${root}.output/index.mjs`);
    const check = () => makeApiary(bundle).check();
    expect(check).toThrow(UnfilledContractsError);
    expect(check).toThrow(
      expect.objectContaining({
        contracts: ["zoobzio.database"],
      }),
    );
  });

  it("runs the preset over a database, and its own endpoint in place of the preset's", async () => {
    const { default: bundle } = await import(`${root}.output/index.mjs`);
    const { DatabaseContract } = await import(`${root}.output/contracts.mjs`);
    const db = await makeTestBezoar(contract, { queries, migrations });
    // The bundle is built here, so the engine is called by id, untyped.
    // An app fills the database with a class under its `providers/`: the
    // test registers one, since its database is made here.
    const api = makeApiary(bundle).register(
      DatabaseContract,
      class {
        readonly users = db.users;
        readonly identities = db.identities;
        readonly views = db.views;
        readonly pages = db.pages;
      },
    );
    // A log that writes nothing, so a run of the tests is quiet.
    api.register(
      LogContract,
      class {
        debug = () => {};
        info = () => {};
        warn = () => {};
        error = () => {};
      },
    );
    try {
      expect(() => api.check()).not.toThrow();
      const admin = {
        user: "11111111-1111-4111-8111-111111111111",
        scopes: ["users:read", "users:write"],
      };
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
