// The block opens its dataset once mounted and draws a table of its own
// over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import {
  buildTableDataset,
  defineTableDataset,
  openTableDataset,
} from "@zoobzio/table";
import type { OpenDataset } from "@zoobzio/table";
import BlockTable from "../../src/components/block-table.vue";

type Order = { id: string; customer: string; total: number; placed: string };

const orders: Order[] = [
  { id: "a", customer: "Ada", total: 40, placed: "2026-03-02T09:00:00Z" },
  { id: "b", customer: "Grace", total: 15, placed: "2026-03-02T16:00:00Z" },
  { id: "c", customer: "Ada", total: 120, placed: "2026-03-01T09:00:00Z" },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset> =>
  openTableDataset(
    JSON.parse(
      JSON.stringify(
        await buildTableDataset(
          defineTableDataset<Order>({
            load: () => orders,
            key: "id",
            columns: [
              { accessorKey: "id", meta: { label: "Order" } },
              { accessorKey: "customer", meta: { label: "Customer" } },
              {
                accessorKey: "total",
                meta: { label: "Total", type: "number" },
              },
              {
                accessorKey: "placed",
                meta: { label: "Placed", type: "datetime" },
              },
            ],
            initialState: {
              sorting: [{ id: "placed", desc: true }],
              pagination: { pageIndex: 0, pageSize: 2 },
            },
          }),
        ),
      ),
    ),
  );

const make = async (props: Record<string, unknown> = {}, slots = {}) => {
  const opened = await open();
  const load = vi.fn(async () => opened);
  const wrapper = mount(BlockTable, {
    props: { dataset: "orders", load, ...props },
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

  it("draws a table over the dataset, as it is sorted, under its heading", async () => {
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

  it("holds as many rows a page as the draw names, and as the dataset does without one", async () => {
    const drawn = await make({ draw: { pageSize: 1 } });
    await flushPromises();
    expect(ids(drawn.wrapper)).toEqual(["b"]);
    const plain = await make();
    await flushPromises();
    expect(ids(plain.wrapper)).toEqual(["b", "a"]);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "customer", value: "Ada" }],
      draw: { search: false },
    });
    await flushPromises();
    expect(ids(wrapper)).toEqual(["a", "c"]);
    expect(wrapper.vm.ctx.table?.can("search")).toBe(false);
  });

  it("gives each block a table of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const one = mount(BlockTable, { props: { dataset: "orders", load } });
    const two = mount(BlockTable, { props: { dataset: "orders", load } });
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
