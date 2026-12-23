// Gold standard: factories. `createBlocks` splits the options once and
// returns the id-scoped composable; the tests assert that composition
// through the shim's Nuxt seams — the shared keyed container and the hook
// relay — not the service's own logic.
import type { BlocksOptions } from "../../../app/types/blocks";

import { afterEach, describe, expect, it, vi } from "vitest";
import { createError, useNuxtApp } from "#app";
import { route, showError } from "#test/mocks/app";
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

  it("fetches in what the layer captures of the route", async () => {
    route.path = "/people/ada";
    route.params = { id: "ada" };
    route.query = { tab: "books" };
    const who = createBlocks(
      "who",
      makeOptions({
        initial: { blocks: [{ id: "who", type: "profile", payload: {} }] },
      }),
    )();
    expect(who.context).toEqual({
      path: "/people/ada",
      params: { id: "ada" },
      query: { tab: "books" },
      origin: "https://example.com",
      host: "example.com",
      locale: "en",
    });
    await who.init();
    expect(who.entries.who?.asked?.context).toBe('{"params":{"id":"ada"}}');

    // The next address of the route: the store is the id's, and what it
    // holds answers the last.
    route.path = "/people/grace";
    route.params = { id: "grace" };
    const next = createBlocks("who", makeOptions())();
    await next.init();
    expect(next.entries.who?.asked?.context).toBe('{"params":{"id":"grace"}}');
  });

  it("lays a context of the options over the route's, member by member", () => {
    route.path = "/site/people/ada";
    route.params = { path: ["people", "ada"] };
    const who = createBlocks(
      "who",
      makeOptions({ context: () => ({ params: { id: "ada" } }) }),
    )();
    expect(who.context).toMatchObject({
      path: "/site/people/ada",
      params: { id: "ada" },
      query: {},
    });
  });

  it("lays what the app's listeners write over what it captured", () => {
    route.params = { id: "ada" };
    const seen: unknown[] = [];
    useNuxtApp().hook("blocks:context", (context: Record<string, unknown>) => {
      seen.push({ ...context });
      context.locale = "fr";
      context.params = { id: "grace" };
    });
    const who = createBlocks("who", makeOptions())();
    expect(who.context).toMatchObject({
      path: "/",
      params: { id: "grace" },
      locale: "fr",
      host: "example.com",
    });
    // A listener is handed what the layer captured.
    expect(seen[0]).toMatchObject({ params: { id: "ada" }, locale: "en" });
    // The options' own stands over the app's.
    const own = createBlocks(
      "own",
      makeOptions({ context: () => ({ params: { id: "own" } }) }),
    )();
    expect(own.context).toMatchObject({ params: { id: "own" }, locale: "fr" });
  });

  it("marks a block the route has not what its adapter reads", async () => {
    const failed = vi.fn();
    useNuxtApp().hook("blocks:failed", failed);
    const who = createBlocks(
      "who",
      makeOptions({
        initial: { blocks: [{ id: "who", type: "profile", payload: {} }] },
      }),
    )();
    await who.init();
    expect(failed.mock.calls[0]?.[0]).toMatchObject({
      id: "who",
      stage: "context",
    });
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
    expect(showError).not.toHaveBeenCalled();
  });

  it("ends the page with the Nuxt error a block failed with", async () => {
    const missing = createError({ statusCode: 404, message: "No sermon" });
    sermons.mockRejectedValue(missing);
    const failed = vi.fn();
    useNuxtApp().hook("blocks:failed", failed);
    const home = createBlocks("home", makeOptions())();
    await home.init();
    expect(showError).toHaveBeenCalledExactlyOnceWith(missing);
    // The block is marked and relayed as any that failed.
    expect(home.entries.recent?.status).toBe("failed");
    expect(failed).toHaveBeenCalledOnce();
  });
});
