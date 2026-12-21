// The block timeline wrapper: a block opens the dataset it names off the
// app's manifest, with no `load` handed to it, and draws it through the
// layer's Timeline.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildSeriesDataset, defineSeriesDataset } from "@zoobzio/dataset";
import { openTimelineDataset } from "@zoobzio/timeline";
import { datasets } from "#datasets";
import BlockTimeline from "../../../app/components/block-timeline";

const bundle = async () =>
  JSON.parse(
    JSON.stringify(
      await buildSeriesDataset(
        defineSeriesDataset({
          load: () => [
            { id: "a", title: "First light", at: "2026-03-01T09:00:00Z" },
            { id: "b", title: "Second wind", at: "2026-03-02T09:00:00Z" },
          ],
          label: "title",
        }),
      ),
    ),
  );

beforeEach(() => {
  datasets.news = { kind: "series", path: "/_datasets/news.wrap.json" };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.news;
});

describe("block timeline wrapper", () => {
  it("opens the dataset the app was built with", async () => {
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await bundle())),
    );
    vi.stubGlobal("fetch", fetch);
    const wrapper = mount(BlockTimeline, { props: { dataset: "news" } });
    await flushPromises();
    await vi.waitFor(() =>
      expect(wrapper.attributes("data-status")).toBe("ready"),
    );
    expect(fetch).toHaveBeenCalledWith("/_datasets/news.wrap.json");
    expect(wrapper.text()).toContain("Second wind");
    expect(wrapper.find(".f-block-timeline-timeline").exists()).toBe(true);
  });

  it("keeps a load the consumer names", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const opened = openTimelineDataset(await bundle());
    const load = vi.fn(async () => opened);
    const wrapper = mount(BlockTimeline, { props: { dataset: "news", load } });
    await flushPromises();
    expect(load).toHaveBeenCalledWith("news");
    expect(fetch).not.toHaveBeenCalled();
    expect(wrapper.attributes("data-status")).toBe("ready");
  });

  it("stands as failed for a dataset the app has none of", async () => {
    const wrapper = mount(BlockTimeline, { props: { dataset: "gone" } });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("failed");
  });
});
