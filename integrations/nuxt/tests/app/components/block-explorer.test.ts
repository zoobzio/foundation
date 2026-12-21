// The block explorer wrapper: a block opens the dataset it names off the
// app's manifest, with no `load` handed to it, and draws it through the
// layer's Explorer.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import {
  buildDirectoryDataset,
  defineDirectoryDataset,
} from "@zoobzio/dataset";
import { openExplorerDataset } from "@zoobzio/explorer";
import { datasets } from "#datasets";
import BlockExplorer from "../../../app/components/block-explorer";

const bundle = async () =>
  JSON.parse(
    JSON.stringify(
      await buildDirectoryDataset(
        defineDirectoryDataset({
          load: () => [
            { id: "a", name: "readme", folder: "" },
            { id: "b", name: "logo", folder: "media" },
          ],
          path: (asset) => asset.folder,
          key: "id",
          columns: [{ key: "name", label: "Name" }],
        }),
      ),
    ),
  );

beforeEach(() => {
  datasets.assets = { kind: "directory", path: "/_datasets/assets.wrap.json" };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete datasets.assets;
});

describe("block explorer wrapper", () => {
  it("opens the dataset the app was built with", async () => {
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(await bundle())),
    );
    vi.stubGlobal("fetch", fetch);
    const wrapper = mount(BlockExplorer, { props: { dataset: "assets" } });
    await flushPromises();
    await vi.waitFor(() =>
      expect(wrapper.attributes("data-status")).toBe("ready"),
    );
    expect(fetch).toHaveBeenCalledWith("/_datasets/assets.wrap.json");
    expect(wrapper.text()).toContain("readme");
    expect(wrapper.text()).toContain("media");
    expect(wrapper.find(".f-block-explorer-explorer").exists()).toBe(true);
  });

  it("keeps a load the consumer names", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const opened = openExplorerDataset(await bundle());
    const load = vi.fn(async () => opened);
    const wrapper = mount(BlockExplorer, {
      props: { dataset: "assets", load },
    });
    await flushPromises();
    expect(load).toHaveBeenCalledWith("assets");
    expect(fetch).not.toHaveBeenCalled();
    expect(wrapper.attributes("data-status")).toBe("ready");
  });

  it("stands as failed for a dataset the app has none of", async () => {
    const wrapper = mount(BlockExplorer, { props: { dataset: "gone" } });
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("failed");
  });
});
