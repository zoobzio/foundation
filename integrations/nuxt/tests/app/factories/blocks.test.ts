// Gold standard: factories. `createBlocks` splits the options once and
// returns the id-scoped composable; the tests assert that composition
// through the shim's Nuxt seams — the shared keyed container and the hook
// relay — not the service's own logic.
import type { BlocksOptions } from "../../../app/types/blocks";

import { afterEach, describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#app";
import { createBlocks } from "../../../app/factories/blocks";
import { adapters, api, fakeBlocks } from "#test/data/blocks";

const sermons = vi.spyOn(api, "sermons");

afterEach(() => {
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

const makeOptions = (
  overrides: Partial<BlocksOptions> = {},
): BlocksOptions => ({
  adapters,
  initial: { blocks: fakeBlocks() },
  ...overrides,
});

describe("createBlocks", () => {
  it("returns a composable building a service over the shared store", () => {
    const home = createBlocks("home", makeOptions())();
    expect(home.id).toBe("home");
    expect(home.blocks).toHaveLength(4);
    expect(home.initialized).toBe(false);
  });

  it("resolves the adapters' labels through the app's service", () => {
    const home = createBlocks(
      "home",
      makeOptions({
        adapters: {
          ...adapters,
          article: {
            ...adapters.article,
            label: "form.submit",
            description: "Plain words",
          },
        },
      }),
    )();
    const offer = home.roster.find(({ type }) => type === "article");
    expect(offer?.label).toBe("Submit");
    expect(offer?.description).toBe("Plain words");
    expect(offer?.schema).toBe(adapters.article.schema);
    expect(home.roster.find(({ type }) => type === "welcome")?.label).toBe(
      undefined,
    );
  });

  it("splits the config from the actions and the initial slice", () => {
    const home = createBlocks(
      "home",
      makeOptions({ settings: { failure: "throw" }, key: () => "made" }),
    )();
    expect(home.config).toEqual({ settings: { failure: "throw" } });
    expect(home.settings).toEqual({ watch: false, failure: "throw" });
    const block = home.insert({ type: "article", payload: { text: "New" } });
    expect(block.id).toBe("made");
  });

  it("fetches through the adapters, once for the id", async () => {
    sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
    const useHome = createBlocks("home", makeOptions());
    await useHome().init();
    expect(sermons).toHaveBeenCalledWith(2);
    // A second instance, as the visitor's side builds over what the
    // server's filled: the container is shared, and nothing is fetched.
    const again = useHome();
    await again.init();
    expect(sermons).toHaveBeenCalledOnce();
    expect(again.resolved.map((block) => block.status)).toEqual([
      "ready",
      "ready",
      "ready",
      "ready",
    ]);
  });

  it("relays the service's events onto the hook bus", async () => {
    const nuxt = useNuxtApp();
    const fetched = vi.fn();
    const initialized = vi.fn();
    const removed = vi.fn();
    nuxt.hook("blocks:fetched", fetched);
    nuxt.hook("blocks:initialized", initialized);
    nuxt.hook("blocks:removed", removed);
    const home = createBlocks("home", makeOptions())();
    await home.init();
    home.remove("body");
    expect(fetched).toHaveBeenCalledTimes(4);
    expect(initialized).toHaveBeenCalledWith({ id: "home" });
    expect(removed.mock.calls[0]?.[0]).toMatchObject({ id: "home", index: 1 });
  });

  it("relays each edit of the list", () => {
    const nuxt = useNuxtApp();
    const seen: string[] = [];
    for (const name of ["loaded", "inserted", "moved", "updated"] as const) {
      nuxt.hook(`blocks:${name}`, () => seen.push(name));
    }
    const home = createBlocks("home", makeOptions())();
    home.insert({ id: "new", type: "article", payload: { text: "New" } });
    home.move("new", 0);
    home.update("new", { payload: { text: "Newer" } });
    home.load(fakeBlocks());
    expect(seen).toEqual(["inserted", "moved", "updated", "loaded"]);
  });

  it("relays a block that fails, and leaves the rest", async () => {
    sermons.mockRejectedValue(new Error("down"));
    const nuxt = useNuxtApp();
    const failed = vi.fn();
    nuxt.hook("blocks:failed", failed);
    const home = createBlocks("home", makeOptions())();
    await home.init();
    expect(failed.mock.calls[0]?.[0]).toMatchObject({
      id: "home",
      stage: "fetch",
    });
    expect(home.entries.recent?.status).toBe("failed");
    expect(home.entries.hero?.status).toBe("ready");
  });
});
