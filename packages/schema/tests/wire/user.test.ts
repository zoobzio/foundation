import { describe, expect, it } from "vitest";

import {
  user,
  userBody,
  userDraft,
  userMeta,
  userPath,
} from "../../src/wire/user";

const USER = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  email: "ada@example.com",
  name: "Ada Lovelace",
  picture: null,
  meta: { theme: "dark" },
  disabledAt: null,
  createdAt: "2026-10-17T18:00:00.000Z",
  updatedAt: "2026-10-18T09:30:00.000Z",
  roles: ["editor"],
  scopes: ["users:read"],
};

describe("user", () => {
  it("accepts a user as the API answers with one", () => {
    expect(user.parse(USER)).toEqual(USER);
  });

  it("needs every member, and its dates as ISO text", () => {
    for (const key of Object.keys(USER)) {
      const { [key]: _, ...rest } = USER as Record<string, unknown>;
      expect(user.safeParse(rest).success).toBe(false);
    }
    expect(user.safeParse({ ...USER, createdAt: new Date() }).success).toBe(
      false,
    );
    expect(user.safeParse({ ...USER, id: "ada" }).success).toBe(false);
  });
});

describe("userPath", () => {
  it("takes an id that is a UUID, and no other", () => {
    expect(userPath.parse({ id: USER.id })).toEqual({ id: USER.id });
    expect(userPath.safeParse({ id: "ada" }).success).toBe(false);
  });
});

describe("userBody", () => {
  it("takes each member as given, and null to clear it", () => {
    const body = { email: "ada@example.com", name: null, picture: null };
    expect(userBody.parse(body)).toEqual(body);
  });

  it("needs all three, an email that is one, and no empty text", () => {
    expect(userBody.safeParse({ email: null, name: null }).success).toBe(false);
    const body = { email: null, name: null, picture: null };
    expect(userBody.safeParse({ ...body, email: "ada" }).success).toBe(false);
    expect(userBody.safeParse({ ...body, name: "" }).success).toBe(false);
  });
});

describe("userDraft", () => {
  it("reads a member left out as null", () => {
    expect(userDraft.parse({ email: "ada@example.com" })).toEqual({
      email: "ada@example.com",
      name: null,
      picture: null,
    });
    expect(userDraft.parse({})).toEqual({
      email: null,
      name: null,
      picture: null,
    });
  });
});

describe("userMeta", () => {
  it("is a JSON object, of any shape", () => {
    expect(userMeta.parse({ theme: "dark" })).toEqual({ theme: "dark" });
    expect(userMeta.safeParse(["dark"]).success).toBe(false);
    expect(userMeta.safeParse("dark").success).toBe(false);
  });
});
