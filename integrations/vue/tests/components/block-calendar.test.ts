// The block opens its dataset once mounted and draws a calendar of its
// own over it: every test builds a real dataset, hands the block a `load`
// that opens it, and reads what a visitor sees.
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildSeriesDataset, defineSeriesDataset } from "@zoobzio/dataset";
import { openCalendarDataset } from "@zoobzio/calendar";
import type { JSCalendar, OpenDataset } from "@zoobzio/calendar";
import BlockCalendar from "../../src/components/block-calendar.vue";

const today = new Date().toISOString().slice(0, 10);

const entries: JSCalendar.Entry[] = [
  {
    "@type": "Event",
    uid: "standup",
    updated: "2026-01-01T00:00:00Z",
    title: "Standup",
    start: `${today}T09:00:00`,
    duration: "PT1H",
    categories: { Platform: true },
  },
  {
    "@type": "Event",
    uid: "review",
    updated: "2026-01-01T00:00:00Z",
    title: "Review",
    start: `${today}T14:00:00`,
    duration: "PT1H",
    categories: { Design: true },
  },
];

// Sent through JSON as a served file is: what a browser opens is typed by
// nothing but the dataset's form.
const open = async (): Promise<OpenDataset> =>
  openCalendarDataset(
    JSON.parse(
      JSON.stringify(
        await buildSeriesDataset(
          defineSeriesDataset<JSCalendar.Entry>({
            load: () => entries,
            key: "uid",
            at: "start",
            label: "title",
            fields: {
              team: {
                label: "Team",
                read: (entry) => Object.keys(entry.categories ?? {}),
              },
            },
          }),
        ),
      ),
    ),
  );

const make = async (props: Record<string, unknown> = {}, slots = {}) => {
  const opened = await open();
  const load = vi.fn(async () => opened);
  const wrapper = mount(BlockCalendar, {
    props: { dataset: "events", load, ...props },
    slots,
  });
  return { wrapper, load, opened };
};

describe("block calendar", () => {
  it("stands as pending until its dataset is open", async () => {
    const { wrapper, load } = await make(
      {},
      { pending: "<p class='wait'>Loading</p>" },
    );
    expect(wrapper.attributes("data-status")).toBe("pending");
    expect(wrapper.attributes("data-dataset")).toBe("events");
    expect(wrapper.find(".wait").exists()).toBe(true);
    expect(wrapper.find(".f-data-calendar").exists()).toBe(false);
    expect(load).toHaveBeenCalledWith("events");
  });

  it("draws a calendar over the dataset, under its heading", async () => {
    const { wrapper } = await make({ heading: "What's on" });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("ready");
    expect(wrapper.get("h2.f-block-calendar-heading").text()).toBe("What's on");
    const calendar = wrapper.vm.ctx.calendar;
    expect(calendar?.entries.map((entry) => entry.uid)).toEqual([
      "standup",
      "review",
    ]);
    expect(wrapper.find(".f-block-calendar-calendar").exists()).toBe(true);
    expect(wrapper.text()).toContain("Standup");
  });

  it("opens in the view the draw names, and the dataset's without one", async () => {
    const drawn = await make({ draw: { view: "agenda" } });
    await flushPromises();
    expect(drawn.wrapper.vm.ctx.calendar?.view).toBe("agenda");
    const plain = await make();
    await flushPromises();
    expect(plain.wrapper.vm.ctx.calendar?.view).toBe("month");
  });

  it("draws its search as the autocomplete, and no refresh, unless told", async () => {
    const { wrapper } = await make();
    await flushPromises();
    expect(wrapper.find(".f-data-calendar-search").exists()).toBe(true);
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
    expect(wrapper.find(".f-text-search.f-data-calendar-search").exists()).toBe(
      true,
    );
    expect(wrapper.find('button[aria-label="Refresh"]').exists()).toBe(true);
  });

  it("reads a search stored as a boolean as whether it is drawn", async () => {
    const { wrapper } = await make({ draw: { search: false } });
    await flushPromises();
    expect(wrapper.vm.ctx.draw.search).toEqual({ show: false, mode: "query" });
    expect(wrapper.find(".f-data-calendar-search").exists()).toBe(false);
  });

  it("starts its search from the clauses, and draws none where told", async () => {
    const { wrapper } = await make({
      clauses: [{ kind: "filter", key: "team", value: "Design" }],
      draw: { search: { show: false } },
    });
    await flushPromises();
    const calendar = wrapper.vm.ctx.calendar;
    expect(calendar?.entries.map((entry) => entry.uid)).toEqual(["review"]);
    expect(calendar?.searchable).toBe(false);
  });

  it("gives each block a calendar of its own over one dataset", async () => {
    const opened = await open();
    const load = async () => opened;
    const one = mount(BlockCalendar, { props: { dataset: "events", load } });
    const two = mount(BlockCalendar, { props: { dataset: "events", load } });
    await flushPromises();
    two.vm.ctx.calendar?.show("week");
    expect(one.vm.ctx.calendar?.view).toBe("month");
    expect(one.vm.ctx.calendar?.id).not.toBe(two.vm.ctx.calendar?.id);
  });

  it("opens the dataset again where its content changes", async () => {
    const { wrapper, load } = await make();
    await flushPromises();
    const before = wrapper.vm.ctx.calendar;
    await wrapper.setProps({ dataset: "other" });
    await flushPromises();
    expect(load).toHaveBeenLastCalledWith("other");
    expect(wrapper.vm.ctx.calendar).not.toBe(before);
  });

  it("stands as failed where the dataset cannot be opened", async () => {
    const wrapper = mount(BlockCalendar, {
      props: {
        dataset: "events",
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
    const wrapper = mount(BlockCalendar, { props: { dataset: "events" } });
    await flushPromises();
    expect(wrapper.vm.ctx.status).toBe("failed");
    expect(wrapper.vm.ctx.error).toContain("events");
  });

  it("pt reaches the root and the calendar", async () => {
    const { wrapper } = await make({
      pt: { root: { id: "x" }, calendar: { "data-own": "yes" } },
    });
    await flushPromises();
    expect(wrapper.attributes("id")).toBe("x");
    expect(
      wrapper.get(".f-block-calendar-calendar").attributes("data-own"),
    ).toBe("yes");
  });
});
