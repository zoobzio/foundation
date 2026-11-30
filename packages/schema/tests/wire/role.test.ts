import { describe, expect, it } from "vitest";

import {
  role,
  roleBody,
  roleRecord,
  roleScopePath,
  userRolePath,
  userScopePath,
} from "../../src/wire/role";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";

describe("role", () => {
  it("is a name, a description and the scopes it grants", () => {
    const editor = { name: "editor", description: null, scopes: ["a:read"] };
    expect(role.parse(editor)).toEqual(editor);
    expect(role.safeParse({ name: "editor", description: null }).success).toBe(
      false,
    );
  });
});

describe("roleRecord", () => {
  it("is a role as it is written, with no scopes", () => {
    expect(
      roleRecord.parse({ name: "editor", description: "Writes.", scopes: [] }),
    ).toEqual({ name: "editor", description: "Writes." });
  });
});

describe("roleBody", () => {
  it("reads a description left out as null", () => {
    expect(roleBody.parse({})).toEqual({ description: null });
    expect(roleBody.parse({ description: "Writes." })).toEqual({
      description: "Writes.",
    });
  });
});

describe("the paths", () => {
  it("name a role and a scope by text that is not empty", () => {
    expect(roleScopePath.parse({ name: "editor", scope: "a:read" })).toEqual({
      name: "editor",
      scope: "a:read",
    });
    expect(roleScopePath.safeParse({ name: "", scope: "a" }).success).toBe(
      false,
    );
  });

  it("name a user by a UUID", () => {
    expect(userRolePath.parse({ id: ID, role: "editor" })).toEqual({
      id: ID,
      role: "editor",
    });
    expect(userRolePath.safeParse({ id: "ada", role: "e" }).success).toBe(
      false,
    );
    expect(userScopePath.safeParse({ id: ID, scope: "" }).success).toBe(false);
  });
});
