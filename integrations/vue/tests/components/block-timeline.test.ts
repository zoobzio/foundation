// The block opens its dataset once mounted and draws a timeline of its
// own over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildSeriesDataset, defineSeriesDataset } from "@zoobzio/dataset";
import { openTimelineDataset } from "@zoobzio/timeline";
import type { OpenDataset } from "@zoobzio/timeline";
import BlockTimeline from "../../src/components/block-timeline.vue";

type Post = { id: string; title: string; author: string; at: string };

const posts: Post[] = [
  { id: "a", title: "First light", author: "ada", at: "2026-03-01T09:00:00Z" },
  {
    id: "b",
    title: "Second wind",
    author: "grace",
    at: "2026-03-02T09:00:00Z",
  },
  { id: "c", title: "Third rail", author: "ada", at: "2026-04-03T09:00:00Z" },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset> =>
  openTimelineDataset(
    JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<Post>({
            load: () => posts,
            label: "title",
            fields: {
              author: { label: "Author", read: (post) => post.author },
            },
          }),
        ),
      ),
    ),
  );

const make = async (props: Record<string, unknown> = {}, slots = {}) => {
  const opened = await open();
  const load = vi.fn(async () => opened);
  const wrapper = mount(BlockTimeline, {
    props: { dataset: "posts", load, draw: { limit: 2 }, ...props },
    slots,
  });
  return { wrapper, load };
};

const ids = (wrapper: Awaited<ReturnType<typeof make>>["wrapper"]) =>
  wrapper.vm.ctx.timeline?.records.map((record) =>
    wrapper.vm.ctx.timeline?.keyOf(record),
  );

describe("block timeline", () => {
  it("stands as pending until its dataset is open", async () => {
    const { wrapper, load } = await make(
      {},
      { pending: "<p class='wait'>Loading</p>" },
    );
    expect(wrapper.attributes("data-status")).toBe("pending");
    expect(wrapper.attributes("data-dataset")).toBe("posts");
    expect(wrapper.find(".wait").exists()).toBe(true);
    expect(wrapper.find(".f-data-timeline").exists()).toBe(false);
    expect(load).toHaveBeenCalledWith("posts");
  });

  it("draws a timeline over the dataset, the latest first, under its heading", async () => {
    const { wrapper } = await make({ heading: "News" });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.get("h2.f-block-timeline-heading").text()).toBe("News");
    expect(ids(wrapper)).toEqual(["c", "b"]);
    expect(wrapper.vm.ctx.timeline?.more).toBe(true);
    expect(wrapper.find(".f-block-timeline-timeline").exists()).toBe(true);
    expect(wrapper.text()).toContain("Third rail");
  });

  it("reads on a batch at a time", async () => {
    const { wrapper } = await make();
    await flushPromises();
    await wrapper.vm.ctx.timeline?.loadMore();
    expect(ids(wrapper)).toEqual(["c", "b", "a"]);
    expect(wrapper.vm.ctx.timeline?.more).toBe(false);
  });

  it("groups as the draw names, and as a timeline does without one", async () => {
    const drawn = await make({ draw: { group: "month" } });
    await flushPromises();
    expect(
      drawn.wrapper.vm.ctx.timeline?.groups.map((group) => group.key),
    ).toEqual(["2026-04", "2026-03"]);
    const plain = await make();
    await flushPromises();
    expect(plain.wrapper.vm.ctx.timeline?.grouping).toBe("day");
  });

  it("draws its search as the autocomplete, and no refresh, unless told", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.find(".f-data-timeline-search").exists()).toBe(true);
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
    expect(wrapper.find(".f-text-search.f-data-timeline-search").exists()).toBe(
      true,
    );
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(true);
  });

  it("reads a search stored as a boolean as whether it is drawn", async () => {
    const { wrapper } = await make({ draw: { search: false } });
    await flushPromises();
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: false, mode: "query" });
    expect(wrapper.find(".f-data-timeline-search").exists()).toBe(false);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "author", value: "ada" }],
      draw: { search: { show: false } },
    });
    await flushPromises();
    expect(ids(wrapper)).toEqual(["c", "a"]);
    expect(wrapper.vm.ctx.timeline?.searchable).toBe(false);
  });

  it("gives each block a timeline of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const props = { dataset: "posts", load, draw: { limit: 2 } };
    const one = mount(BlockTimeline, { props });
    const two = mount(BlockTimeline, { props });
    await flushPromises();
    await two.vm.ctx.timeline?.loadMore();
    expect(one.vm.ctx.timeline?.records).toHaveLength(2);
    expect(two.vm.ctx.timeline?.records).toHaveLength(3);
    expect(one.vm.ctx.timeline?.id).not.toBe(two.vm.ctx.timeline?.id);
  });

  it("stands as failed where the dataset cannot be opened", async () => {
    const wrapper = mount(BlockTimeline, {
      props: {
        dataset: "posts",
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
    const wrapper = mount(BlockTimeline, { props: { dataset: "posts" } });
    await flushPromises();
    expect(wrapper.vm.ctx.status).toBe("failed");
    expect(wrapper.vm.ctx.error).toContain("posts");
  });

  it("pt reaches the root and the timeline", async () => {
    const { wrapper } = await make({
      pt: { root: { id: "x" }, timeline: { "data-own": "yes" } },
    });
    await flushPromises();
    expect(wrapper.attributes("id")).toBe("x");
    expect(
      wrapper.get(".f-block-timeline-timeline").attributes("data-own"),
    ).toBe("yes");
  });
});
