// The block calendar wrapper: a block opens the dataset it names off the
// app's manifest, with no `load` handed to it, and draws it through the
// layer's Calendar.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildSeriesDataset, defineSeriesDataset } from "@zoobzio/dataset";
import { openCalendarDataset } from "@zoobzio/calendar";
import { datasets } from "#datasets";
import BlockCalendar from "../../../app/components/block-calendar";

const today = new Date().toISOString().slice(0, 10);

const bundle = () =>
  buildSeriesDataset(
    defineSeriesDataset({
      key: "uid",
      at: "start",
      label: "title",
      load: () => [
        {
          "@type": "Event",
          uid: "standup",
          updated: "2026-01-01T00:00:00Z",
          title: "Standup",
          start: `${today}T09:00:00`,
          duration: "PT1H",
        },
      ],
    }),
  );

beforeEach(() => {
  datasets.events = { kind: "series", path: "/_datasets/events.wrap.json" };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.events;
});

describe("block calendar wrapper", () => {
  it("opens the dataset the app was built with", async () => {
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await bundle())),
    );
    vi.stubGlobal("fetch", fetch);
    const wrapper = mount(BlockCalendar, { props: { dataset: "events" } });
    await flushPromises();
    await vi.waitFor(() =>
      expect(wrapper.attributes("data-status")).toBe("ready"),
    );
    expect(fetch).toHaveBeenCalledWith("/_datasets/events.wrap.json");
    expect(wrapper.text()).toContain("Standup");
    // The layer's Calendar names its tools in the visitor's locale.
    expect(wrapper.find(".f-block-calendar-calendar").exists()).toBe(true);
  });

  it("keeps a load the consumer names", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const opened = openCalendarDataset(await bundle());
    const load = vi.fn(async () => opened);
    const wrapper = mount(BlockCalendar, {
      props: { dataset: "events", load },
    });
    await flushPromises();
    expect(load).toHaveBeenCalledWith("events");
    expect(fetch).not.toHaveBeenCalled();
    expect(wrapper.attributes("data-status")).toBe("ready");
  });

  it("stands as failed for a dataset the app has none of", async () => {
    const wrapper = mount(BlockCalendar, { props: { dataset: "gone" } });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("failed");
  });
});
