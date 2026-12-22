// The blocks wrapper: each of the renderers the layer wraps draws through
// its wrapper, so a block's links are NuxtLinks and its rich text is the
// app's prose, in a list of blocks as on its own.
import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, markRaw, nextTick, reactive } from "vue";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import Blocks from "../../../app/components/blocks";
import BlockCards from "../../../app/components/block-cards";
import BlockEmbed from "../../../app/components/block-embed";
import BlockHero from "../../../app/components/block-hero";
import BlockList from "../../../app/components/block-list";
import BlockProse from "../../../app/components/block-prose";
import { adapters, api, fakeBlocks } from "#test/data/blocks";

const sermons = vi.spyOn(api, "sermons");

afterEach(() => {
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

const tree = {
  type: "root" as const,
  children: [
    {
      type: "element" as const,
      tagName: "p",
      properties: {},
      children: [{ type: "text" as const, value: "Grace and peace." }],
    },
  ],
};

const mountBlocks = async (props: object = {}) => {
  sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
  const service = new BlocksService(
    "home",
    {},
    reactive(createBlocksState(fakeBlocks())),
    { adapters },
  );
  const wrapper = mount(Blocks, { props: { service, ...props } });
  await service.init();
  await nextTick();
  return { wrapper, service };
};

describe("blocks wrapper", () => {
  it("draws each block through the layer's renderer", async () => {
    const { wrapper } = await mountBlocks();
    const hero = wrapper.get('[data-block="hero"]');
    expect(hero.get("a[data-nuxt]").attributes("href")).toBe("/visit");

    const body = wrapper.get('[data-block="body"]');
    expect(body.get("[data-prose] p").text()).toBe("Grace and peace.");

    const recent = wrapper.get('[data-block="recent"]');
    expect(recent.get("h3 a[data-nuxt]").attributes("href")).toBe(
      "/sermons/faith",
    );
    expect(recent.get(".f-block-card-body [data-prose]").text()).toBe(
      "Faith & Works",
    );
    expect(
      recent.get("a.f-block-cards-action[data-nuxt]").attributes("href"),
    ).toBe("/sermons");

    const week = wrapper.get('[data-block="week"]');
    expect(week.get("h3 a[data-nuxt]").attributes("href")).toBe(
      "/events/prayer",
    );
    expect(week.get(".f-block-list-body [data-prose]").text()).toBe(
      "An hour of prayer.",
    );
  });

  it("lets a consumer's renderer stand over the layer's", async () => {
    const Plain = markRaw(
      defineComponent({
        name: "Plain",
        setup() {
          return () => h("pre", "plain");
        },
      }),
    );
    const { wrapper } = await mountBlocks({
      renderers: { prose: { component: Plain } },
    });
    expect(wrapper.get('[data-block="body"]').text()).toBe("plain");
    expect(wrapper.find('[data-block="hero"] a[data-nuxt]').exists()).toBe(
      true,
    );
  });

  it("relays the service's events as its own", async () => {
    const { wrapper, service } = await mountBlocks();
    service.remove("body");
    expect(wrapper.emitted("fetched")).toHaveLength(4);
    expect(wrapper.emitted("removed")).toHaveLength(1);
  });
});

describe("block wrappers", () => {
  it("the prose block renders its tree through the app's prose", () => {
    const wrapper = mount(BlockProse, { props: { tree } });
    expect(wrapper.get("[data-prose] p").text()).toBe("Grace and peace.");
    expect(wrapper.attributes("data-width")).toBe("normal");
  });

  it("the prose block lists its headings through the layer's table of contents", () => {
    const headed = {
      type: "root" as const,
      children: [
        {
          type: "element" as const,
          tagName: "h2",
          properties: { id: "our-story" },
          children: [{ type: "text" as const, value: "Our story" }],
        },
        ...tree.children,
      ],
    };
    const wrapper = mount(BlockProse, {
      props: { tree: headed, draw: { toc: true } },
    });
    expect(wrapper.attributes("data-toc")).toBe("");
    const link = wrapper.get(".f-block-prose-toc a[data-nuxt]");
    expect(link.attributes("href")).toBe("#our-story");
    expect(link.text()).toBe("Our story");
    expect(wrapper.get(".f-block-prose-body [data-prose] h2").text()).toBe(
      "Our story",
    );
  });

  it("the prose block, edited, writes in the layer's editor", async () => {
    const wrapper = mount(BlockProse, {
      props: { tree, editing: true },
      attachTo: document.body,
    });
    const text = wrapper.get(".f-block-prose-body");
    expect(text.get("[data-prose] p").text()).toBe("Grace and peace.");
    await text.trigger("click");
    await flushPromises();
    // The layer's editor: each tool draws its icon.
    expect(
      wrapper
        .find(".f-data-editor .f-data-editor-tool svg[data-icon]")
        .exists(),
    ).toBe(true);
    wrapper.unmount();
  });

  it("the hero block renders its body through the app's prose, and its actions through NuxtLink", () => {
    const wrapper = mount(BlockHero, {
      props: {
        body: {
          type: "root",
          children: [
            {
              type: "element",
              tagName: "h1",
              properties: {},
              children: [{ type: "text", value: "Welcome" }],
            },
          ],
        },
        actions: [
          { label: "Visit", to: "/visit" },
          { label: "table.refresh", to: "/again" },
        ],
        draw: { align: "center" },
        pt: { link: () => ({ class: "custom" }) },
      },
    });
    expect(wrapper.get(".f-block-hero-body [data-prose] h1").text()).toBe(
      "Welcome",
    );
    const actions = wrapper.findAll("a[data-nuxt]");
    expect(actions.map((action) => action.text())).toEqual([
      "Visit",
      "Refresh",
    ]);
    expect(actions[0]?.attributes("href")).toBe("/visit");
    expect(actions[0]?.classes()).toContain("custom");
    expect(wrapper.attributes("data-align")).toBe("center");
  });

  it("the hero block, edited, writes in the layer's editor and names its picture with the layer's input", async () => {
    const wrapper = mount(BlockHero, {
      props: {
        body: tree,
        media: { src: "/hero.jpg", alt: "The church" },
        editing: true,
      },
      attachTo: document.body,
    });
    const trigger = wrapper.get(".f-block-hero-media-edit");
    expect(trigger.attributes("aria-label")).toBe("Change image");

    await wrapper.get(".f-block-hero-body").trigger("click");
    await flushPromises();
    // The layer's editor: each tool draws its icon.
    expect(
      wrapper
        .find(".f-data-editor .f-data-editor-tool svg[data-icon]")
        .exists(),
    ).toBe(true);

    await trigger.trigger("click");
    await flushPromises();
    const form = document.body.querySelector(".f-block-media-input");
    expect(form?.querySelector("[data-field='src']")?.textContent).toContain(
      "Image address",
    );
    const edits = (): unknown[] => wrapper.emitted("edit") ?? [];
    form
      ?.querySelector<HTMLButtonElement>(".f-block-media-input-remove")
      ?.click();
    expect(edits()).toEqual([[{ media: undefined }]]);
    wrapper.unmount();
  });

  it("the hero block, edited with no picture, offers one in the visitor's locale", () => {
    const wrapper = mount(BlockHero, { props: { body: tree, editing: true } });
    const trigger = wrapper.get(".f-block-hero-media-edit");
    expect(trigger.attributes("aria-label")).toBe("Add image");
    expect(trigger.get("span.f-span").text()).toBe("Add image");
  });

  it("the cards block, edited, writes in the layer's editor and names a picture in the visitor's locale", async () => {
    const wrapper = mount(BlockCards, {
      props: {
        items: [
          { title: "One", body: tree, media: { src: "/one.jpg", alt: "" } },
          { title: "Two" },
        ],
        editing: true,
      },
      attachTo: document.body,
    });
    const [held, bare] = wrapper.findAll(".f-block-card-media-edit");
    expect(held?.attributes("aria-label")).toBe("Change image");
    expect(bare?.attributes("aria-label")).toBe("Add image");
    expect(bare?.get("span.f-span").text()).toBe("Add image");

    await wrapper.get("div.f-block-card-body").trigger("click");
    await flushPromises();
    expect(
      wrapper
        .find(".f-data-editor .f-data-editor-tool svg[data-icon]")
        .exists(),
    ).toBe(true);

    await held?.trigger("click");
    await flushPromises();
    const form = document.body.querySelector(".f-block-media-input");
    expect(form?.querySelector("[data-field='src']")?.textContent).toContain(
      "Image address",
    );
    wrapper.unmount();
  });

  it("the list block, edited, writes in the layer's editor", async () => {
    const wrapper = mount(BlockList, {
      props: { items: [{ title: "One", body: tree }], editing: true },
      attachTo: document.body,
    });
    await wrapper.get("div.f-block-list-body").trigger("click");
    await flushPromises();
    expect(
      wrapper
        .find(".f-data-editor .f-data-editor-tool svg[data-icon]")
        .exists(),
    ).toBe(true);
    wrapper.unmount();
  });

  it("the embed block, edited, names its lines in the visitor's locale", () => {
    const wrapper = mount(BlockEmbed, {
      props: {
        src: "https://www.youtube.com/embed/abc",
        title: "Recording",
        editing: true,
      },
    });
    expect(wrapper.get(".f-block-embed-title").attributes("aria-label")).toBe(
      "Embed title",
    );
    expect(wrapper.get(".f-block-embed-address").attributes("aria-label")).toBe(
      "Embed address",
    );
  });

  it("the cards block keeps a consumer's pt over the layer's", () => {
    const wrapper = mount(BlockCards, {
      props: {
        items: [{ title: "Faith", link: { to: "/sermons/faith" } }],
        action: { label: "All", to: "/sermons" },
        pt: { link: () => ({ class: "mine" }) },
      },
    });
    const link = wrapper.get("h3 a[data-nuxt]");
    expect(link.classes()).toContain("mine");
    expect(link.attributes("href")).toBe("/sermons/faith");
    expect(wrapper.get(".f-block-cards-action").text()).toBe("All");
  });

  it("the list block draws no action label without an action", () => {
    const wrapper = mount(BlockList, {
      props: { items: [{ title: "Prayer" }] },
    });
    expect(wrapper.find(".f-block-list-action").exists()).toBe(false);
    expect(wrapper.get("h3").text()).toBe("Prayer");
  });
});
