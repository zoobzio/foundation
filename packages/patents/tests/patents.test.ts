// The built preset, as an app's contract and its code read it.
import { defineSchema } from "letters-patent";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type Contract, contract } from "../.output/config.mjs";
import { type Scope, isScope, roles, scopes } from "../.output/index.mjs";
import { issuers } from "../.output/issuers.mjs";
import { manifest } from "../.output/manifest.mjs";

describe("the preset", () => {
  it("names the scopes of the users, the roles and the pages", () => {
    expect(scopes).toEqual([
      "users:read",
      "users:write",
      "roles:read",
      "roles:write",
      "pages:read",
      "pages:write",
    ]);
    expect(isScope("roles:write")).toBe(true);
    expect(isScope("views:read")).toBe(false);
    expectTypeOf<Scope>().toEqualTypeOf<
      | "users:read"
      | "users:write"
      | "roles:read"
      | "roles:write"
      | "pages:read"
      | "pages:write"
    >();
  });

  it("names no role, no issuer and no meta: each is the site's to say", () => {
    expect(roles).toEqual([]);
    expect(issuers).toEqual([]);
    expect(contract.meta).toEqual({});
    expectTypeOf<Contract["roles"]>().toEqualTypeOf<readonly []>();
  });

  it("requests what a user is known by, and requires none of it", () => {
    expect(manifest.claims.map((claim) => [claim.id, claim.essential])).toEqual(
      [
        ["email", false],
        ["email_verified", false],
        ["name", false],
        ["picture", false],
      ],
    );
  });

  it("describes every scope and claim", () => {
    for (const entry of [...manifest.scopes, ...manifest.claims]) {
      expect(entry).toHaveProperty("description", expect.any(String));
    }
  });

  it("derives a schema that rules a user", () => {
    const schema = defineSchema<Contract>(contract);
    expect(
      schema.check.user({ sub: "u", scopes: ["users:read"], meta: {} }),
    ).toBe(true);
    expect(
      schema.check.user({ sub: "u", scopes: ["users:delete"], meta: {} }),
    ).toBe(false);
  });
});
