// The block gallery wrapper: a block opens the dataset it names off the
// app's manifest, with no `load` handed to it, and draws it through the
// layer's Gallery.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import { openGalleryDataset } from "@zoobzio/gallery";
import { datasets } from "#datasets";
import BlockGallery from "../../../app/components/block-gallery";

const bundle = async () =>
  JSON.parse(
    JSON.stringify(
      await buildRecordsDataset(
        defineRecordsDataset({
          load: () => [
            { id: "a", name: "Ada Lovelace", role: "Elder" },
            { id: "b", name: "Grace Hopper", role: "Deacon" },
          ],
          key: "id",
          columns: [
            { key: "name", label: "Name" },
            { key: "role", label: "Role", type: "enum" },
          ],
        }),
      ),
    ),
  );

beforeEach(() => {
  datasets.people = { kind: "records", path: "/_datasets/people.wrap.json" };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.people;
});

describe("block gallery wrapper", () => {
  it("opens the dataset the app was built with", async () => {
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await bundle())),
    );
    vi.stubGlobal("fetch", fetch);
    const wrapper = mount(BlockGallery, {
      props: { dataset: "people", draw: { refresh: true } },
    });
    await flushPromises();
    await vi.waitFor(() =>
      expect(wrapper.attributes("data-status")).toBe("ready"),
    );
    expect(fetch).toHaveBeenCalledWith("/_datasets/people.wrap.json");
    expect(wrapper.text()).toContain("Grace Hopper");
    expect(wrapper.find(".f-block-gallery-gallery").exists()).toBe(true);
    // Drawn through the layer's gallery: its refresh, where the block
    // draws one, is an icon.
    expect(wrapper.find('button[aria-label="Refresh"] svg').exists()).toBe(
      true,
    );
  });

  it("keeps a load the consumer names", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const opened = openGalleryDataset<Record<string, unknown>>(await bundle());
    const load = vi.fn(async () => opened);
    const wrapper = mount(BlockGallery, {
      props: { dataset: "people", load },
    });
    await flushPromises();
    expect(load).toHaveBeenCalledWith("people");
    expect(fetch).not.toHaveBeenCalled();
    expect(wrapper.attributes("data-status")).toBe("ready");
  });

  it("stands as failed for a dataset the app has none of", async () => {
    const wrapper = mount(BlockGallery, { props: { dataset: "gone" } });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("failed");
  });
});
