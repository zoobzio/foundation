// The block opens its dataset once mounted and draws an explorer of its
// own over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import {
  buildDirectoryDataset,
  defineDirectoryDataset,
} from "@zoobzio/dataset";
import { openExplorerDataset } from "@zoobzio/explorer";
import type { OpenDataset } from "@zoobzio/explorer";
import BlockExplorer from "../../src/components/block-explorer.vue";

type Asset = { id: string; name: string; size: number; folder: string };

const assets: Asset[] = [
  { id: "a", name: "readme", size: 2, folder: "" },
  { id: "b", name: "logo", size: 7, folder: "media" },
  { id: "c", name: "sketch", size: 3, folder: "media/drafts" },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset> =>
  openExplorerDataset(
    JSON.parse(
      JSON.stringify(
        await buildDirectoryDataset(
          defineDirectoryDataset<Asset>({
            load: () => assets,
            path: (asset) => asset.folder,
            key: "id",
            columns: [
              { key: "name", label: "Name", sortable: true },
              { key: "size", label: "Size", type: "number", sortable: true },
            ],
            folders: { media: { label: "Media" } },
          }),
        ),
      ),
    ),
  );

const make = async (props: Record<string, unknown> = {}, slots = {}) => {
  const opened = await open();
  const load = vi.fn(async () => opened);
  const wrapper = mount(BlockExplorer, {
    props: { dataset: "assets", load, ...props },
    slots,
  });
  return { wrapper, load };
};

const labels = (wrapper: Awaited<ReturnType<typeof make>>["wrapper"]) =>
  wrapper.vm.ctx.explorer?.nodes.map((node) => [
    node.label,
    ...(node.children ?? []).map((child) => child.label),
  ]);

describe("block explorer", () => {
  it("stands as pending until its dataset is open", async () => {
    const { wrapper, load } = await make(
      {},
      { pending: "<p class='wait'>Loading</p>" },
    );
    expect(wrapper.attributes("data-status")).toBe("pending");
    expect(wrapper.attributes("data-dataset")).toBe("assets");
    expect(wrapper.find(".wait").exists()).toBe(true);
    expect(wrapper.find(".f-explorer").exists()).toBe(false);
    expect(load).toHaveBeenCalledWith("assets");
  });

  it("draws an explorer over the dataset, under its heading", async () => {
    const { wrapper } = await make({ heading: "Assets" });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.get("h2.f-block-explorer-heading").text()).toBe("Assets");
    expect(labels(wrapper)).toEqual([["Media"], ["readme"]]);
    expect(wrapper.find(".f-block-explorer-explorer").exists()).toBe(true);
    expect(wrapper.text()).toContain("Media");
    expect(wrapper.text()).toContain("readme");
  });

  it("opens a folder, and searches the tree, through the dataset", async () => {
    const { wrapper } = await make();
    await flushPromises();
    const explorer = wrapper.vm.ctx.explorer;
    await explorer?.expand("media");
    expect(labels(wrapper)).toEqual([["Media", "drafts", "logo"], ["readme"]]);
    explorer?.query.add({ kind: "literal", key: "text", value: "sketch" });
    await explorer?.fetch();
    expect(labels(wrapper)).toEqual([["Media", "drafts"]]);
  });

  it("draws its search as the autocomplete, and no refresh, unless told", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.find(".f-explorer-search").exists()).toBe(true);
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
    expect(wrapper.find(".f-text-search.f-explorer-search").exists()).toBe(
      true,
    );
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(true);
  });

  it("reads a search stored as a boolean as whether it is drawn", async () => {
    const { wrapper } = await make({ draw: { search: false } });
    await flushPromises();
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: false, mode: "query" });
    expect(wrapper.find(".f-explorer-search").exists()).toBe(false);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "name", value: "logo" }],
      draw: { search: { show: false } },
    });
    await flushPromises();
    expect(labels(wrapper)).toEqual([["Media"]]);
    expect(wrapper.vm.ctx.explorer?.isFiltered).toBe(true);
    expect(wrapper.vm.ctx.explorer?.searchable).toBe(false);
  });

  it("gives each block an explorer of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const one = mount(BlockExplorer, { props: { dataset: "assets", load } });
    const two = mount(BlockExplorer, { props: { dataset: "assets", load } });
    await flushPromises();
    await two.vm.ctx.explorer?.expand("media");
    expect(one.vm.ctx.explorer?.expanded).toEqual([]);
    expect(two.vm.ctx.explorer?.expanded).toEqual(["media"]);
    expect(one.vm.ctx.explorer?.id).not.toBe(two.vm.ctx.explorer?.id);
  });

  it("stands as failed where the dataset cannot be opened", async () => {
    const wrapper = mount(BlockExplorer, {
      props: {
        dataset: "assets",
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
    const wrapper = mount(BlockExplorer, { props: { dataset: "assets" } });
    await flushPromises();
    expect(wrapper.vm.ctx.status).toBe("failed");
    expect(wrapper.vm.ctx.error).toContain("assets");
  });

  it("pt reaches the root and the explorer", async () => {
    const { wrapper } = await make({
      pt: { root: { id: "x" }, explorer: { "data-own": "yes" } },
    });
    await flushPromises();
    expect(wrapper.attributes("id")).toBe("x");
    expect(
      wrapper.get(".f-block-explorer-explorer").attributes("data-own"),
    ).toBe("yes");
  });
});
