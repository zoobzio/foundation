// The data validators are the ones bezoar builds from the contract of
// `@zoobzio/database`: a row is named by its columns, holds a `Date` for a
// timestamp, and has no member the query does not return.
import type { contract } from "@zoobzio/database";
import type { Arguments, Row } from "bezoar";
import type {
  PageArguments,
  PageContentArguments,
  PageNodeRow,
  PageRow,
  PublishedNodeRow,
  PublishedPageRow,
  RoleRow,
  UserArguments,
  UserRow,
  ViewArguments,
  ViewRow,
} from "../../src/types";

import { describe, expect, expectTypeOf, it } from "vitest";

import {
  identityKeyArguments,
  identityRow,
  pageArguments,
  pageContentArguments,
  pageDraftArguments,
  pageMoveArguments,
  pageMovedRow,
  pageNodeRow,
  pageRemovedRow,
  pageRow,
  publishedNodeRow,
  publishedPageArguments,
  publishedPageRow,
  roleArguments,
  roleRow,
  userArguments,
  userDraftArguments,
  userMetaArguments,
  userRow,
  databaseSchema,
  viewArguments,
  viewRow,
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

  it("hold the roles and the scopes, whatever the query", () => {
    expect(userRow.safeParse(BARE).success).toBe(false);
  });

  it("are the types of the contract, for each query that returns them", () => {
    expectTypeOf<UserRow>().toEqualTypeOf<
      Row<typeof contract, "users.fetch">
    >();
    expectTypeOf<UserRow>().toEqualTypeOf<Row<typeof contract, "users.list">>();
    for (const _ of [] as (
      | "users.create"
      | "users.update"
      | "users.meta"
      | "users.disable"
      | "users.enable"
      | "identities.user"
    )[]) {
      expectTypeOf<UserRow>().toEqualTypeOf<Row<typeof contract, typeof _>>();
    }
    expectTypeOf<RoleRow>().toEqualTypeOf<
      Row<typeof contract, "users.roles.list">
    >();
    expectTypeOf<RoleRow>().toEqualTypeOf<
      Row<typeof contract, "users.roles.save">
    >();
    expectTypeOf<ViewRow>().toEqualTypeOf<Row<typeof contract, "views.save">>();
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
      Arguments<typeof contract, "users.update">
    >();
    expectTypeOf<ViewArguments>().toEqualTypeOf<
      Arguments<typeof contract, "views.save">
    >();
  });

  it("cover the meta of a user, a role, an identity and a view", () => {
    expect(userMetaArguments.safeParse({ id: ID, meta: {} }).success).toBe(
      true,
    );
    expect(roleArguments.safeParse({ name: "editor" }).success).toBe(true);
    expect(
      identityKeyArguments.safeParse({ id: ID, issuer: "i", subject: "s" })
        .success,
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

describe("the rows of a page", () => {
  const NODE = {
    id: ID,
    parent_id: null,
    slug: "",
    position: 0,
    path: "/",
    title: "Home",
    description: null,
    nav: true,
    status: "draft",
    kind: "stack",
    revision: 1,
    created_at: NOW,
    updated_at: NOW,
  };
  const PAGE = { ...NODE, config: {}, regions: { main: [] } };

  it("are a page whole, and one without what it is made of", () => {
    expect(pageRow.parse(PAGE)).toEqual(PAGE);
    expect(pageRow.safeParse(NODE).success).toBe(false);
    expect(pageNodeRow.parse(NODE)).toEqual(NODE);
    expect(pageNodeRow.safeParse(PAGE).success).toBe(false);
  });

  it("say what stood in the way of a move, and of a removal", () => {
    expect(
      pageMovedRow.safeParse({
        found: true,
        root: false,
        parent_found: true,
        within: false,
      }).success,
    ).toBe(true);
    expect(
      pageRemovedRow.safeParse({ found: true, root: false, held: 2 }).success,
    ).toBe(true);
  });

  it("carry neither a status nor a revision to the site", () => {
    const { status: _, revision: __, created_at: ___, ...placed } = PAGE;
    // With what the address said of its parameters, which the query reads.
    const live = { ...placed, params: { id: "ada" } };
    expect(publishedPageRow.parse(live)).toEqual(live);
    expect(publishedPageRow.safeParse(placed).success).toBe(false);
    expect(publishedPageRow.safeParse(PAGE).success).toBe(false);
    const { config: ____, regions: _____, kind: ______, ...node } = placed;
    expect(publishedNodeRow.parse(node)).toEqual(node);
  });

  it("are the types of the contract, for each query that returns them", () => {
    for (const _ of [] as (
      | "pages.fetch"
      | "pages.create"
      | "pages.update"
      | "pages.write"
      | "pages.publish"
      | "pages.unpublish"
    )[]) {
      expectTypeOf<PageRow>().toEqualTypeOf<Row<typeof contract, typeof _>>();
    }
    expectTypeOf<PageNodeRow>().toEqualTypeOf<
      Row<typeof contract, "pages.tree">
    >();
    expectTypeOf<PublishedPageRow>().toEqualTypeOf<
      Row<typeof contract, "pages.published.resolve">
    >();
    expectTypeOf<PublishedNodeRow>().toEqualTypeOf<
      Row<typeof contract, "pages.published.tree">
    >();
  });
});

describe("the arguments of a page", () => {
  it("take where it is made, what it is known by, and what it holds", () => {
    expect(
      pageDraftArguments.safeParse({
        parent: ID,
        slug: "about",
        title: "About",
        description: null,
        nav: true,
        kind: "stack",
        config: {},
        regions: {},
      }).success,
    ).toBe(true);
    expect(pageDraftArguments.safeParse({ slug: "about" }).success).toBe(false);
    expect(
      pageArguments.safeParse({
        id: ID,
        slug: "about",
        title: "About",
        description: null,
        nav: false,
      }).success,
    ).toBe(true);
    expect(
      pageContentArguments.safeParse({
        id: ID,
        kind: "stack",
        config: {},
        regions: {},
        revision: null,
      }).success,
    ).toBe(true);
    expect(
      pageMoveArguments.safeParse({ id: ID, parent: ID, index: 0 }).success,
    ).toBe(true);
    expect(publishedPageArguments.safeParse({ path: "/" }).success).toBe(true);
  });

  it("are the types of the contract", () => {
    expectTypeOf<PageArguments>().toEqualTypeOf<
      Arguments<typeof contract, "pages.update">
    >();
    expectTypeOf<PageContentArguments>().toEqualTypeOf<
      Arguments<typeof contract, "pages.write">
    >();
  });
});

describe("the schemas", () => {
  it("reach every query of the preset by its name", () => {
    expect(databaseSchema.check.query("identities.claim")).toBe(true);
    expect(databaseSchema.check.query("views.list")).toBe(true);
    expect(databaseSchema.check.query("users.fetch")).toBe(true);
    expect(databaseSchema.check.query("views.share")).toBe(false);
  });
});
