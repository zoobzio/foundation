// The block opens its dataset once mounted and draws a table of its own
// over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import {
  TableService,
  createTableState,
  openTableDataset,
} from "@zoobzio/table";
import { createSSRApp, h, reactive } from "vue";
import { renderToString } from "vue/server-renderer";
import type { OpenDataset } from "@zoobzio/table";
import BlockTable from "../../src/components/block-table.vue";

type Order = { id: string; customer: string; total: number; placed: string };

// As a table with no sort shows them: the latest first.
const orders: Order[] = [
  { id: "b", customer: "Grace", total: 15, placed: "2026-03-02T16:00:00Z" },
  { id: "a", customer: "Ada", total: 40, placed: "2026-03-02T09:00:00Z" },
  { id: "c", customer: "Ada", total: 120, placed: "2026-03-01T09:00:00Z" },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset> =>
  openTableDataset(
    JSON.parse(
      JSON.stringify(
        await buildRecordsDataset(
          defineRecordsDataset<Order>({
            load: () => orders,
            key: "id",
            columns: [
              { key: "id", label: "Order" },
              { key: "customer", label: "Customer" },
              { key: "total", label: "Total", type: "number", sortable: true },
              {
                key: "placed",
                label: "Placed",
                type: "datetime",
                sortable: true,
              },
            ],
          }),
        ),
      ),
    ),
  );

const make = async (props: Record<string, unknown> = {}, slots = {}) => {
  const opened = await open();
  const load = vi.fn(async () => opened);
  const wrapper = mount(BlockTable, {
    props: { dataset: "orders", load, draw: { pageSize: 2 }, ...props },
    slots,
  });
  return { wrapper, load };
};

const ids = (wrapper: Awaited<ReturnType<typeof make>>["wrapper"]) =>
  wrapper.vm.ctx.table?.table.getRowModel().rows.map((row) => row.id);

describe("block table", () => {
  it("stands as pending until its dataset is open", async () => {
    const { wrapper, load } = await make(
      {},
      { pending: "<p class='wait'>Loading</p>" },
    );
    expect(wrapper.attributes("data-status")).toBe("pending");
    expect(wrapper.attributes("data-dataset")).toBe("orders");
    expect(wrapper.find(".wait").exists()).toBe(true);
    expect(wrapper.find(".f-data-table").exists()).toBe(false);
    expect(load).toHaveBeenCalledWith("orders");
  });

  it("draws a table over the dataset, as it was loaded, under its heading", async () => {
    const { wrapper } = await make({ heading: "Orders" });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.get("h2.f-block-table-heading").text()).toBe("Orders");
    expect(ids(wrapper)).toEqual(["b", "a"]);
    expect(wrapper.vm.ctx.table?.rowCount).toBe(3);
    expect(wrapper.find(".f-block-table-table").exists()).toBe(true);
    expect(wrapper.text()).toContain("Grace");
  });

  it("pages and sorts through the dataset", async () => {
    const { wrapper } = await make();
    await flushPromises();
    wrapper.vm.ctx.table?.table.nextPage();
    await flushPromises();
    expect(ids(wrapper)).toEqual(["c"]);
    wrapper.vm.ctx.table?.table.setSorting([{ id: "total", desc: true }]);
    wrapper.vm.ctx.table?.table.firstPage();
    await flushPromises();
    expect(ids(wrapper)).toEqual(["c", "a"]);
  });

  it("holds as many rows a page as the draw names, and as a table does without one", async () => {
    const drawn = await make({ draw: { pageSize: 1 } });
    await flushPromises();
    expect(ids(drawn.wrapper)).toEqual(["b"]);
    const plain = await make({ draw: {} });
    await flushPromises();
    expect(ids(plain.wrapper)).toEqual(["b", "a", "c"]);
  });

  it("draws its search as the autocomplete, and no refresh, unless told", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.find(".f-data-table-search").exists()).toBe(true);
    expect(wrapper.find(".f-text-search").exists()).toBe(false);
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(false);
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: true, mode: "query" });
    expect(wrapper.vm.ctx.draw.refresh).toBe(false);
  });

  it("draws a plain search and a refresh where told", async () => {
    const { wrapper } = await make({
      draw: { search: { mode: "text" }, refresh: true },
    });
    await flushPromises();
    expect(wrapper.find(".f-text-search.f-data-table-search").exists()).toBe(
      true,
    );
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(true);
  });

  it("reads a search stored as a boolean as whether it is drawn", async () => {
    const { wrapper } = await make({ draw: { search: false } });
    await flushPromises();
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: false, mode: "query" });
    expect(wrapper.find(".f-data-table-search").exists()).toBe(false);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "customer", value: "Ada" }],
      draw: { search: { show: false } },
    });
    await flushPromises();
    expect(ids(wrapper)).toEqual(["a", "c"]);
    expect(wrapper.vm.ctx.table?.can("search")).toBe(false);
  });

  it("gives each block a table of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const props = { dataset: "orders", load, draw: { pageSize: 2 } };
    const one = mount(BlockTable, { props });
    const two = mount(BlockTable, { props });
    await flushPromises();
    two.vm.ctx.table?.table.nextPage();
    await flushPromises();
    expect(one.vm.ctx.table?.data).toHaveLength(2);
    expect(two.vm.ctx.table?.data).toHaveLength(1);
    expect(one.vm.ctx.table?.id).not.toBe(two.vm.ctx.table?.id);
  });

  it("stands as failed where the dataset cannot be opened", async () => {
    const wrapper = mount(BlockTable, {
      props: {
        dataset: "orders",
        load: () => Promise.reject(new Error("No such dataset")),
      },
      slots: {
        failed: `<template #failed="{ error }"><p class="why">{{ error }}</p></template>`,
      },
    });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("failed");
    expect(wrapper.get(".why").text()).toBe("No such dataset");
  });

  it("stands as failed with nothing to open a dataset", async () => {
    const wrapper = mount(BlockTable, { props: { dataset: "orders" } });
    await flushPromises();
    expect(wrapper.vm.ctx.status).toBe("failed");
    expect(wrapper.vm.ctx.error).toContain("orders");
  });

  it("pt reaches the root and the table", async () => {
    const { wrapper } = await make({
      pt: { root: { id: "x" }, table: { "data-own": "yes" } },
    });
    await flushPromises();
    expect(wrapper.attributes("id")).toBe("x");
    expect(wrapper.get(".f-block-table-table").attributes("data-own")).toBe(
      "yes",
    );
  });
});

