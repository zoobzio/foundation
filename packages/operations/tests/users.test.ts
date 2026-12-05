// The endpoints of the users, built, over the preset of the database run
// through @bezoar/testing: each called as a server calls it.
import type { Log, LogData } from "open-apiary";
import type { Database } from "../.output/types.mjs";

import { LogContract, makeApiary, UnfilledContractsError } from "open-apiary";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { DatabaseContract } from "../.output/contracts.mjs";
import bundle from "../.output/index.mjs";
import manifest from "../.output/manifest.json";
import document from "../.output/openapi.json";
import { migrated, open } from "./database";

/** An id no user has. */
const NOBODY = "00000000-0000-4000-8000-000000000000";

/** The id of whoever calls. */
const CALLER = "11111111-1111-4111-8111-111111111111";

/** A caller who may do everything the preset asks a scope for. */
const ADMIN = {
  user: CALLER,
  scopes: ["users:read", "users:write", "roles:read", "roles:write"],
};

/** What the providers wrote to the log, a line each: its level, message and data. */
let lines: [level: string, message: string, data?: LogData][];

/** A log that keeps its lines for a test to read, and writes none. */
class MemoryLog implements Log {
  debug = (message: string, data?: LogData) =>
    void lines.push(["debug", message, data]);
  info = (message: string, data?: LogData) =>
    void lines.push(["info", message, data]);
  warn = (message: string, data?: LogData) =>
    void lines.push(["warn", message, data]);
  error = (message: string, data?: LogData) =>
    void lines.push(["error", message, data]);
}

let files: Awaited<ReturnType<typeof migrated>>;
let db: Awaited<ReturnType<typeof open>>;
let api: ReturnType<typeof makeApiary<typeof bundle>>;

beforeAll(async () => {
  files = await migrated();
});

beforeEach(async () => {
  db = await open(files);
  const { users, identities, views, pages } = db;
  api = makeApiary(bundle).register(
    DatabaseContract,
    class implements Database {
      readonly users = users;
      readonly identities = identities;
      readonly views = views;
      readonly pages = pages;
    },
  );
  lines = [];
  api.register(LogContract, MemoryLog);
});

afterEach(async () => {
  await api.dispose();
  await db.close();
});

/** Makes a user through the API and returns them. */
const invite = async (email: string) => {
  const { body } = await api.invoke("postUsers", { body: { email } }, ADMIN);
  return body;
};

describe("the build", () => {
  it("lists each endpoint with the scope it asks for", () => {
    expect(
      Object.fromEntries(
        manifest.endpoints.map((entry) => [
          `${entry.method} ${entry.route}`,
          entry.scopes,
        ]),
      ),
    ).toEqual({
      "GET /users": ["users:read"],
      "POST /users": ["users:write"],
      "GET /users/{id}": ["users:read"],
      "PUT /users/{id}": ["users:write"],
      "DELETE /users/{id}": ["users:write"],
      "PUT /users/{id}/meta": ["users:write"],
      "PUT /users/{id}/disabled": ["users:write"],
      "DELETE /users/{id}/disabled": ["users:write"],
      "GET /users/{id}/identities": ["users:read"],
      "DELETE /users/{id}/identities": ["users:write"],
      "PUT /users/{id}/roles/{role}": ["roles:write"],
      "DELETE /users/{id}/roles/{role}": ["roles:write"],
      "PUT /users/{id}/scopes/{scope}": ["roles:write"],
      "DELETE /users/{id}/scopes/{scope}": ["roles:write"],
      "GET /roles": ["roles:read"],
      "PUT /roles/{name}": ["roles:write"],
      "DELETE /roles/{name}": ["roles:write"],
      "PUT /roles/{name}/scopes/{scope}": ["roles:write"],
      "DELETE /roles/{name}/scopes/{scope}": ["roles:write"],
      "GET /views/{surface}": [],
      "PUT /views/{surface}/{id}": [],
      "DELETE /views/{surface}/{id}": [],
      "GET /pages": ["pages:read"],
      "POST /pages": ["pages:write"],
      "GET /pages/{id}": ["pages:read"],
      "PUT /pages/{id}": ["pages:write"],
      "DELETE /pages/{id}": ["pages:write"],
      "PUT /pages/{id}/content": ["pages:write"],
      "PUT /pages/{id}/published": ["pages:write"],
      "DELETE /pages/{id}/published": ["pages:write"],
      "PUT /pages/{id}/position": ["pages:write"],
      "GET /published/tree": [],
      "GET /published/page": [],
    });
  });

  it("leaves the database open, for the server to fill", () => {
    expect(manifest.contracts).toContain(DatabaseContract.key);
    expect(manifest.providers).not.toContain(DatabaseContract.key);
    expect(manifest.types).toBe(true);
    expect(DatabaseContract.key).toBe("zoobzio.database");
    expect(() => makeApiary(bundle).check()).toThrow(UnfilledContractsError);
    expect(() => api.check()).not.toThrow();
  });

  it("documents every endpoint", () => {
    const operations = Object.values(document.paths).flatMap((item) =>
      Object.values(item),
    );
    expect(operations).toHaveLength(manifest.endpoints.length);
  });
});

