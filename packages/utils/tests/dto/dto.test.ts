// A row, as the data validators of `@zoobzio/schema` take it, into the
// model the wire validators take: each transform is held to both ends.
import {
  identityRow,
  roleBareRow,
  roleRow,
  userBareRow,
  userRow,
  viewRow,
} from "@zoobzio/schema/data";
import { identity, role, roleRecord, user, view } from "@zoobzio/schema/wire";
import { describe, expect, it } from "vitest";

import {
  toIdentity,
  toMeta,
  toNames,
  toRole,
  toRoleRecord,
  toUser,
  toView,
} from "../../src/dto";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";
const MADE = new Date("2026-10-17T18:00:00.000Z");
const SAVED = new Date("2026-10-18T09:30:00.000Z");

const BARE = userBareRow.parse({
  id: ID,
  email: "ada@example.com",
  name: null,
  picture: null,
  meta: { theme: "dark" },
  disabled_at: null,
  created_at: MADE,
  updated_at: SAVED,
});

describe("toUser", () => {
  it("names each column as the API does, and writes a date as ISO text", () => {
    const row = userRow.parse({ ...BARE, roles: ["editor"], scopes: ["a"] });
    const made = toUser(row);
    expect(made).toEqual({
      id: ID,
      email: "ada@example.com",
      name: null,
      picture: null,
      meta: { theme: "dark" },
      disabledAt: null,
      createdAt: "2026-10-17T18:00:00.000Z",
      updatedAt: "2026-10-18T09:30:00.000Z",
      roles: ["editor"],
      scopes: ["a"],
    });
    expect(user.parse(made)).toEqual(made);
  });

  it("reads the row of a write as a user with no role and no scope", () => {
    const made = toUser(BARE);
    expect(made.roles).toEqual([]);
    expect(made.scopes).toEqual([]);
    expect(user.safeParse(made).success).toBe(true);
  });

  it("writes when a user was shut out", () => {
    expect(toUser({ ...BARE, disabled_at: SAVED }).disabledAt).toBe(
      "2026-10-18T09:30:00.000Z",
    );
  });
});

describe("toIdentity", () => {
  it("makes an identity, signed in with or not yet", () => {
    const row = identityRow.parse({
      issuer: "https://accounts.example.com",
      subject: "1184920443",
      meta: { locale: "en" },
      signed_in_at: null,
      created_at: MADE,
    });
    const made = toIdentity(row);
    expect(made).toEqual({
      issuer: "https://accounts.example.com",
      subject: "1184920443",
      meta: { locale: "en" },
      signedInAt: null,
      createdAt: "2026-10-17T18:00:00.000Z",
    });
    expect(identity.parse(made)).toEqual(made);
    expect(toIdentity({ ...row, signed_in_at: SAVED }).signedInAt).toBe(
      "2026-10-18T09:30:00.000Z",
    );
  });
});

describe("toRole", () => {
  it("makes a role with the scopes it grants", () => {
    const row = roleRow.parse({
      name: "editor",
      description: null,
      scopes: ["a:read", "a:write"],
    });
    const made = toRole(row);
    expect(made).toEqual({
      name: "editor",
      description: null,
      scopes: ["a:read", "a:write"],
    });
    expect(role.parse(made)).toEqual(made);
  });

  it("makes a role as it is written from the row of a save", () => {
    const row = roleBareRow.parse({ name: "editor", description: "Writes." });
    const made = toRoleRecord(row);
    expect(made).toEqual({ name: "editor", description: "Writes." });
    expect(roleRecord.parse(made)).toEqual(made);
  });
});

describe("toView", () => {
  it("makes a view, its payload as it was stored", () => {
    const row = viewRow.parse({
      id: "v1",
      name: "By total",
      payload: { sort: "total" },
      created_at: MADE,
      updated_at: SAVED,
    });
    const made = toView(row);
    expect(made).toEqual({
      id: "v1",
      name: "By total",
      payload: { sort: "total" },
      createdAt: "2026-10-17T18:00:00.000Z",
      updatedAt: "2026-10-18T09:30:00.000Z",
    });
    expect(view.parse(made)).toEqual(made);
  });
});

describe("the columns", () => {
  it("read a meta as the object it is, and anything else as an empty one", () => {
    expect(toMeta({ a: 1 })).toEqual({ a: 1 });
    expect(toMeta(null)).toEqual({});
    expect(toMeta([1])).toEqual({});
    expect(toMeta("a")).toEqual({});
  });

  it("read an array of names without its nulls", () => {
    expect(toNames(["a", null, "b"])).toEqual(["a", "b"]);
  });
});
