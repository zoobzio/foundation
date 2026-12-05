// An app's contract built on the preset, as a site would: the kit resolves
// it by the name of the package, and puts its scopes and its claims ahead
// of the app's own, in one contract.
import { readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { build } from "@letters-patent/kit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("./fixtures/app/", import.meta.url));

let output: Awaited<ReturnType<typeof build>>;
let contract: {
  scopes: string[];
  roles: string[];
  meta: Record<string, unknown>;
};
let manifest: {
  scopes: { id: string; description?: string }[];
  claims: { id: string; essential: boolean }[];
};

beforeAll(async () => {
  output = await build({ root });
  // The contract is built here, so the modules are typed by hand.
  ({ contract } = await import(`${root}.output/config.mjs`));
  ({ manifest } = await import(`${root}.output/manifest.mjs`));
});

afterAll(() => rm(`${root}.output`, { recursive: true, force: true }));

describe("an app on the preset", () => {
  it("has the scopes of the preset, then its own, each once", () => {
    expect(contract.scopes).toEqual([
      "users:read",
      "users:write",
      "roles:read",
      "roles:write",
      "pages:read",
      "pages:write",
      "content:read",
      "content:write",
    ]);
  });

  it("lists the scopes of both in its resource metadata", async () => {
    const resource = JSON.parse(
      await readFile(`${root}.output/resource.json`, "utf8"),
    );
    expect(resource.resource).toBe("https://app.example");
    expect(resource.scopes_supported).toEqual(contract.scopes);
  });

  it("names its own roles and meta, which the preset has none of", () => {
    expect(contract.roles).toEqual(["admin", "editor"]);
    expect(contract.meta).toEqual({ plan: ["free", "pro"] });
  });

  it("requires a claim the preset only requests", () => {
    const claims = Object.fromEntries(
      manifest.claims.map((claim) => [claim.id, claim.essential]),
    );
    expect(claims).toMatchObject({
      email: true,
      email_verified: false,
      name: false,
      picture: false,
      roles: true,
      plan: true,
    });
  });

  it("describes a scope of the preset again, and keeps the rest", () => {
    const described = Object.fromEntries(
      manifest.scopes.map((scope) => [scope.id, scope.description]),
    );
    expect(described["users:read"]).toBe("View who may sign in to the admin");
    expect(described["users:write"]).toBe(
      "Add, change, disable and remove users",
    );
  });

  it("builds without a warning: it names no issuer to fall short", () => {
    expect(output.warnings).toEqual([]);
  });
});
