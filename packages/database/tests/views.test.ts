// The views preset, run through @bezoar/testing: the build carries the
// users it extends, and a view is one user's, of one list.
import { makeTestBezoar } from "@bezoar/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { contract } from "../.output/views/index.mjs";
import { migrations } from "../.output/views/migrations.mjs";
import { queries } from "../.output/views/queries.mjs";

let db: Awaited<ReturnType<typeof makeTestBezoar<typeof contract>>>;
let ada: string;
let grace: string;

beforeEach(async () => {
  db = await makeTestBezoar(contract, { queries, migrations });
  ada = (await db.users.create.first({ email: "ada@example.com" }))!.id;
  grace = (await db.users.create.first({ email: "grace@example.com" }))!.id;
});

afterEach(() => db.close());

describe("the build", () => {
  it("applies the users under the name they are exported by, then its own", () => {
    expect(migrations.map((migration) => migration.version)).toEqual([
      "@zoobzio/database/users/0001",
      "0001",
    ]);
    expect(Object.keys(contract.tables)).toContain("views");
    expect(Object.keys(contract.queries)).toContain("identities.user");
  });
});

describe("a view", () => {
  it("is saved under the id its maker gave it, and saved over", async () => {
    const view = { user: ada, surface: "orders", id: "v1" };
    const saved = await db.views.save.first({
      ...view,
      name: "By total",
      payload: { sort: "total", pageSize: 25 },
    });
    expect(saved).toMatchObject({
      id: "v1",
      name: "By total",
      payload: { sort: "total", pageSize: 25 },
    });

    const again = await db.views.save.first({
      ...view,
      name: "Totals",
      payload: { sort: "total", pageSize: 50 },
    });
    expect(again).toMatchObject({ name: "Totals", payload: { pageSize: 50 } });
    expect(again?.created_at).toEqual(saved?.created_at);
    expect(await db.views.list({ user: ada, surface: "orders" })).toHaveLength(
      1,
    );
  });

  it("is its user's own, and its list's", async () => {
    const payload = { sort: null };
    await db.views.save({
      user: ada,
      surface: "orders",
      id: "all",
      name: "Mine",
      payload,
    });
    await db.views.save({
      user: ada,
      surface: "people",
      id: "all",
      name: "People",
      payload,
    });
    await db.views.save({
      user: grace,
      surface: "orders",
      id: "all",
      name: "Hers",
      payload,
    });

    const views = await db.views.list({ user: ada, surface: "orders" });
    expect(views.map((view) => view.name)).toEqual(["Mine"]);

    expect(
      await db.views.delete({ user: grace, surface: "people", id: "all" }),
    ).toBe(0);
    expect(
      await db.views.delete({ user: ada, surface: "orders", id: "all" }),
    ).toBe(1);
    expect(
      await db.views.list({ user: grace, surface: "orders" }),
    ).toHaveLength(1);
  });

  it("goes when its user does", async () => {
    await db.views.save({
      user: ada,
      surface: "orders",
      id: "v1",
      name: "Mine",
      payload: {},
    });
    await db.users.delete({ id: ada });
    expect(await db.views.list({ user: ada, surface: "orders" })).toEqual([]);
  });
});
