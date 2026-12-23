// A block that draws from a service of its own: `createBlocks` makes the
// service as the block is fetched and loads its first page, so whoever
// awaits the blocks awaits it, and the layer's Blocks hands it to the
// component that draws the block. The tests name a dataset in the
// manifest, with its head, and stand a `fetch` in for the app's server.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  buildRecordsDataset,
  defineRecordsDataset,
  headOf,
} from "@zoobzio/dataset";
import { datasets } from "#datasets";
import { useState } from "#app";
import Blocks from "../../../app/components/blocks";
import { createBlocks } from "../../../app/factories/blocks";
import { blockServiceOf } from "../../../app/utils/block-services";
import { defineTableBlock } from "../../../app/utils/datasets";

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
          columns: [
            { key: "customer", label: "Customer" },
            { key: "total", label: "Total", type: "number", sortable: true },
          ],
        }),
      ),
    ),
  );

let fetch: ReturnType<typeof vi.fn>;
// Each test under its own address, as a build names what it built: the
// layer keeps one dataset service to an address.
let built = 0;

beforeEach(async () => {
  const held = await bundle();
  datasets.orders = {
    kind: "records",
    path: `/_datasets/orders.${++built}.json`,
    head: JSON.parse(JSON.stringify(headOf(held))),
  };
  fetch = vi.fn(async () => new Response(JSON.stringify(held)));
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.orders;
});

const make = (id = "home") => {
  const adapters = {
    orders: defineTableBlock({ draw: { pageSize: 2 } }),
  };
  return createBlocks(id, {
    // The registry is the test's own, not the app's declared one.
    adapters: adapters as never,
    initial: {
      blocks: [
        {
          id: "orders",
          type: "orders",
          payload: { dataset: "orders", heading: "Orders" },
        } as never,
      ],
    },
  });
};

describe("createBlocks over a block with a service", () => {
  it("makes the block's service and loads its first page as the blocks are fetched", async () => {
    const home = make()();
    await home.init();
    const [block] = home.resolved;
    expect(block?.status).toBe("ready");
    const service = blockServiceOf(home, block!);
    expect(service?.initialized).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(service).toMatchObject({ rowCount: 3 });
    expect(blockServiceOf(home, block!)).toBe(service);
  });

  it("is drawn whole on a server once the blocks were awaited", async () => {
    const home = make()();
    await home.init();
    const html = await renderToString(
      createSSRApp({ render: () => h(Blocks, { service: home }) }),
    );
    expect(html).toContain("Ada Lovelace");
    expect(html).toContain("Grace Hopper");
    expect(html).not.toContain("Alan Turing");
    expect(html).toMatch(/f-block-table[^>]*data-status="ready"/);
  });

  it("draws what a server left in the store, and reads nothing in a browser", async () => {
    const use = make();
    await use().init();
    fetch.mockClear();
    // Another service over the same stores, as a browser makes one over
    // what came with the page. The dataset it would read is another's.
    datasets.orders = { ...datasets.orders!, path: "/_datasets/orders.x.json" };
    const home = use();
    await home.init();
    const wrapper = mount(Blocks, { props: { service: home } });
    expect(wrapper.find(".f-block-table").attributes("data-status")).toBe(
      "ready",
    );
    expect(wrapper.text()).toContain("Ada Lovelace");
    await flushPromises();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reads the dataset once a visitor asks for more than the page held", async () => {
    const use = make();
    await use().init();
    fetch.mockClear();
    datasets.orders = { ...datasets.orders!, path: "/_datasets/orders.y.json" };
    const home = use();
    const service = blockServiceOf(home, home.resolved[0]!) as unknown as {
      fetch(): Promise<void>;
      rowCount: number;
    };
    await service.fetch();
    expect(fetch).toHaveBeenCalledWith("/_datasets/orders.y.json");
    expect(service.rowCount).toBe(3);
  });

  it("keeps the page of a block in a store of its own", async () => {
    const home = make("stored")();
    await home.init();
    const service = blockServiceOf(home, home.resolved[0]!) as unknown as {
      id: string;
    };
    const key = service.id.replace(/^block-table-/, "");
    expect(key.startsWith("stored-orders-")).toBe(true);
    const state = useState<{ data: unknown[] }>(`block-service-${key}`);
    expect(state.value.data).toHaveLength(2);
  });

  it("fails the block where its dataset cannot be read", async () => {
    fetch.mockResolvedValue(new Response("", { status: 404 }));
    const home = make()();
    await home.init();
    expect(home.resolved[0]).toMatchObject({ status: "failed" });
    expect(home.resolved[0]?.error).toContain("was not served");
  });

  it("has no service for a blocks service of another making", () => {
    const home = make()();
    expect(blockServiceOf({ ...home }, home.resolved[0]!)).toBe(undefined);
  });
});
