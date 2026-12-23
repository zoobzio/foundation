// The page wrapper: each region draws through the layer's Blocks, over a
// blocks service the layer builds on its own store, so what was fetched
// for a region is shared by the region's id and its events are on the bus.
import type { PageRegionSeed } from "@zoobzio/vue/types/components/page";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { reactive } from "vue";
import { useNuxtApp } from "#app";
import { route } from "#test/mocks/app";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import Page from "../../../app/components/page";
import { createPages } from "../../../app/factories/pages";
import { accessBlocks } from "../../../app/stores/blocks";
import { adapters, api } from "#test/data/blocks";
import { fakeOptions, layouts } from "#test/data/pages";

const sermons = vi.spyOn(api, "sermons");

afterEach(() => {
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

/** The layer's page over a pages service with a page of the site open. */
const mountPage = async (id = "about", props: object = {}) => {
  sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
  const site = createPages("site", fakeOptions())();
  await site.init();
  await site.open(id);
  const wrapper = mount(Page, {
    props: { service: site, layouts, adapters, ...props },
  });
  await flushPromises();
  return { wrapper, site };
};

describe("page wrapper", () => {
  it("draws each region through the layer's blocks", async () => {
    const { wrapper } = await mountPage();
    expect(wrapper.get(".split").attributes("data-side")).toBe("start");
    const main = wrapper.get('main [data-region="main"]');
    expect(main.get("[data-prose] p").text()).toBe("About us.");
    const aside = wrapper.get('aside [data-region="aside"]');
    expect(aside.get("h3 a[data-nuxt]").attributes("href")).toBe(
      "/sermons/faith",
    );
  });

  it("holds what was fetched for each region in the blocks store, by the page and the region", async () => {
    await mountPage();
    const main = accessBlocks("page-about-main");
    const aside = accessBlocks("page-about-aside");
    expect(main.initialized).toBe(true);
    expect(main.entries.body?.status).toBe("ready");
    expect(aside.entries.recent?.status).toBe("ready");
    // The list is the draft's alone: the store holds none.
    expect(main.blocks).toEqual([]);
  });

  it("fetches nothing again over a store a server filled", async () => {
    await mountPage();
    expect(sermons).toHaveBeenCalledOnce();
    // The visitor's side: the same page, over the stores as they stand.
    const { wrapper } = await mountPage();
    expect(sermons).toHaveBeenCalledOnce();
    expect(wrapper.get("aside h3").text()).toBe("Faith & Works");
  });

  it("relays a region's events under its id, and the service's as its own", async () => {
    const fetched = vi.fn();
    useNuxtApp().hook("blocks:fetched", fetched);
    const { wrapper, site } = await mountPage();
    expect(fetched.mock.calls.map(([event]) => event.id).sort()).toEqual([
      "page-about-aside",
      "page-about-main",
    ]);
    site.recast("stack");
    expect(wrapper.emitted("edited")).toHaveLength(1);
  });

  it("fetches a region's blocks in the route, and again as it moves", async () => {
    route.params = { id: "ada" };
    const { wrapper, site } = await mountPage();
    site.fill("main", [{ id: "who", type: "profile", payload: {} }]);
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile ada");
    route.params = { id: "grace" };
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile grace");
    // The blocks that read nothing of the route are left as they were.
    expect(sermons).toHaveBeenCalledOnce();
  });

  it("lays the page's context over the route's", async () => {
    route.params = { path: ["people", "ada"] };
    const { wrapper, site } = await mountPage("about", {
      context: { params: { id: "ada" } },
    });
    site.fill("main", [{ id: "who", type: "profile", payload: {} }]);
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile ada");
    await wrapper.setProps({ context: { params: { id: "grace" } } });
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile grace");
  });

  it("lets a consumer's blocks stand over the layer's", async () => {
    const { wrapper } = await mountPage("about", {
      blocks: (seed: PageRegionSeed) =>
        new BlocksService(`own-${seed.id}`, {}, reactive(createBlocksState()), {
          adapters,
          source: seed.source,
        }),
    });
    expect(accessBlocks("page-about-main").entries).toEqual({});
    expect(wrapper.vm.ctx.regions.map(({ service }) => service.id)).toEqual([
      "own-page-about-main",
      "own-page-about-aside",
    ]);
    // Still the layer's Blocks, whoever holds the list.
    expect(wrapper.find("aside h3 a[data-nuxt]").exists()).toBe(true);
  });

  it("draws the draft of the open page, as it is edited", async () => {
    const { wrapper, site } = await mountPage("home");
    expect(wrapper.get("main.stack a[data-nuxt]").attributes("href")).toBe(
      "/visit",
    );
    expect(accessBlocks("page-home-main").initialized).toBe(true);

    site.recast("split");
    await flushPromises();
    expect(wrapper.find(".split aside [data-region]").exists()).toBe(true);
    expect(wrapper.get(".split main [data-prose] p").text()).toBe(
      "Grace and peace.",
    );

    site.fill("main", []);
    await flushPromises();
    expect(wrapper.find("[data-block]").exists()).toBe(false);
  });

  it("writes an edit made through a region's service to the draft", async () => {
    const { wrapper, site } = await mountPage("home");
    expect(site.drifted).toBe(false);
    // What a builder edits a region through: the region's own service.
    const main = wrapper.vm.ctx.regions.find(({ name }) => name === "main");
    main?.service.remove("hero");
    expect(site.drifted).toBe(true);
    expect(site.draft?.regions.main?.map((block) => block.id)).toEqual([
      "body",
    ]);
    await flushPromises();
    expect(wrapper.find('[data-block="hero"]').exists()).toBe(false);
    site.revert();
    await flushPromises();
    expect(site.drifted).toBe(false);
    expect(
      wrapper.vm.ctx.regions
        .find(({ name }) => name === "main")
        ?.service.blocks.map((block) => block.id),
    ).toEqual(["hero", "body"]);
    expect(wrapper.find('[data-block="hero"]').exists()).toBe(true);
  });
});
