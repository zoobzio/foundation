// The block table wrapper: a block opens the dataset it names off the
// app's manifest, with no `load` handed to it, and draws it through the
// layer's Table.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import { openTableDataset } from "@zoobzio/table";
import { datasets } from "#datasets";
import BlockTable from "../../../app/components/block-table";

const bundle = async () =>
  JSON.parse(
    JSON.stringify(
      await buildRecordsDataset(
        defineRecordsDataset({
          load: () => [
            { id: "a", customer: "Ada Lovelace", total: 40 },
            { id: "b", customer: "Grace Hopper", total: 15 },
          ],
          key: "id",
          columns: [
            { key: "customer", label: "Customer" },
            { key: "total", label: "Total", type: "number" },
          ],
        }),
      ),
    ),
  );

beforeEach(() => {
  datasets.orders = { kind: "records", path: "/_datasets/orders.wrap.json" };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.orders;
});

describe("block table wrapper", () => {
  it("opens the dataset the app was built with", async () => {
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await bundle())),
    );
    vi.stubGlobal("fetch", fetch);
    const wrapper = mount(BlockTable, { props: { dataset: "orders" } });
    await flushPromises();
    await vi.waitFor(() =>
      expect(wrapper.attributes("data-status")).toBe("ready"),
    );
    expect(fetch).toHaveBeenCalledWith("/_datasets/orders.wrap.json");
    expect(wrapper.text()).toContain("Grace Hopper");
    expect(wrapper.find(".f-block-table-table").exists()).toBe(true);
  });

  it("keeps a load the consumer names", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const opened = openTableDataset(await bundle());
    const load = vi.fn(async () => opened);
    const wrapper = mount(BlockTable, { props: { dataset: "orders", load } });
    await flushPromises();
    expect(load).toHaveBeenCalledWith("orders");
    expect(fetch).not.toHaveBeenCalled();
    expect(wrapper.attributes("data-status")).toBe("ready");
  });

  it("stands as failed for a dataset the app has none of", async () => {
    const wrapper = mount(BlockTable, { props: { dataset: "gone" } });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("failed");
  });
});
