// Gold standard: factories. `createPages` splits the options once and
// returns the id-scoped composable; the tests assert that composition
// through the shim's Nuxt seams — the shared keyed container and the hook
// relay — not the service's own logic.
import { describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#app";
import { createPages } from "../../../app/factories/pages";
import { fakeOptions, fakeTree, kinds } from "#test/data/pages";

describe("createPages", () => {
  it("returns a composable building a service over the shared store", async () => {
    const site = createPages("site", fakeOptions())();
    expect(site.id).toBe("site");
    expect(site.tree).toBe(null);
    await site.init();
    expect(site.nodes.map((node) => node.path)).toEqual([
      "/",
      "/about",
      "/poster",
    ]);
  });

  it("starts from the initial slice", () => {
    const site = createPages(
      "site",
      fakeOptions({ initial: { tree: fakeTree() } }),
    )();
    expect(site.at("/about")?.id).toBe("about");
    expect(site.initialized).toBe(false);
  });

  it("resolves the kinds' labels through the app's service", () => {
    const site = createPages("site", fakeOptions())();
    const offer = site.roster.find(({ key }) => key === "stack");
    expect(offer?.label).toBe("Submit");
    expect(offer?.description).toBe("Blocks, one under another");
    expect(offer?.schema).toBe(kinds.stack.schema);
    expect(offer?.regions).toBe(kinds.stack.regions);
    expect(site.roster.find(({ key }) => key === "split")?.label).toBe(
      undefined,
    );
  });

  it("splits the config from the actions and the initial slice", async () => {
    const options = fakeOptions();
    const site = createPages("site", options)();
    expect(site.config).toEqual({ kind: "stack" });
    await site.init();
    await site.create({ parentId: "home", slug: "new", title: "New" });
    expect(vi.mocked(options.create).mock.calls[0]?.[0]).toMatchObject({
      slug: "new",
      kind: "stack",
    });
    expect(
      createPages("bare", fakeOptions({ kind: undefined }))().config,
    ).toEqual({});
  });

  it("reads through the actions, once for the id", async () => {
    const options = fakeOptions();
    const useSite = createPages("site", options);
    const site = useSite();
    await site.init();
    await site.open("about");
    // A second instance, as the visitor's side builds over what the
    // server's filled: the container is shared, and nothing is read.
    const again = useSite();
    await again.init();
    expect(options.tree).toHaveBeenCalledOnce();
    expect(options.fetch).toHaveBeenCalledOnce();
    expect(again.page?.id).toBe("about");
    expect(again.draft?.kind).toBe("split");
    expect(again.reading?.ok).toBe(true);
  });

  it("relays the service's events onto the hook bus", async () => {
    const nuxt = useNuxtApp();
    const seen: string[] = [];
    const names = [
      "initialized",
      "loaded",
      "opened",
      "closed",
      "edited",
      "reverted",
      "saved",
      "created",
      "updated",
      "moved",
      "removed",
      "published",
      "unpublished",
    ] as const;
    for (const name of names) {
      nuxt.hook(`pages:${name}`, (event) => {
        expect(event.id).toBe("site");
        seen.push(name);
      });
    }
    const site = createPages("site", fakeOptions())();
    await site.init();
    await site.open("home");
    site.fill("main", []);
    site.revert();
    site.recast("split");
    await site.save();
    await site.unpublish("home");
    await site.publish("home");
    await site.update("about", {
      slug: "us",
      title: "Us",
      description: null,
      nav: true,
    });
    await site.move("about", { parentId: "home", index: 0 });
    await site.create({ parentId: "home", slug: "new", title: "New" });
    await site.remove("about");
    site.close();
    expect(seen).toEqual([
      "loaded",
      "initialized",
      "opened",
      "edited",
      "reverted",
      "edited",
      "saved",
      "unpublished",
      "published",
      "loaded",
      "updated",
      "loaded",
      "moved",
      "loaded",
      "created",
      "loaded",
      "removed",
      "closed",
    ]);
  });

  it("relays a stale save as a warning, and keeps the draft", async () => {
    const nuxt = useNuxtApp();
    const stale = vi.fn();
    nuxt.hook("pages:stale", stale);
    const options = fakeOptions();
    const site = createPages("site", options)();
    await site.open("home");
    // Written by another hand since it was read.
    await options.write("home", { ...site.draft!, revision: null }, site);
    site.fill("main", []);
    expect(await site.save()).toBe(false);
    expect(stale.mock.calls[0]?.[0]).toMatchObject({ id: "site", revision: 2 });
    expect(nuxt.$logger("site").warn).toHaveBeenCalledWith(
      "Pages stale",
      expect.objectContaining({ revision: 2 }),
    );
    expect(site.conflict).toBe(2);
    expect(site.drifted).toBe(true);
    expect(await site.save({ overwrite: true })).toBe(true);
  });

  it("relays a failure, and rethrows what an action threw", async () => {
    const nuxt = useNuxtApp();
    const failed = vi.fn();
    nuxt.hook("pages:failed", failed);
    const site = createPages(
      "site",
      fakeOptions({
        tree: () => Promise.reject(new Error("down")),
      }),
    )();
    await expect(site.init()).rejects.toThrow("down");
    // A page the app has no kind for still opens, and says so.
    await site.open("poster");
    expect(failed.mock.calls.map(([event]) => event.stage)).toEqual([
      "tree",
      "kind",
    ]);
    expect(site.unread?.stage).toBe("kind");
    expect(nuxt.$logger("site").warn).toHaveBeenCalledTimes(2);
  });
});
