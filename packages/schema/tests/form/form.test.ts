import { describe, expect, it } from "vitest";

import { roleForm, userForm } from "../../src/form";

describe("userForm", () => {
  it("holds each field as text, empty for one that is cleared", () => {
    const form = { email: "", name: "", picture: "" };
    expect(userForm.parse(form)).toEqual(form);
    expect(userForm.parse({ ...form, email: "ada@example.com" }).email).toBe(
      "ada@example.com",
    );
  });

  it("refuses an email that is not one, and a field that is not text", () => {
    const form = { email: "", name: "", picture: "" };
    expect(userForm.safeParse({ ...form, email: "ada" }).success).toBe(false);
    expect(userForm.safeParse({ ...form, name: null }).success).toBe(false);
  });
});

describe("roleForm", () => {
  it("holds the description as text", () => {
    expect(roleForm.parse({ description: "" })).toEqual({ description: "" });
    expect(roleForm.safeParse({ description: null }).success).toBe(false);
  });
});
