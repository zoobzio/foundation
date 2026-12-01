import { roleForm, userForm } from "@zoobzio/schema/form";
import { roleBody, userBody } from "@zoobzio/schema/wire";
import { describe, expect, it } from "vitest";

import { toRoleBody, toRoleForm, toUserBody, toUserForm } from "../../src/vm";

const USER = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  email: "ada@example.com",
  name: null,
  picture: null,
  meta: {},
  disabledAt: null,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-17T18:00:00.000Z",
  roles: [],
  scopes: [],
};

describe("a form of a user", () => {
  it("holds an empty field for what a user has none of", () => {
    const form = toUserForm(USER);
    expect(form).toEqual({ email: "ada@example.com", name: "", picture: "" });
    expect(userForm.parse(form)).toEqual(form);
  });

  it("is written as a body: trimmed, and null for an empty field", () => {
    const body = toUserBody({ email: "", name: "  Ada ", picture: "   " });
    expect(body).toEqual({ email: null, name: "Ada", picture: null });
    expect(userBody.parse(body)).toEqual(body);
  });

  it("comes back as it went", () => {
    expect(toUserBody(toUserForm(USER))).toEqual({
      email: "ada@example.com",
      name: null,
      picture: null,
    });
  });
});

describe("a form of a role", () => {
  it("holds the description as text, and writes none as null", () => {
    const form = toRoleForm({
      name: "editor",
      description: null,
      scopes: [],
    });
    expect(form).toEqual({ description: "" });
    expect(roleForm.parse(form)).toEqual(form);
    expect(toRoleBody(form)).toEqual({ description: null });
    const body = toRoleBody({ description: " Writes. " });
    expect(body).toEqual({ description: "Writes." });
    expect(roleBody.parse(body)).toEqual(body);
  });
});