describe("a caller", () => {
  it("is refused what their scopes do not cover", async () => {
    const reader = { user: CALLER, scopes: ["users:read"] };
    expect((await api.respond("getUsers", {}, undefined)).status).toBe(401);
    expect((await api.respond("getUsers", {}, reader)).status).toBe(200);
    expect(
      (await api.respond("postUsers", { body: { email: "a@b.co" } }, reader))
        .status,
    ).toBe(403);
    // Editing users is not promoting them.
    const editor = { user: CALLER, scopes: ["users:read", "users:write"] };
    const ada = await invite("ada@example.com");
    expect(
      (
        await api.respond(
          "putUsersByIdScopesByScope",
          { path: { id: ada.id, scope: "users:write" } },
          editor,
        )
      ).status,
    ).toBe(403);
  });
});

describe("a user", () => {
  it("is made with no role and no scope, and read back", async () => {
    const { status, body } = await api.invoke(
      "postUsers",
      { body: { email: "Ada@Example.com", name: "Ada" } },
      ADMIN,
    );
    expect(status).toBe(201);
    expect(body).toMatchObject({
      email: "Ada@Example.com",
      name: "Ada",
      picture: null,
      meta: {},
      disabledAt: null,
      roles: [],
      scopes: [],
    });
    expect(
      (await api.invoke("getUsersById", { path: { id: body.id } }, ADMIN)).body,
    ).toEqual(body);
    expect((await api.invoke("getUsers", {}, ADMIN)).body).toEqual([body]);
  });

  it("cannot take the email of another, in any case", async () => {
    await invite("ada@example.com");
    const taken = await api.respond(
      "postUsers",
      { body: { email: "ADA@example.com" } },
      ADMIN,
    );
    expect(taken.status).toBe(409);
    expect(taken.body).toMatchObject({ status: 409, code: "email_taken" });

    const grace = await invite("grace@example.com");
    const renamed = await api.respond(
      "putUsersById",
      {
        path: { id: grace.id },
        body: { email: "ada@example.com", name: null, picture: null },
      },
      ADMIN,
    );
    expect(renamed.status).toBe(409);
  });

  it("is refused with a body that is not one", async () => {
    const { status } = await api.respond(
      "postUsers",
      { body: { email: "not an email" } },
      ADMIN,
    );
    expect(status).toBe(400);
  });

  it("is written whole, null clearing a member", async () => {
    const ada = await invite("ada@example.com");
    const { body } = await api.invoke(
      "putUsersById",
      {
        path: { id: ada.id },
        body: { email: null, name: "Ada", picture: "/ada.png" },
      },
      ADMIN,
    );
    expect(body).toMatchObject({
      id: ada.id,
      email: null,
      name: "Ada",
      picture: "/ada.png",
    });
  });

  it("keeps the meta the site gives it, replaced whole", async () => {
    const ada = await invite("ada@example.com");
    const path = { id: ada.id };
    await api.invoke(
      "putUsersByIdMeta",
      { path, body: { theme: "dark", pinned: [1, 2] } },
      ADMIN,
    );
    const { body } = await api.invoke(
      "putUsersByIdMeta",
      { path, body: { theme: "light" } },
      ADMIN,
    );
    expect(body.meta).toEqual({ theme: "light" });
    expect(
      (await api.respond("putUsersByIdMeta", { path, body: [1] }, ADMIN))
        .status,
    ).toBe(400);
  });

  it("is shut out and let back in, either one twice over", async () => {
    const ada = await invite("ada@example.com");
    const path = { id: ada.id };
    const out = await api.invoke("putUsersByIdDisabled", { path }, ADMIN);
    expect(out.body.disabledAt).not.toBeNull();
    const again = await api.invoke("putUsersByIdDisabled", { path }, ADMIN);
    expect(again.body.disabledAt).toBe(out.body.disabledAt);
    const back = await api.invoke("deleteUsersByIdDisabled", { path }, ADMIN);
    expect(back.body.disabledAt).toBeNull();
    expect(
      (await api.invoke("deleteUsersByIdDisabled", { path }, ADMIN)).body
        .disabledAt,
    ).toBeNull();
  });

  it("is removed, once", async () => {
    const ada = await invite("ada@example.com");
    const path = { id: ada.id };
    const gone = await api.respond("deleteUsersById", { path }, ADMIN);
    expect(gone).toEqual({ status: 204, body: undefined });
    expect((await api.respond("deleteUsersById", { path }, ADMIN)).status).toBe(
      404,
    );
  });

  it("is a 404 wherever no user has the id", async () => {
    const path = { id: NOBODY };
    const profile = { email: null, name: null, picture: null };
    const answers = await Promise.all([
      api.respond("getUsersById", { path }, ADMIN),
      api.respond("putUsersById", { path, body: profile }, ADMIN),
      api.respond("putUsersByIdMeta", { path, body: {} }, ADMIN),
      api.respond("putUsersByIdDisabled", { path }, ADMIN),
      api.respond("deleteUsersByIdDisabled", { path }, ADMIN),
      api.respond(
        "putUsersByIdScopesByScope",
        { path: { ...path, scope: "users:read" } },
        ADMIN,
      ),
    ]);
    expect(answers.map((answer) => answer.status)).toEqual(
      answers.map(() => 404),
    );
    expect(answers[0]?.body).toEqual({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail: `no user with id ${NOBODY}`,
      code: "user_not_found",
      id: NOBODY,
    });
  });
});

