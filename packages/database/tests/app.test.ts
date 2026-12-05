// An app's database built on the preset, as a site would: the kit
// resolves it by the name of the package, applies its migrations before
// the app's, and checks the app's own role against the queries of both.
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

describe("an app on the preset", () => {
  it("applies the migrations of the preset, then its own", () => {
    expect(output.sources.migrations.map((m) => m.version)).toEqual([
      "@zoobzio/database/0001",
      "@zoobzio/database/0002",
      "@zoobzio/database/0003",
      "0001",
    ]);
  });

  it("has the tables and the queries of both in one contract", () => {
    expect(Object.keys(output.contract.tables)).toEqual(
      expect.arrayContaining([
        "users",
        "identities",
        "views",
        "pages",
        "profiles",
      ]),
    );
    expect(Object.keys(output.contract.queries)).toEqual(
      expect.arrayContaining([
        "identities.user",
        "views.save",
        "pages.write",
        "pages.published.resolve",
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
        "pages.published.tree",
        "pages.published.resolve",
        "profiles.byHandle",
      ]),
    );
    // It reads the pages, and writes none of them.
    expect(allowed).not.toContain("pages.create");
    expect(allowed).not.toContain("pages.write");
    expect(allowed).not.toContain("pages.move");
    expect(allowed).not.toContain("pages.delete");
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
