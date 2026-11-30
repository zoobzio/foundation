// The users preset on its own, run through @bezoar/testing: a user is
// invited and claimed at their first sign-in, or made at it; they hold
// roles and grants, and an identity resolves to all of it.
import { makeTestBezoar } from "@bezoar/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { contract } from "../.output/users/index.mjs";
import { migrations } from "../.output/users/migrations.mjs";
import { queries } from "../.output/users/queries.mjs";

const ISSUER = "https://accounts.example.com";

let db: Awaited<ReturnType<typeof makeTestBezoar<typeof contract>>>;

beforeEach(async () => {
  db = await makeTestBezoar(contract, { queries, migrations });
});

afterEach(() => db.close());

/** An invited user. */
const invite = async (email: string | null = "Ada@Example.com") => {
  const user = await db.users.create.first({ email });
  return user!;
};

describe("the build", () => {
  it("has the six tables and no role of its own", () => {
    expect(Object.keys(contract.tables).sort()).toEqual([
      "identities",
      "role_scopes",
      "roles",
      "user_roles",
      "user_scopes",
      "users",
    ]);
    expect(contract.roles).toEqual({});
  });
});

describe("a user", () => {
  it("is made with an empty meta, no roles and no scopes", async () => {
    const { id } = await invite();
    expect(await db.users.fetch.first({ id })).toMatchObject({
      email: "Ada@Example.com",
      name: null,
      meta: {},
      disabled_at: null,
      roles: [],
      scopes: [],
    });
  });

  it("has an email no one else has, whatever its case", async () => {
    await invite("ada@example.com");
    await expect(invite("ADA@example.com")).rejects.toThrow(
      /"users.create" failed/,
    );
  });

  it("may have no email, as may another", async () => {
    await invite(null);
    await invite(null);
    expect(await db.users.list()).toHaveLength(2);
  });

  it("keeps the meta it is given, whole, and only an object", async () => {
    const { id } = await invite();
    await db.users.meta({ id, meta: { theme: "dark", density: 2 } });
    await db.users.meta({ id, meta: { theme: "light" } });
    expect((await db.users.fetch.first({ id }))?.meta).toEqual({
      theme: "light",
    });
    await expect(db.users.meta({ id, meta: "dark" })).rejects.toThrow(
      /"users.meta" failed/,
    );
  });

  it("is updated, disabled and enabled", async () => {
    const { id } = await invite();
    const updated = await db.users.update.first({
      id,
      email: "ada@example.com",
      name: "Ada Lovelace",
    });
    expect(updated).toMatchObject({ name: "Ada Lovelace", picture: null });

    expect(await db.users.disable({ id })).toBe(1);
    expect(await db.users.disable({ id })).toBe(0);
    expect((await db.users.fetch.first({ id }))?.disabled_at).toBeInstanceOf(
      Date,
    );
    expect(await db.users.enable({ id })).toBe(1);
    expect((await db.users.fetch.first({ id }))?.disabled_at).toBeNull();
  });
});

