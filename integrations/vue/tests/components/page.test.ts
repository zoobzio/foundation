import type {
  PageProps,
  PageRegionSeed,
} from "../../src/types/components/page";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createSSRApp, h, reactive } from "vue";
import { renderToString } from "vue/server-renderer";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import Page from "../../src/components/page.vue";
import { adapters, api } from "#test/data/blocks";
import { layouts } from "#test/data/pages";
import { makePages } from "#test/mount/pages";

const sermons = vi.spyOn(api, "sermons");

afterEach(() => {
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

/** A page over a service with a page of the site open. */
const mountPage = async (id = "home", overrides: Partial<PageProps> = {}) => {
  const { service } = makePages();
  await service.open(id);
  const wrapper = mount(Page, {
    props: { service, layouts, adapters, ...overrides },
  });
  await flushPromises();
  return { wrapper, service };
};

/** A blocks service over a container of its own, as the page makes one. */
const own = (seed: PageRegionSeed) =>
  new BlocksService(seed.id, {}, reactive(createBlocksState()), {
    adapters,
    source: seed.source,
  });

describe("page", () => {
  it("draws the open page through the layout of its kind", async () => {
    const { wrapper } = await mountPage();
    expect(wrapper.attributes("data-kind")).toBe("stack");
    expect(wrapper.attributes("data-status")).toBe("drawn");
    const region = wrapper.get('main.stack [data-region="main"]');
    expect(
      region.findAll("[data-block]").map((b) => b.attributes("data-block")),
    ).toEqual(["hero", "body"]);
    expect(region.get('[data-block="body"]').text()).toBe("Grace and peace.");
  });

  it("hands the layout the config through the kind's schema", async () => {
    const { wrapper, service } = await mountPage("about");
    expect(wrapper.get(".split").attributes("data-side")).toBe("start");
    service.edit({ config: {} });
    await flushPromises();
    // The schema's default, which the stored config does not hold.
    expect(wrapper.get(".split").attributes("data-side")).toBe("end");
  });

  it("draws each region the kind names, and not a list it holds", async () => {
    sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
    const { wrapper } = await mountPage("about");
    expect(wrapper.get("aside").attributes("data-count")).toBe("1");
    expect(wrapper.get('aside [data-region="aside"]').text()).toContain(
      "Faith & Works",
    );
    expect(wrapper.find('[data-region="footer"]').exists()).toBe(false);
    expect(wrapper.find('[data-block="week"]').exists()).toBe(false);
  });

  it("draws a region the page holds no list for as empty", async () => {
    const { wrapper, service } = await mountPage();
    service.edit({ kind: "split", config: {}, regions: {} });
    await flushPromises();
    expect(wrapper.find('[data-region="aside"]').exists()).toBe(true);
    expect(wrapper.find("[data-block]").exists()).toBe(false);
  });

  it("follows the draft as a region is filled", async () => {
    const { wrapper, service } = await mountPage();
    const [hero, body] = service.draft?.regions.main ?? [];
    service.fill("main", [
      body!,
      hero!,
      { id: "more", type: "article", payload: { text: "And more." } },
    ]);
    await flushPromises();
    expect(
      wrapper.findAll("[data-block]").map((b) => b.attributes("data-block")),
    ).toEqual(["body", "hero", "more"]);
    expect(wrapper.get('[data-block="more"]').text()).toBe("And more.");
    service.revert();
    await flushPromises();
    expect(wrapper.findAll("[data-block]")).toHaveLength(2);
  });

  it("fetches a block again where its payload changed", async () => {
    const { wrapper, service } = await mountPage();
    service.fill("main", [
      { id: "body", type: "article", payload: { text: "Rewritten." } },
    ]);
    await flushPromises();
    expect(wrapper.get('[data-block="body"]').text()).toBe("Rewritten.");
  });

  it("keeps a region's service through a recast, and what it fetched", async () => {
    const made: string[] = [];
    const { wrapper, service } = await mountPage("about", {
      blocks: (seed) => {
        made.push(seed.id);
        return own(seed);
      },
    });
    expect(made).toEqual(["page-about-main", "page-about-aside"]);
    service.recast("stack");
    await flushPromises();
    expect(made).toEqual(["page-about-main", "page-about-aside"]);
    expect(wrapper.find("aside").exists()).toBe(false);
    expect(wrapper.get('main.stack [data-block="body"]').text()).toBe(
      "About us.",
    );
  });

  it("makes its services per page, and follows the one that is open", async () => {
    const seeds: PageRegionSeed[] = [];
    const { wrapper, service } = await mountPage("home", {
      blocks: (seed) => {
        seeds.push(seed);
        return own(seed);
      },
    });
    await service.open("about");
    await flushPromises();
    expect(seeds.map(({ id, scope, name }) => ({ id, scope, name }))).toEqual([
      { id: "page-home-main", scope: "home", name: "main" },
      { id: "page-about-main", scope: "about", name: "main" },
      { id: "page-about-aside", scope: "about", name: "aside" },
    ]);
    // Both pages hold a block "body": each is drawn from its own.
    expect(wrapper.get('main [data-block="body"]').text()).toBe("About us.");
    service.close();
    await flushPromises();
    expect(wrapper.attributes("data-status")).toBe("empty");
  });

  it("leaves a block to the fetch another page has out for it", async () => {
    sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
    // Two pages over the containers of one: as where a page is drawn
    // again while the first is still up.
    const states = new Map<string, ReturnType<typeof createBlocksState>>();
    const blocks = (seed: PageRegionSeed) => {
      const state = states.get(seed.id) ?? reactive(createBlocksState());
      states.set(seed.id, state);
      return new BlocksService(seed.id, {}, state, {
        adapters,
        source: seed.source,
      });
    };
    const { service } = makePages();
    await service.open("about");
    const props = { service, layouts, adapters, blocks };
    const first = mount(Page, { props });
    const second = mount(Page, { props });
    await flushPromises();
    expect(sermons).toHaveBeenCalledOnce();
    expect(first.get("aside").text()).toContain("Faith & Works");
    expect(second.get("aside").text()).toContain("Faith & Works");
  });

  it("fetches its blocks in the context it is given, and again as it changes", async () => {
    const { wrapper, service } = await mountPage("home", {
      context: { params: { id: "ada" } },
    });
    service.fill("main", [{ id: "who", type: "profile", payload: {} }]);
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile ada");
    await wrapper.setProps({ context: { params: { id: "grace" } } });
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile grace");
  });

  it("marks a block that reads a context the page was not given", async () => {
    const { wrapper, service } = await mountPage();
    service.fill("main", [{ id: "who", type: "profile", payload: {} }]);
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').attributes("data-status")).toBe(
      "failed",
    );
  });

  it("fetches again over a container filled at another address", async () => {
    // One page drawn after another over the containers of the first, as
    // where a visitor goes from one address of a page to the next.
    const states = new Map<string, ReturnType<typeof createBlocksState>>();
    const blocks = (seed: PageRegionSeed) => {
      const state = states.get(seed.id) ?? reactive(createBlocksState());
      states.set(seed.id, state);
      return new BlocksService(seed.id, {}, state, {
        adapters,
        source: seed.source,
        context: seed.context,
      });
    };
    const { service } = makePages();
    await service.open("home");
    service.fill("main", [
      { id: "who", type: "profile", payload: {} },
      { id: "recent", type: "sermons", payload: { limit: 2 } },
    ]);
    const props = { service, layouts, adapters, blocks };
    const first = mount(Page, {
      props: { ...props, context: { params: { id: "ada" } } },
    });
    await flushPromises();
    expect(first.get('[data-block="who"]').text()).toBe("Profile ada");
    first.unmount();
    const second = mount(Page, {
      props: { ...props, context: { params: { id: "grace" } } },
    });
    await flushPromises();
    expect(second.get('[data-block="who"]').text()).toBe("Profile grace");
    expect(sermons).toHaveBeenCalledOnce();
  });

  it("shows why a page of an unknown kind is not drawn", async () => {
    const { wrapper } = await mountPage("poster");
    expect(wrapper.attributes("data-status")).toBe("unread");
    expect(wrapper.vm.ctx.unread).toEqual({
      stage: "kind",
      error: 'pages: no kind "poster"',
    });
    expect(wrapper.find("[data-region]").exists()).toBe(false);
  });

  it("serves the unread slot a config its kind cannot read", async () => {
    const { service } = makePages();
    await service.open("broken");
    const wrapper = mount(Page, {
      props: { service, layouts, adapters },
      slots: {
        unread: ({ unread }) => h("p", { class: "why" }, unread?.stage),
      },
    });
    expect(wrapper.get(".why").text()).toBe("config");
  });

  it("names a kind no layout draws", async () => {
    const { wrapper } = await mountPage("home", {
      layouts: { split: layouts.split },
    });
    expect(wrapper.vm.ctx.unread?.stage).toBe("layout");
    expect(wrapper.vm.ctx.kind?.key).toBe("stack");
    expect(wrapper.attributes("data-status")).toBe("unread");
  });

  it("shows the empty slot with no page open", () => {
    const { service } = makePages();
    const wrapper = mount(Page, {
      props: { service, layouts, adapters },
      slots: { empty: () => h("p", { class: "none" }, "No page") },
    });
    expect(wrapper.attributes("data-status")).toBe("empty");
    expect(wrapper.get(".none").text()).toBe("No page");
    expect(wrapper.vm.ctx.pages.id).toBe(service.id);
  });

  it("relays the service's events as its own", async () => {
    const { wrapper, service } = await mountPage();
    service.recast("split");
    await service.save();
    await service.open("about");
    expect(wrapper.emitted("edited")).toHaveLength(1);
    expect(wrapper.emitted("saved")).toHaveLength(1);
    expect(wrapper.emitted("opened")?.[0]?.[0]).toMatchObject({
      id: "test-pages",
    });
  });

  it("lays passthrough over its parts and replaces a region", async () => {
    sermons.mockRejectedValue(new Error("down"));
    const { service } = makePages();
    await service.open("about");
    const wrapper = mount(Page, {
      props: {
        service,
        layouts,
        adapters,
        pt: {
          root: { class: "mine" },
          region: (region) => ({ class: `in-${region.name}` }),
        },
      },
      slots: {
        failed: ({ block }) => h("p", { class: "failed" }, block.error ?? ""),
      },
    });
    await flushPromises();
    expect(wrapper.classes()).toContain("mine");
    expect(wrapper.get('[data-region="aside"]').classes()).toContain(
      "in-aside",
    );
    // The blocks' own slot, handed on to each region's blocks.
    expect(wrapper.get('[data-block="recent"] .failed').text()).toBe("down");
    const custom = mount(Page, {
      props: { service, layouts, adapters },
      slots: {
        region: ({ region }) =>
          h("p", { class: "own" }, `${region.name}:${region.service.id}`),
      },
    });
    expect(custom.findAll(".own").map((own) => own.text())).toEqual([
      "main:page-about-main",
      "aside:page-about-aside",
    ]);
  });

  it("fetches its blocks before a server sends the page", async () => {
    sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
    const { service } = makePages();
    await service.open("about");
    const html = await renderToString(
      createSSRApp({
        render: () => h(Page, { service, layouts, adapters }),
      }),
    );
    expect(html).toContain("About us.");
    expect(html).toContain("Faith &amp; Works");
  });

  it("writes a region's edits to the draft, as each is made", async () => {
    const made = new Map<string, BlocksService>();
    const edited = vi.fn();
    const { wrapper, service } = await mountPage("home", {
      blocks: (seed) => {
        const region = own(seed);
        made.set(seed.name, region);
        return region;
      },
    });
    service.on("edited", edited);
    const main = made.get("main")!;
    expect(service.drifted).toBe(false);

    main.insert({
      type: "article",
      payload: { text: "And more." },
      id: "more",
    });
    expect(service.drifted).toBe(true);
    expect(service.draft?.regions.main?.map((block) => block.id)).toEqual([
      "hero",
      "body",
      "more",
    ]);
    main.move("more", 0);
    main.update("more", { payload: { text: "First." } });
    main.remove("hero");
    expect(service.draft?.regions.main).toEqual([
      { id: "more", type: "article", payload: { text: "First." } },
      { id: "body", type: "article", payload: { text: "Grace and peace." } },
    ]);
    // One write of the draft for each edit, and none for following it.
    await flushPromises();
    expect(edited).toHaveBeenCalledTimes(4);
    expect(wrapper.get('[data-block="more"]').text()).toBe("First.");

    // The draft put back is the region's list again, and no edit of it.
    service.revert();
    await flushPromises();
    expect(main.blocks.map((block) => block.id)).toEqual(["hero", "body"]);
    expect(service.drifted).toBe(false);
    expect(edited).toHaveBeenCalledTimes(4);
  });

  it("holds a region's list in the draft alone", async () => {
    const states = new Map<string, ReturnType<typeof createBlocksState>>();
    const made = new Map<string, BlocksService>();
    const { service } = await mountPage("home", {
      blocks: (seed) => {
        const state = reactive(createBlocksState());
        states.set(seed.name, state);
        const region = new BlocksService(seed.id, {}, state, {
          adapters,
          source: seed.source,
        });
        made.set(seed.name, region);
        return region;
      },
    });
    const main = made.get("main")!;
    // The service's list is the draft's own, and its container holds none.
    expect(main.blocks).toBe(service.draft?.regions.main);
    expect(states.get("main")?.blocks).toEqual([]);
    expect(Object.keys(main.entries)).toEqual(["hero", "body"]);
    // What was fetched for a block that left the draft is dropped.
    service.fill("main", [service.draft!.regions.main![1]!]);
    await flushPromises();
    expect(Object.keys(main.entries)).toEqual(["body"]);
    // A service that outlived its page neither draws nor edits another's.
    await service.open("about", { force: true });
    await flushPromises();
    expect(main.blocks).toEqual([]);
    main.insert({ id: "stray", type: "article", payload: { text: "No." } });
    expect(service.draft?.regions.main?.map((block) => block.id)).toEqual([
      "body",
    ]);
  });

  it("writes nothing to the draft for a region the page holds no list for", async () => {
    const edited = vi.fn();
    const { service } = await mountPage();
    service.edit({ kind: "split", config: {}, regions: {} });
    service.on("edited", edited);
    await flushPromises();
    expect(service.draft?.regions).toEqual({});
    expect(edited).not.toHaveBeenCalled();
  });

  it("writes an edit once where two pages draw the one region, whoever made it", async () => {
    const states = new Map<string, ReturnType<typeof createBlocksState>>();
    const seeds = new Map<string, PageRegionSeed>();
    const blocks = (seed: PageRegionSeed) => {
      const state = states.get(seed.id) ?? reactive(createBlocksState());
      states.set(seed.id, state);
      seeds.set(seed.id, seed);
      return new BlocksService(seed.id, {}, state, {
        adapters,
        source: seed.source,
      });
    };
    const { service } = makePages();
    await service.open("home");
    const props = { service, layouts, adapters, blocks };
    mount(Page, { props });
    mount(Page, { props });
    await flushPromises();
    const edited = vi.fn();
    service.on("edited", edited);
    // A builder's own service over the region's container, and its list
    // where the region's is: in the draft.
    const builder = new BlocksService(
      "page-home-main",
      {},
      states.get("page-home-main")!,
      { adapters, source: seeds.get("page-home-main")!.source },
    );
    builder.remove("hero");
    await flushPromises();
    expect(service.draft?.regions.main?.map((block) => block.id)).toEqual([
      "body",
    ]);
    expect(edited).toHaveBeenCalledOnce();
  });
});
