// The block opens its dataset once mounted and draws a gallery of its
// own over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import { openGalleryDataset } from "@zoobzio/gallery";
import type { OpenDataset } from "@zoobzio/gallery";
import BlockGallery from "../../src/components/block-gallery.vue";

type Person = { id: string; name: string; role: string; portrait: string };

const people: Person[] = [
  { id: "a", name: "Ada Lovelace", role: "Elder", portrait: "/p/a.jpg" },
  { id: "b", name: "Grace Hopper", role: "Deacon", portrait: "/p/b.jpg" },
  { id: "c", name: "Alan Turing", role: "Elder", portrait: "/p/c.jpg" },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset<Record<string, unknown>>> =>
  openGalleryDataset<Record<string, unknown>>(
    JSON.parse(
      JSON.stringify(
        await buildRecordsDataset(
          defineRecordsDataset<Person>({
            load: () => people,
            key: "id",
            columns: [
              { key: "portrait", label: "Portrait", type: "image" },
              { key: "name", label: "Name", sortable: true },
              { key: "role", label: "Role", type: "enum" },
            ],
          }),
        ),
      ),
    ),
  );

const make = async (props: Record<string, unknown> = {}, slots = {}) => {
  const opened = await open();
  const load = vi.fn(async () => opened);
  const wrapper = mount(BlockGallery, {
    props: { dataset: "people", load, draw: { pageSize: 2 }, ...props },
    slots,
  });
  return { wrapper, load };
};

const ids = (wrapper: Awaited<ReturnType<typeof make>>["wrapper"]) =>
  wrapper.vm.ctx.gallery?.records.map((record) =>
    wrapper.vm.ctx.gallery?.keyOf(record),
  );

describe("block gallery", () => {
  it("stands as pending until its dataset is open", async () => {
    const { wrapper, load } = await make(
      {},
      { pending: "<p class='wait'>Loading</p>" },
    );
    expect(wrapper.attributes("data-status")).toBe("pending");
    expect(wrapper.attributes("data-dataset")).toBe("people");
    expect(wrapper.find(".wait").exists()).toBe(true);
    expect(wrapper.find(".f-data-gallery").exists()).toBe(false);
    expect(load).toHaveBeenCalledWith("people");
  });

  it("draws a gallery over the dataset, a page of it, under its heading", async () => {
    const { wrapper } = await make({ heading: "People" });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.get("h2.f-block-gallery-heading").text()).toBe("People");
    expect(ids(wrapper)).toEqual(["a", "b"]);
    expect(wrapper.vm.ctx.gallery?.more).toBe(true);
    expect(wrapper.find(".f-block-gallery-gallery").exists()).toBe(true);
    // With no card, one read off the dataset's columns.
    const lead = wrapper.get(".f-data-gallery-card[data-lead]");
    expect(lead.get("img").attributes("src")).toBe("/p/a.jpg");
    expect(lead.get(".f-data-gallery-card-title").text()).toBe("Ada Lovelace");
    expect(lead.get(".f-data-gallery-card-subtitle").text()).toBe("Elder");
  });

  it("draws its cards by the card its content names", async () => {
    const { wrapper } = await make({
      card: { title: "role", footer: "name", link: "portrait" },
    });
    await flushPromises();
    const lead = wrapper.get(".f-data-gallery-card[data-lead]");
    expect(lead.find("img").exists()).toBe(false);
    expect(lead.get(".f-data-gallery-card-title a").text()).toBe("Elder");
    expect(lead.get("a").attributes("href")).toBe("/p/a.jpg");
    expect(lead.get(".f-data-gallery-card-footer").text()).toBe("Ada Lovelace");
  });

  it("reads on a page at a time", async () => {
    const { wrapper } = await make();
    await flushPromises();
    await wrapper.vm.ctx.gallery?.loadMore();
    expect(ids(wrapper)).toEqual(["a", "b", "c"]);
    expect(wrapper.vm.ctx.gallery?.more).toBe(false);
  });

  it("holds a page as the draw names, and as a gallery does without one", async () => {
    const drawn = await make({ draw: { pageSize: 1 } });
    await flushPromises();
    expect(ids(drawn.wrapper)).toEqual(["a"]);
    const plain = await make({ draw: {} });
    await flushPromises();
    expect(plain.wrapper.vm.ctx.gallery?.pageSize).toBe(10);
  });

  it("carries how many cards stand in a row for a stylesheet, and keeps its gallery as that changes", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.attributes("data-columns")).toBe("auto");
    const before = wrapper.vm.ctx.gallery;
    await wrapper.setProps({ draw: { pageSize: 2, columns: "3" } });
    await flushPromises();
    expect(wrapper.attributes("data-columns")).toBe("3");
    expect(wrapper.vm.ctx.gallery).toBe(before);
  });

  it("draws its search as the autocomplete, and no refresh, unless told", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.find(".f-data-gallery-search").exists()).toBe(true);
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
    expect(wrapper.find(".f-text-search.f-data-gallery-search").exists()).toBe(
      true,
    );
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(true);
  });

  it("reads a search stored as a boolean as whether it is drawn", async () => {
    const { wrapper } = await make({ draw: { search: false } });
    await flushPromises();
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: false, mode: "query" });
    expect(wrapper.find(".f-data-gallery-search").exists()).toBe(false);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "role", value: "Elder" }],
      draw: { search: { show: false } },
    });
    await flushPromises();
    expect(ids(wrapper)).toEqual(["a", "c"]);
    expect(wrapper.vm.ctx.gallery?.searchable).toBe(false);
    expect(wrapper.find(".f-data-gallery-search").exists()).toBe(false);
  });

  it("gives each block a gallery of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const props = { dataset: "people", load, draw: { pageSize: 2 } };
    const one = mount(BlockGallery, { props });
    const two = mount(BlockGallery, { props });
    await flushPromises();
    await two.vm.ctx.gallery?.loadMore();
    expect(one.vm.ctx.gallery?.records).toHaveLength(2);
    expect(two.vm.ctx.gallery?.records).toHaveLength(3);
    expect(one.vm.ctx.gallery?.id).not.toBe(two.vm.ctx.gallery?.id);
  });

  it("stands as failed where the dataset cannot be opened", async () => {
    const wrapper = mount(BlockGallery, {
      props: {
        dataset: "people",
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
    const wrapper = mount(BlockGallery, { props: { dataset: "people" } });
    await flushPromises();
    expect(wrapper.vm.ctx.status).toBe("failed");
    expect(wrapper.vm.ctx.error).toContain("people");
  });

  it("pt reaches the root and the gallery", async () => {
    const { wrapper } = await make({
      pt: { root: { id: "x" }, gallery: { "data-own": "yes" } },
    });
    await flushPromises();
    expect(wrapper.attributes("id")).toBe("x");
    expect(wrapper.get(".f-block-gallery-gallery").attributes("data-own")).toBe(
      "yes",
    );
  });
});
