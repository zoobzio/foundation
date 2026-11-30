// The data validators are the ones bezoar builds from the contracts of
// `@zoobzio/database`: a row is named by its columns, holds a `Date` for a
// timestamp, and has no member the query does not return.
import type { contract as users } from "@zoobzio/database/users";
import type { contract as views } from "@zoobzio/database/views";
import type { Arguments, Row } from "bezoar";
import type {
  RoleBareRow,
  RoleRow,
  UserArguments,
  UserBareRow,
  UserRow,
  ViewArguments,
  ViewRow,
} from "../../src/types";

import { describe, expect, expectTypeOf, it } from "vitest";

import {
  identityKeyArguments,
  identityRow,
  roleArguments,
  roleRow,
  userArguments,
  userBareRow,
  userDraftArguments,
  userMetaArguments,
  userRow,
  usersSchema,
  viewArguments,
  viewRow,
  viewsSchema,
} from "../../src/data";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";
const NOW = new Date("2026-10-17T18:00:00.000Z");

const BARE = {
  id: ID,
  email: "ada@example.com",
  name: null,
  picture: null,
  meta: {},
  disabled_at: null,
  created_at: NOW,
  updated_at: NOW,
};

describe("the rows of a user", () => {
  it("are named by their columns, with a Date for a timestamp", () => {
    const row = { ...BARE, roles: ["editor"], scopes: ["users:read"] };
    expect(userRow.parse(row)).toEqual(row);
    expect(
      userRow.safeParse({ ...row, created_at: NOW.toISOString() }).success,
    ).toBe(false);
  });

  it("differ by query: a write returns no roles and no scopes", () => {
    expect(userBareRow.parse(BARE)).toEqual(BARE);
    expect(userRow.safeParse(BARE).success).toBe(false);
    expect(userBareRow.safeParse({ ...BARE, roles: [] }).success).toBe(false);
  });

  it("are the types of the contract, for each query that returns them", () => {
    expectTypeOf<UserRow>().toEqualTypeOf<Row<typeof users, "users.fetch">>();
    expectTypeOf<UserRow>().toEqualTypeOf<Row<typeof users, "users.list">>();
    expectTypeOf<UserBareRow>().toEqualTypeOf<
      Row<typeof users, "users.update">
    >();
    expectTypeOf<RoleRow>().toEqualTypeOf<
      Row<typeof users, "users.roles.list">
    >();
    expectTypeOf<RoleBareRow>().toEqualTypeOf<
      Row<typeof users, "users.roles.save">
    >();
    expectTypeOf<ViewRow>().toEqualTypeOf<Row<typeof views, "views.save">>();
  });
});

describe("the arguments", () => {
  it("take a nullable slot as null or left out, and no key but a slot", () => {
    expect(userDraftArguments.parse({ email: "ada@example.com" })).toEqual({
      email: "ada@example.com",
    });
    expect(userDraftArguments.safeParse({ nickname: "ada" }).success).toBe(
      false,
    );
    expect(
      userArguments.parse({ id: ID, email: null, name: "Ada", picture: null }),
    ).toEqual({ id: ID, email: null, name: "Ada", picture: null });
    expect(userArguments.safeParse({ email: null }).success).toBe(false);
  });

  it("are the types of the contract", () => {
    expectTypeOf<UserArguments>().toEqualTypeOf<
      Arguments<typeof users, "users.update">
    >();
    expectTypeOf<ViewArguments>().toEqualTypeOf<
      Arguments<typeof views, "views.save">
    >();
  });

  it("cover the meta of a user, a role, an identity and a view", () => {
    expect(userMetaArguments.safeParse({ id: ID, meta: {} }).success).toBe(
      true,
    );
    expect(roleArguments.safeParse({ name: "editor" }).success).toBe(true);
    expect(
      identityKeyArguments.safeParse({ issuer: "i", subject: "s" }).success,
    ).toBe(true);
    expect(
      viewArguments.safeParse({
        user: ID,
        surface: "orders",
        id: "v1",
        name: "Mine",
        payload: { sort: "total" },
      }).success,
    ).toBe(true);
    expect(viewArguments.safeParse({ user: "ada" }).success).toBe(false);
  });
});

describe("the other rows", () => {
  it("are an identity, a role and a view as stored", () => {
    expect(
      identityRow.safeParse({
        issuer: "i",
        subject: "s",
        meta: {},
        signed_in_at: null,
        created_at: NOW,
      }).success,
    ).toBe(true);
    expect(
      roleRow.safeParse({ name: "editor", description: null, scopes: [] })
        .success,
    ).toBe(true);
    expect(
      viewRow.safeParse({
        id: "v1",
        name: "Mine",
        payload: null,
        created_at: NOW,
        updated_at: NOW,
      }).success,
    ).toBe(true);
  });
});

describe("the schemas", () => {
  it("reach every query of a preset by its name", () => {
    expect(usersSchema.check.query("identities.claim")).toBe(true);
    expect(usersSchema.check.query("views.list")).toBe(false);
    expect(viewsSchema.check.query("views.list")).toBe(true);
    expect(viewsSchema.check.query("users.fetch")).toBe(true);
  });
});