describe("an identity", () => {
  const google = { issuer: "https://accounts.google.com", subject: "g-1" };

  it("is listed with its user, and unlinked by them alone", async () => {
    const ada = await invite("ada@example.com");
    const grace = await invite("grace@example.com");
    // An invited user has none yet, and neither has an id no user has.
    for (const path of [{ id: ada.id }, { id: NOBODY }]) {
      expect(
        (await api.invoke("getUsersByIdIdentities", { path }, ADMIN)).body,
      ).toEqual([]);
    }

    await db.identities.link.first({
      ...google,
      id: ada.id,
      meta: { hd: "x" },
    });
    const { body } = await api.invoke(
      "getUsersByIdIdentities",
      { path: { id: ada.id } },
      ADMIN,
    );
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ ...google, meta: { hd: "x" } });
    expect(body[0]?.signedInAt).not.toBeNull();

    // The identity is not Grace's to lose.
    const stray = await api.respond(
      "deleteUsersByIdIdentities",
      { path: { id: grace.id }, query: google },
      ADMIN,
    );
    expect(stray.status).toBe(404);
    expect(await db.identities.list({ id: ada.id })).toHaveLength(1);

    const unlinked = await api.respond(
      "deleteUsersByIdIdentities",
      { path: { id: ada.id }, query: google },
      ADMIN,
    );
    expect(unlinked.status).toBe(204);
    expect(await db.identities.list({ id: ada.id })).toEqual([]);
  });
});