describe("block table over a service it is handed", () => {
  /** A table made and loaded by whoever draws the block, as a page does. */
  const made = async (loaded = true) => {
    const opened = await open();
    const fetch = vi.fn(opened.actions.fetch);
    const config = {
      ...opened.config,
      initialState: { pagination: { pageIndex: 0, pageSize: 2 } },
    };
    const service = new TableService(
      "orders",
      config,
      reactive(createTableState(config)),
      { fetch },
    );
    if (loaded) await service.init();
    fetch.mockClear();
    return { service, fetch };
  };

  it("draws the service as it is set up, and opens nothing", async () => {
    const { service, fetch } = await made();
    const load = vi.fn();
    const wrapper = mount(BlockTable, {
      props: { dataset: "orders", service, load },
      slots: { pending: "<p class='wait'>Loading</p>" },
    });
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.find(".wait").exists()).toBe(false);
    expect(wrapper.vm.ctx.table?.id).toBe(service.id);
    expect(wrapper.text()).toContain("Grace");
    await flushPromises();
    expect(load).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is drawn whole on a server", async () => {
    const { service } = await made();
    const html = await renderToString(
      createSSRApp({
        render: () => h(BlockTable, { dataset: "orders", service }),
      }),
    );
    expect(html).toContain('data-status="ready"');
    expect(html).toContain("Grace");
    expect(html).toContain("Ada");
  });

  it("loads a service that was handed over with nothing loaded", async () => {
    const { service, fetch } = await made(false);
    const wrapper = mount(BlockTable, {
      props: { dataset: "orders", service },
    });
    expect(wrapper.attributes("data-status")).toBe("ready");
    await flushPromises();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain("Grace");
  });
});
