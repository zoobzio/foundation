import { describe, expect, it } from "vitest";

import { identity, identityKey } from "../../src/wire/identity";

const IDENTITY = {
  issuer: "https://accounts.example.com",
  subject: "1184920443",
  meta: {},
  signedInAt: null,
  createdAt: "2026-10-17T18:00:00.000Z",
};

describe("identity", () => {
  it("accepts an identity, signed in with or not yet", () => {
    expect(identity.parse(IDENTITY)).toEqual(IDENTITY);
    const seen = { ...IDENTITY, signedInAt: "2026-10-18T09:30:00.000Z" };
    expect(identity.parse(seen)).toEqual(seen);
  });
});

describe("identityKey", () => {
  it("needs an issuer and a subject, neither empty", () => {
    const key = { issuer: IDENTITY.issuer, subject: IDENTITY.subject };
    expect(identityKey.parse(key)).toEqual(key);
    expect(identityKey.safeParse({ ...key, subject: "" }).success).toBe(false);
    expect(identityKey.safeParse({ issuer: key.issuer }).success).toBe(false);
  });
});
