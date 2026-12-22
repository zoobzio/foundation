// The block opens its dataset once mounted and draws a browser of its
// own over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import {
  buildDirectoryDataset,
  defineDirectoryDataset,
} from "@zoobzio/dataset";
import { openBrowserDataset } from "@zoobzio/browser";
import type { OpenDataset } from "@zoobzio/browser";
import BlockBrowser from "../../src/components/block-browser.vue";

type Asset = { id: string; name: string; size: number; folder: string };

const assets: Asset[] = [
  { id: "a", name: "readme", size: 2, folder: "" },
  { id: "b", name: "logo", size: 7, folder: "media" },
  { id: "c", name: "sketch", size: 3, folder: "media/drafts" },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset> =>
  openBrowserDataset(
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
  const wrapper = mount(BlockBrowser, {
    props: { dataset: "assets", load, ...props },
    slots,
  });
  return { wrapper, load };
};

/** What the browser lists: its folders by label, then its files by name. */
const labels = (wrapper: Awaited<ReturnType<typeof make>>["wrapper"]) => {
  const browser = wrapper.vm.ctx.browser;
  return [
    browser?.folders.map((folder) => folder.label),
    browser?.files.map((file) => file.name),
  ];
};

describe("block browser", () => {
  it("stands as pending until its dataset is open", async () => {
    const { wrapper, load } = await make(
      {},
      { pending: "<p class='wait'>Loading</p>" },
    );
    expect(wrapper.attributes("data-status")).toBe("pending");
    expect(wrapper.attributes("data-dataset")).toBe("assets");
    expect(wrapper.find(".wait").exists()).toBe(true);
    expect(wrapper.find(".f-block-browser-browser").exists()).toBe(false);
    expect(load).toHaveBeenCalledWith("assets");
  });

  it("draws a browser over the dataset, under its heading", async () => {
    const { wrapper } = await make({ heading: "Assets" });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.get("h2.f-block-browser-heading").text()).toBe("Assets");
    expect(labels(wrapper)).toEqual([["Media"], ["readme"]]);
    expect(wrapper.find(".f-block-browser-browser").exists()).toBe(true);
    expect(wrapper.text()).toContain("Media");
    expect(wrapper.text()).toContain("readme");
  });

  it("searches, and carries the search into the folder it opens", async () => {
    const { wrapper } = await make();
    await flushPromises();
    const browser = wrapper.vm.ctx.browser;
    browser?.query.add({ kind: "literal", key: "text", value: "sketch" });
    await flushPromises();
    expect(labels(wrapper)).toEqual([["Media"], []]);
    const media = browser?.folders[0];
    if (media) browser?.open(media);
    await flushPromises();
    expect(labels(wrapper)).toEqual([["drafts"], []]);
    expect(browser?.isFiltered).toBe(true);
    const drafts = browser?.folders[0];
    if (drafts) browser?.open(drafts);
    await flushPromises();
    expect(labels(wrapper)).toEqual([[], ["sketch"]]);
  });

  it("draws its search as the autocomplete, and no refresh, unless told", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.find(".f-data-browser-search").exists()).toBe(true);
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
    expect(wrapper.find(".f-text-search.f-data-browser-search").exists()).toBe(
      true,
    );
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(true);
  });

  it("reads a search stored as a boolean as whether it is drawn", async () => {
    const { wrapper } = await make({ draw: { search: false } });
    await flushPromises();
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: false, mode: "query" });
    expect(wrapper.find(".f-data-browser-search").exists()).toBe(false);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "name", value: "logo" }],
      draw: { search: { show: false } },
    });
    await flushPromises();
    expect(labels(wrapper)).toEqual([["Media"], []]);
    expect(wrapper.vm.ctx.browser?.isFiltered).toBe(true);
    expect(wrapper.vm.ctx.browser?.searchable).toBe(false);
  });

  it("gives each block a browser of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const one = mount(BlockBrowser, { props: { dataset: "assets", load } });
    const two = mount(BlockBrowser, { props: { dataset: "assets", load } });
    await flushPromises();
    const media = two.vm.ctx.browser?.folders[0];
    if (media) two.vm.ctx.browser?.open(media);
    await flushPromises();
    expect(one.vm.ctx.browser?.pathKeys).toEqual([]);
    expect(two.vm.ctx.browser?.pathKeys).toEqual(["media"]);
    expect(one.vm.ctx.browser?.id).not.toBe(two.vm.ctx.browser?.id);
  });

  it("stands as failed where the dataset cannot be opened", async () => {
    const wrapper = mount(BlockBrowser, {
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
    const wrapper = mount(BlockBrowser, { props: { dataset: "assets" } });
    await flushPromises();
    expect(wrapper.vm.ctx.status).toBe("failed");
    expect(wrapper.vm.ctx.error).toContain("assets");
  });

  it("pt reaches the root and the browser", async () => {
    const { wrapper } = await make({
      pt: { root: { id: "x" }, browser: { "data-own": "yes" } },
    });
    await flushPromises();
    expect(wrapper.attributes("id")).toBe("x");
    expect(wrapper.get(".f-block-browser-browser").attributes("data-own")).toBe(
      "yes",
    );
  });
});
