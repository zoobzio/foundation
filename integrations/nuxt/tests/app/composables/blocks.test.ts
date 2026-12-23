// `useBlocksData` is a page's request for all its blocks need: the tests
// run it as a page does, over a blocks service with a table block, and
// read what it answers with and what a second visit is handed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import {
  buildRecordsDataset,
  defineRecordsDataset,
  headOf,
} from "@zoobzio/dataset";
import { datasets } from "#datasets";
import { clearNuxtStateRegistry } from "#test/mocks/app";
import { useBlocksData } from "../../../app/composables/blocks";
import { createBlocks } from "../../../app/factories/blocks";
import { blockServiceOf } from "../../../app/utils/block-services";
import { defineTableBlock } from "../../../app/utils/datasets";

// What the request is answered with from a payload, where a test holds
// one: the handler is not run then, as where a page built ahead is come
// to by a link.
const payload = vi.hoisted(() => ({ data: undefined as unknown }));

vi.mock("#app", async (original) => {
  const app = await original<typeof import("#test/mocks/app")>();
  return {
    ...app,
    useAsyncData: (
      key: unknown,
      handler: () => Promise<unknown>,
      options?: Record<string, unknown>,
    ) =>
      payload.data === undefined
        ? app.useAsyncData(key, handler, options)
        : {
            data: ref(payload.data),
            error: ref(null),
            status: ref("success"),
            pending: ref(false),
            promise: Promise.resolve(),
          },
  };
});

const bundle = async () =>
  JSON.parse(
    JSON.stringify(
      await buildRecordsDataset(
        defineRecordsDataset({
          load: () => [
            { id: "a", customer: "Ada Lovelace", total: 40 },
            { id: "b", customer: "Grace Hopper", total: 15 },
            { id: "c", customer: "Alan Turing", total: 120 },
          ],
          key: "id",
          columns: [{ key: "customer", label: "Customer" }],
        }),
      ),
    ),
  );

let fetch: ReturnType<typeof vi.fn>;
let built = 0;

beforeEach(async () => {
  payload.data = undefined;
  const held = await bundle();
  datasets.orders = {
    kind: "records",
    path: `/_datasets/orders.data-${++built}.json`,
    head: JSON.parse(JSON.stringify(headOf(held))),
  };
  fetch = vi.fn(async () => new Response(JSON.stringify(held)));
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.orders;
});

const make = () =>
  createBlocks("home", {
    adapters: {
      orders: defineTableBlock({ draw: { pageSize: 2 } }),
    } as never,
    initial: {
      blocks: [
        {
          id: "orders",
          type: "orders",
          payload: { dataset: "orders" },
        } as never,
      ],
    },
  });

type Rows = { rowCount: number; data: unknown[]; initialized: boolean };

describe("useBlocksData", () => {
  it("fetches the blocks and their services, and answers with what was fetched", async () => {
    const home = make()();
    const result = useBlocksData(home);
    await (result as unknown as { promise: Promise<void> }).promise;
    expect(home.initialized).toBe(true);
    expect(home.resolved[0]?.status).toBe("ready");
    const data = result.data.value;
    expect(data?.blocks.initialized).toBe(true);
    expect(data?.blocks.entries.orders?.status).toBe("ready");
    const [state] = Object.values(data?.services ?? {});
    expect(state).toMatchObject({ rowCount: 3, initialized: true });
    expect(Object.keys(data?.services ?? {})[0]).toMatch(/^home-orders-/);
  });

  it("hands what a payload holds to the stores, with nothing fetched", async () => {
    const first = useBlocksData(make()());
    await (first as unknown as { promise: Promise<void> }).promise;
    // The payload of a page built ahead, and a visitor who holds none of
    // what was fetched for it.
    payload.data = JSON.parse(JSON.stringify(first.data.value));
    clearNuxtStateRegistry();
    fetch.mockClear();

    const home = make()();
    expect(home.resolved[0]?.status).toBe("idle");
    useBlocksData(home);
    expect(home.initialized).toBe(true);
    expect(home.resolved[0]?.status).toBe("ready");
    const table = blockServiceOf(home, home.resolved[0]!) as unknown as Rows;
    expect(table.initialized).toBe(true);
    expect(table.rowCount).toBe(3);
    expect(table.data).toHaveLength(2);
    expect(fetch).not.toHaveBeenCalled();
  });
});
