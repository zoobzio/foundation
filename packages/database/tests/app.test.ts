// An app's database built on both presets, as a site would: the kit
// resolves each by the name the package exports it under, applies the
// users once, and checks the app's own role against the queries of all
// three.
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { build } from "@bezoar/kit";
import { makeTestBezoar } from "@bezoar/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("./fixtures/app/", import.meta.url));

/** What the test runs of the app's service. */
type App = {
  users: {
    create: { first(args: { email: string }): Promise<{ id: string } | null> };
  };
  profiles: {
    create(args: { user: string; handle: string }): Promise<number>;
    byHandle: { first(args: { handle: string }): Promise<unknown> };
  };
  close(): Promise<void>;
};

let output: Awaited<ReturnType<typeof build>>;

beforeAll(async () => {
  output = await build({ root });
});

afterAll(() => rm(`${root}.output`, { recursive: true, force: true }));

describe("an app on the presets", () => {
  it("applies the users once, then the views, then its own", () => {
    expect(output.sources.migrations.map((m) => m.version)).toEqual([
      "@zoobzio/database/users/0001",
      "@zoobzio/database/views/0001",
      "0001",
    ]);
  });

  it("has the tables and the queries of all three in one contract", () => {
    expect(Object.keys(output.contract.tables)).toEqual(
      expect.arrayContaining(["users", "identities", "views", "profiles"]),
    );
    expect(Object.keys(output.contract.queries)).toEqual(
      expect.arrayContaining([
        "identities.user",
        "views.save",
        "profiles.byHandle",
      ]),
    );
  });

  it("holds its role to what the role was granted", () => {
    const allowed = output.contract.roles?.app ?? [];
    expect(allowed).toEqual(
      expect.arrayContaining([
        "identities.user",
        "identities.claim",
        "identities.seen",
        "views.list",
        "views.save",
        "views.delete",
        "profiles.byHandle",
      ]),
    );
    expect(allowed).not.toContain("profiles.create");
    expect(allowed).not.toContain("users.delete");
    expect(allowed).not.toContain("users.roles.grant");
  });

  it("joins a table of its own to a user of the preset", async () => {
    const { queries } = await import(`${root}.output/queries.mjs`);
    const { migrations } = await import(`${root}.output/migrations.mjs`);
    // The contract is built here, so the service is typed by hand.
    const db = (await makeTestBezoar(output.contract, {
      queries,
      migrations,
    })) as unknown as App;
    try {
      const user = await db.users.create.first({ email: "ada@example.com" });
      await db.profiles.create({ user: user!.id, handle: "ada" });
      expect(await db.profiles.byHandle.first({ handle: "ada" })).toEqual({
        id: user!.id,
        email: "ada@example.com",
        handle: "ada",
      });
    } finally {
      await db.close();
    }
  });
});