describe("an identity", () => {
  it("claims the user invited by its email, once", async () => {
    const { id } = await invite();
    const claim = {
      issuer: ISSUER,
      subject: "sub-1",
      email: "ada@example.com",
      meta: { locale: "en" },
    };
    const identity = { issuer: ISSUER, subject: "sub-1" };
    expect(await db.identities.user.first(identity)).toBeNull();
    expect(await db.identities.claim.first(claim)).toEqual({ user_id: id });
    expect(await db.identities.claim.first(claim)).toBeNull();

    expect(await db.identities.user.first(identity)).toMatchObject({
      id,
      email: "Ada@Example.com",
    });
    const [linked] = await db.identities.list({ id });
    expect(linked).toMatchObject({
      issuer: ISSUER,
      subject: "sub-1",
      meta: { locale: "en" },
    });
    expect(linked?.signed_in_at).toBeInstanceOf(Date);
  });

  it("claims no one for an email no user has, or a disabled user", async () => {
    const { id } = await invite();
    const claim = { issuer: ISSUER, subject: "sub-1", meta: {} };
    expect(
      await db.identities.claim.first({ ...claim, email: "x@example.com" }),
    ).toBeNull();
    await db.users.disable({ id });
    expect(
      await db.identities.claim.first({ ...claim, email: "ada@example.com" }),
    ).toBeNull();
  });

  it("does not take over a user who has one of its issuer", async () => {
    const { id } = await invite();
    const claim = { issuer: ISSUER, email: "ada@example.com", meta: {} };
    await db.identities.claim.first({ ...claim, subject: "sub-1" });
    expect(
      await db.identities.claim.first({ ...claim, subject: "sub-2" }),
    ).toBeNull();
    // Another provider is another identity of the same user.
    expect(
      await db.identities.claim.first({
        ...claim,
        issuer: "https://login.example.org",
        subject: "sub-1",
      }),
    ).toEqual({ user_id: id });
    expect(await db.identities.list({ id })).toHaveLength(2);
  });

  it("links to a user made at sign-in, and to no second user", async () => {
    const first = await invite(null);
    const second = await invite(null);
    const identity = { issuer: ISSUER, subject: "sub-1", meta: {} };
    expect(
      await db.identities.link.first({ ...identity, id: first.id }),
    ).toEqual({ user_id: first.id });
    expect(
      await db.identities.link.first({ ...identity, id: second.id }),
    ).toBeNull();
  });

  it("marks a sign-in, is unlinked, and goes with its user", async () => {
    const { id } = await invite(null);
    const identity = { issuer: ISSUER, subject: "sub-1" };
    await db.identities.link.first({ ...identity, id, meta: {} });
    expect(
      await db.identities.seen({ ...identity, meta: { hd: "example.com" } }),
    ).toBe(1);
    expect((await db.identities.list({ id }))[0]?.meta).toEqual({
      hd: "example.com",
    });

    expect(await db.identities.unlink(identity)).toBe(1);
    expect(await db.identities.user.first(identity)).toBeNull();

    await db.identities.link.first({ ...identity, id, meta: {} });
    expect(await db.users.delete({ id })).toBe(1);
    expect(await db.identities.user.first(identity)).toBeNull();
  });
});

describe("access", () => {
  const identity = { issuer: ISSUER, subject: "sub-1" };

  /** A user who signs in, on a site with two roles. */
  const setup = async () => {
    const { id } = await invite(null);
    await db.identities.link.first({ ...identity, id, meta: {} });
    await db.users.roles.save({
      name: "editor",
      description: "Writes the site",
    });
    await db.users.roles.save({ name: "admin" });
    await db.users.roles.grant({ name: "editor", scope: "content:read" });
    await db.users.roles.grant({ name: "editor", scope: "content:write" });
    await db.users.roles.grant({ name: "admin", scope: "content:read" });
    await db.users.roles.grant({ name: "admin", scope: "users:write" });
    return id;
  };

  it("lists the roles with the scopes each grants", async () => {
    await setup();
    expect(await db.users.roles.list()).toEqual([
      {
        name: "admin",
        description: null,
        scopes: ["content:read", "users:write"],
      },
      {
        name: "editor",
        description: "Writes the site",
        scopes: ["content:read", "content:write"],
      },
    ]);
  });

  it("resolves an identity to its roles and every scope, each once", async () => {
    const id = await setup();
    await db.users.assign({ id, role: "editor" });
    await db.users.assign({ id, role: "admin" });
    await db.users.assign({ id, role: "admin" });
    await db.users.grant({ id, scope: "billing:read" });
    await db.users.grant({ id, scope: "content:read" });

    expect(await db.identities.user.first(identity)).toMatchObject({
      id,
      roles: ["admin", "editor"],
      scopes: ["billing:read", "content:read", "content:write", "users:write"],
    });
  });

  it("refuses a role the site does not have", async () => {
    const id = await setup();
    await expect(db.users.assign({ id, role: "edtior" })).rejects.toThrow(
      /"users.assign" failed/,
    );
  });

  it("takes back a role, a grant, and a scope of a role", async () => {
    const id = await setup();
    await db.users.assign({ id, role: "editor" });
    await db.users.grant({ id, scope: "billing:read" });

    expect(
      await db.users.roles.revoke({ name: "editor", scope: "content:write" }),
    ).toBe(1);
    expect(await db.users.revoke({ id, scope: "billing:read" })).toBe(1);
    // A scope of a role is not the user's own to revoke.
    expect(await db.users.revoke({ id, scope: "content:read" })).toBe(0);
    expect((await db.users.fetch.first({ id }))?.scopes).toEqual([
      "content:read",
    ]);

    expect(await db.users.unassign({ id, role: "editor" })).toBe(1);
    expect((await db.users.fetch.first({ id }))?.scopes).toEqual([]);
  });

  it("takes a deleted role from everyone who held it", async () => {
    const id = await setup();
    await db.users.assign({ id, role: "editor" });
    expect(await db.users.roles.delete({ name: "editor" })).toBe(1);
    expect(await db.users.fetch.first({ id })).toMatchObject({
      roles: [],
      scopes: [],
    });
  });
});
