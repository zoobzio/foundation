import { describe, expect, it, vi } from "vitest";
import { makeKeyedLoader } from "../src/loader";
import type { KeyedLoaderActions, KeyedLoaderState } from "../src/types";

type Params = { key: string };
type Result = { rows: string[]; since?: string };
type Held = { rows: string[]; since: string };

/** A promise settled from outside, so a test orders what comes back. */
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const setup = (actions: Partial<KeyedLoaderActions<Params, Result>> = {}) => {
  const state: KeyedLoaderState & { held: Record<string, Held> } = {
    pending: [],
    held: {},
  };
  const settled = vi.fn();
  const fetch = vi.fn(async ({ key }: Params): Promise<Result> => ({
    rows: [`rows of ${key}`],
  }));
  const loader = makeKeyedLoader<Params, Result>(state, {
    params: (key) => ({ key }),
    fetch,
    since: (key) => state.held[key]?.since ?? null,
    land: (key, result, at) => {
      state.held = {
        ...state.held,
        [key]: { rows: result.rows, since: result.since ?? at },
      };
    },
    settled,
    ...actions,
  });
  return { state, loader, fetch, settled };
};

describe("makeKeyedLoader", () => {
  describe("fetch", () => {
    it("holds the key pending while it is out, lands, and settles", async () => {
      const out = deferred<Result>();
      const { state, loader, settled } = setup({ fetch: () => out.promise });
      const done = loader.fetch("a");
      expect(state.pending).toEqual(["a"]);
      out.resolve({ rows: ["x"] });
      await done;
      expect(state.pending).toEqual([]);
      expect(state.held.a?.rows).toEqual(["x"]);
      expect(settled).toHaveBeenCalledExactlyOnceWith("a", { key: "a" });
    });

    it("marks with the time the request was made", async () => {
      const now = vi
        .fn()
        .mockReturnValueOnce(new Date("2026-01-01T00:00:00Z"))
        .mockReturnValue(new Date("2026-01-01T00:00:09Z"));
      const { state, loader } = setup({ now });
      await loader.fetch("a");
      expect(state.held.a?.since).toBe("2026-01-01T00:00:00.000Z");
    });

    it("keeps the keys apart: a later fetch of one drops none of another", async () => {
      const a = deferred<Result>();
      const b = deferred<Result>();
      const { state, loader } = setup({
        fetch: ({ key }) => (key === "a" ? a.promise : b.promise),
      });
      const first = loader.fetch("a");
      const second = loader.fetch("b");
      expect(state.pending).toEqual(["a", "b"]);
      b.resolve({ rows: ["b"] });
      await second;
      expect(state.pending).toEqual(["a"]);
      a.resolve({ rows: ["a"] });
      await first;
      expect(state.held.a?.rows).toEqual(["a"]);
      expect(state.held.b?.rows).toEqual(["b"]);
      expect(state.pending).toEqual([]);
    });

    it("drops a fetch that settles after a later one of its key began", async () => {
      const first = deferred<Result>();
      const second = deferred<Result>();
      const fetch = vi
        .fn()
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);
      const { state, loader, settled } = setup({ fetch });
      const one = loader.fetch("a");
      const two = loader.fetch("a");
      second.resolve({ rows: ["new"] });
      await two;
      first.resolve({ rows: ["old"] });
      await one;
      expect(state.held.a?.rows).toEqual(["new"]);
      expect(settled).toHaveBeenCalledTimes(1);
    });

    it("settles and rejects where the fetch fails", async () => {
      const { state, loader, settled } = setup({
        fetch: () => Promise.reject(new Error("down")),
      });
      await expect(loader.fetch("a")).rejects.toThrow("down");
      expect(state.pending).toEqual([]);
      expect(state.held.a).toBeUndefined();
      expect(settled).toHaveBeenCalledTimes(1);
    });
  });

  describe("drop", () => {
    it("lands nothing asked before the drop of a key", async () => {
      const out = deferred<Result>();
      const { state, loader, settled } = setup({ fetch: () => out.promise });
      const done = loader.fetch("a");
      loader.drop("a");
      expect(state.pending).toEqual([]);
      out.resolve({ rows: ["x"] });
      await done;
      expect(state.held.a).toBeUndefined();
      expect(settled).not.toHaveBeenCalled();
    });

    it("drops every key", async () => {
      const a = deferred<Result>();
      const b = deferred<Result>();
      const { state, loader } = setup({
        fetch: ({ key }) => (key === "a" ? a.promise : b.promise),
      });
      const done = Promise.all([loader.fetch("a"), loader.fetch("b")]);
      loader.drop();
      expect(state.pending).toEqual([]);
      a.resolve({ rows: ["a"] });
      b.resolve({ rows: ["b"] });
      await done;
      expect(state.held).toEqual({});
    });
  });

  describe("refresh", () => {
    it("does nothing with no refresh, or for a key that holds nothing", async () => {
      const bare = setup();
      await bare.loader.fetch("a");
      await bare.loader.refresh("a");
      expect(bare.fetch).toHaveBeenCalledTimes(1);

      const refresh = vi.fn();
      const { loader } = setup({ refresh });
      await loader.refresh("a");
      expect(refresh).not.toHaveBeenCalled();
    });

    it("asks with the mark of the key, and keeps what is held on nothing", async () => {
      const refresh = vi.fn().mockResolvedValue(false);
      const { state, loader, settled } = setup({
        refresh,
        now: () => new Date("2026-01-01T00:00:00Z"),
      });
      await loader.fetch("a");
      const held = state.held.a;
      await loader.refresh("a");
      expect(refresh).toHaveBeenCalledExactlyOnceWith(
        { key: "a" },
        "2026-01-01T00:00:00.000Z",
        "a",
      );
      expect(state.held.a).toBe(held);
      expect(settled).toHaveBeenCalledTimes(1);
    });

    it("lands a result quietly", async () => {
      const out = deferred<Result>();
      const { state, loader, settled } = setup({ refresh: () => out.promise });
      await loader.fetch("a");
      const done = loader.refresh("a");
      expect(state.pending).toEqual([]);
      out.resolve({ rows: ["fresh"] });
      await done;
      expect(state.held.a?.rows).toEqual(["fresh"]);
      expect(settled).toHaveBeenCalledTimes(2);
    });

    it("fetches again itself on true", async () => {
      const { loader, fetch } = setup({ refresh: () => true });
      await loader.fetch("a");
      await loader.refresh("a");
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("asks nothing while a fetch of the key is out, or the owner is busy", async () => {
      const refresh = vi.fn().mockResolvedValue(false);
      const out = deferred<Result>();
      let busy = false;
      const fetch = vi
        .fn()
        .mockResolvedValueOnce({ rows: ["a"] })
        .mockReturnValueOnce(out.promise);
      const { loader } = setup({ refresh, fetch, busy: () => busy });
      await loader.fetch("a");
      const again = loader.fetch("a");
      await loader.refresh("a");
      out.resolve({ rows: ["b"] });
      await again;
      busy = true;
      await loader.refresh("a");
      expect(refresh).not.toHaveBeenCalled();
    });

    it("drops a refresh that comes back after a fetch of its key began", async () => {
      const out = deferred<Result>();
      const { state, loader } = setup({ refresh: () => out.promise });
      await loader.fetch("a");
      const done = loader.refresh("a");
      await loader.fetch("a");
      out.resolve({ rows: ["stale"] });
      await done;
      expect(state.held.a?.rows).toEqual(["rows of a"]);
    });

    it("drops a refresh that comes back to a dropped key", async () => {
      const out = deferred<Result>();
      const { state, loader } = setup({ refresh: () => out.promise });
      await loader.fetch("a");
      const done = loader.refresh("a");
      loader.drop("a");
      out.resolve({ rows: ["stale"] });
      await done;
      expect(state.held.a?.rows).toEqual(["rows of a"]);
    });
  });
});