describe("a role", () => {
  it("is saved, described again, and listed with its scopes", async () => {
    const path = { name: "editor" };
    const made = await api.invoke("putRolesByName", { path, body: {} }, ADMIN);
    expect(made.body).toEqual({
      name: "editor",
      description: null,
      scopes: [],
    });
    for (const scope of ["content:write", "content:read", "content:write"]) {
      const granted = await api.respond(
        "putRolesByNameScopesByScope",
        { path: { ...path, scope } },
        ADMIN,
      );
      expect(granted.status).toBe(204);
    }
    // A save leaves the scopes as they are, and answers with them.
    const described = await api.invoke(
      "putRolesByName",
      { path, body: { description: "Writes content" } },
      ADMIN,
    );
    const editor = {
      name: "editor",
      description: "Writes content",
      scopes: ["content:read", "content:write"],
    };
    expect(described.body).toEqual(editor);
    expect((await api.invoke("getRoles", {}, ADMIN)).body).toEqual([editor]);
  });

  it("grants its scopes to whoever holds it, until it is taken", async () => {
    const ada = await invite("ada@example.com");
    const role = { id: ada.id, role: "editor" };
    await api.invoke(
      "putRolesByName",
      { path: { name: "editor" }, body: {} },
      ADMIN,
    );
    await api.invoke(
      "putRolesByNameScopesByScope",
      { path: { name: "editor", scope: "content:write" } },
      ADMIN,
    );
    await api.invoke("putUsersByIdRolesByRole", { path: role }, ADMIN);
    await api.invoke("putUsersByIdRolesByRole", { path: role }, ADMIN);
    await api.invoke(
      "putUsersByIdScopesByScope",
      { path: { id: ada.id, scope: "users:read" } },
      ADMIN,
    );

    const read = () =>
      api.invoke("getUsersById", { path: { id: ada.id } }, ADMIN);
    expect((await read()).body).toMatchObject({
      roles: ["editor"],
      scopes: ["content:write", "users:read"],
    });

    // A scope of a role is the role's: it is not the user's to lose.
    const theirs = await api.respond(
      "deleteUsersByIdScopesByScope",
      { path: { id: ada.id, scope: "content:write" } },
      ADMIN,
    );
    expect(theirs.status).toBe(404);

    await api.invoke("deleteUsersByIdRolesByRole", { path: role }, ADMIN);
    await api.invoke(
      "deleteUsersByIdScopesByScope",
      { path: { id: ada.id, scope: "users:read" } },
      ADMIN,
    );
    expect((await read()).body).toMatchObject({ roles: [], scopes: [] });
    expect(
      (await api.respond("deleteUsersByIdRolesByRole", { path: role }, ADMIN))
        .status,
    ).toBe(404);
  });

  it("is a 404 wherever the site has no such role", async () => {
    const ada = await invite("ada@example.com");
    const answers = await Promise.all([
      api.respond(
        "putUsersByIdRolesByRole",
        { path: { id: ada.id, role: "ghost" } },
        ADMIN,
      ),
      api.respond(
        "putRolesByNameScopesByScope",
        { path: { name: "ghost", scope: "x" } },
        ADMIN,
      ),
      api.respond(
        "deleteRolesByNameScopesByScope",
        { path: { name: "ghost", scope: "x" } },
        ADMIN,
      ),
      api.respond("deleteRolesByName", { path: { name: "ghost" } }, ADMIN),
    ]);
    expect(answers.map((answer) => answer.status)).toEqual([
      404, 404, 404, 404,
    ]);
    // An assignment says which of the two the site does not have.
    expect(answers[0]?.body).toMatchObject({
      code: "role_not_found",
      name: "ghost",
    });
    const nobody = await api.respond(
      "putUsersByIdRolesByRole",
      { path: { id: NOBODY, role: "ghost" } },
      ADMIN,
    );
    expect(nobody.body).toMatchObject({
      code: "user_not_found",
      id: NOBODY,
    });
  });

  it("goes from every user who held it when it is removed", async () => {
    const ada = await invite("ada@example.com");
    const path = { name: "editor" };
    await api.invoke("putRolesByName", { path, body: {} }, ADMIN);
    await api.invoke(
      "putUsersByIdRolesByRole",
      { path: { id: ada.id, role: "editor" } },
      ADMIN,
    );
    expect(
      (await api.respond("deleteRolesByName", { path }, ADMIN)).status,
    ).toBe(204);
    expect(
      (await api.invoke("getUsersById", { path: { id: ada.id } }, ADMIN)).body
        .roles,
    ).toEqual([]);
  });
});

describe("the log", () => {
  it("has a debug line of each call, and an info line of each change", async () => {
    const { body: ada } = await api.invoke(
      "postUsers",
      { body: { email: "ada@example.com" } },
      ADMIN,
    );
    await api.invoke("getUsersById", { path: { id: ada.id } }, ADMIN);
    expect(lines).toEqual([
      ["debug", "users.create", undefined],
      ["info", "users.created", { id: ada.id }],
      ["debug", "users.fetch", { id: ada.id }],
    ]);
  });

  it("has no email", async () => {
    const body = { email: "ada@example.com" };
    await api.respond("postUsers", { body }, ADMIN);
    await api.respond("postUsers", { body }, ADMIN);
    expect(lines.length).toBeGreaterThan(0);
    expect(JSON.stringify(lines)).not.toContain("ada@example.com");
  });
});
