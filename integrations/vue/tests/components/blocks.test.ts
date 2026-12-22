import type { Block, Context, State } from "@zoobzio/blocks";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, markRaw, nextTick, reactive, ref } from "vue";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import BlockHero from "../../src/components/block-hero.vue";
import Blocks from "../../src/components/blocks.vue";
import { adapters, api, fakeBlocks } from "#test/data/blocks";
import { makeBlocks } from "#test/mount/blocks";

const sermons = vi.spyOn(api, "sermons");

afterEach(() => {
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

/** A renderer of the test's own: what an app registers beside the package's. */
const Quote = markRaw(
  defineComponent({
    name: "Quote",
    props: { text: String, draw: Object, cite: String },
    setup(props) {
      return () =>
        h("blockquote", { "data-align": props.draw?.align }, [
          props.text,
          props.cite,
        ]);
    },
  }),
);

const mountBlocks = (
  blocks: Block[] = fakeBlocks(),
  options: { props?: object; slots?: Record<string, string> } = {},
) => {
  const made = makeBlocks(blocks);
  const wrapper = mount(Blocks, {
    props: { service: made.service, ...options.props },
    slots: options.slots,
  });
  return { ...made, wrapper };
};

describe("blocks", () => {
  it("carries that it is being edited, and nothing where it is not", () => {
    expect(mountBlocks().wrapper.attributes("data-editing")).toBeUndefined();
    const { wrapper } = mountBlocks(fakeBlocks(), {
      props: { editing: true },
    });
    expect(wrapper.attributes("data-editing")).toBe("true");
  });

  it("hands a block that is edited where it is drawn that it is", async () => {
    const drawn = mountBlocks();
    await drawn.service.init();
    await flushPromises();
    expect(
      drawn.wrapper.get(".f-block-hero").attributes("data-editing"),
    ).toBeUndefined();

    const { wrapper, service } = mountBlocks(fakeBlocks(), {
      props: { editing: true },
    });
    await service.init();
    await flushPromises();
    // The hero is edited where it is drawn, and its adapter writes back.
    expect(wrapper.get(".f-block-hero").attributes("data-editing")).toBe(
      "true",
    );
    // The prose block is not, so it draws as it does otherwise.
    expect(
      wrapper.get(".f-block-prose").attributes("data-editing"),
    ).toBeUndefined();
    expect(wrapper.get(".f-block-prose").attributes("editing")).toBeUndefined();
    const { ctx } = wrapper.vm as unknown as {
      ctx: { items: { id: string; editable: boolean }[] };
    };
    expect(ctx.items.map((item) => item.editable)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it("writes what a block changed to its payload, and draws it anew", async () => {
    const { wrapper, service } = mountBlocks(fakeBlocks(), {
      props: { editing: true },
    });
    await service.init();
    await flushPromises();
    const hero = wrapper.getComponent(BlockHero);
    hero.vm.$emit("edit", {
      body: {
        type: "root",
        children: [
          {
            type: "element",
            tagName: "h1",
            properties: {},
            children: [{ type: "text", value: "Come and see" }],
          },
        ],
      },
    });
    expect(service.find("hero")?.payload).toEqual({ tagline: "Come and see" });
    await flushPromises();
    expect(wrapper.get(".f-block-hero h1").text()).toBe("Come and see");

    hero.vm.$emit("edit", { media: { src: "/nave.jpg", alt: "The nave" } });
    expect(service.find("hero")?.payload).toEqual({
      tagline: "Come and see",
      image: { src: "/nave.jpg", alt: "The nave" },
    });
    await flushPromises();
    expect(wrapper.get(".f-block-hero img").attributes("src")).toBe(
      "/nave.jpg",
    );
  });

  it("edits no block whose adapter has no write, or whose renderer is not editable", async () => {
    const { wrapper, service } = mountBlocks(fakeBlocks(), {
      props: { editing: true, renderers: { hero: { editable: false } } },
    });
    await service.init();
    await flushPromises();
    expect(
      wrapper.get(".f-block-hero").attributes("data-editing"),
    ).toBeUndefined();
  });

  it("draws a row for each block, in order, with where it stands", () => {
    const { wrapper } = mountBlocks();
    const rows = wrapper.findAll(".f-blocks-block");
    expect(rows.map((row) => row.attributes("data-block"))).toEqual([
      "hero",
      "body",
      "recent",
    ]);
    expect(rows.map((row) => row.attributes("data-renderer"))).toEqual([
      "hero",
      "prose",
      "cards",
    ]);
    expect(rows[0]?.attributes("data-type")).toBe("welcome");
    expect(rows[0]?.attributes("data-status")).toBe("idle");
    expect(rows[0]?.element.children).toHaveLength(0);
  });

  it("draws each block through its renderer once it is fetched", async () => {
    sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
    const { wrapper, service } = mountBlocks();
    await service.init();
    await nextTick();
    const [hero, body, recent] = wrapper.findAll(".f-blocks-block");
    expect(hero?.attributes("data-status")).toBe("ready");
    expect(hero?.get(".f-block-hero h1").text()).toBe("Welcome home");
    expect(body?.get(".f-block-prose p").text()).toBe("Grace and peace.");
    expect(recent?.get(".f-block-card a").attributes("href")).toBe(
      "/sermons/faith",
    );
  });

  it("hands a renderer the block's draw over its adapter's", async () => {
    const { wrapper, service } = mountBlocks([
      { id: "a", type: "article", payload: { text: "One" } },
      {
        id: "b",
        type: "article",
        payload: { text: "Two" },
        draw: { width: "wide" },
      },
    ]);
    await service.init();
    await nextTick();
    expect(
      wrapper
        .findAll(".f-block-prose")
        .map((block) => block.attributes("data-width")),
    ).toEqual(["narrow", "wide"]);
  });

  it("marks itself while a fetch is out", async () => {
    let land!: (value: { slug: string; title: string }[]) => void;
    sermons.mockReturnValue(new Promise((resolve) => (land = resolve)));
    const { wrapper, service } = mountBlocks();
    const fetching = service.fetch();
    await nextTick();
    expect(wrapper.attributes("data-loading")).toBe("true");
    expect(wrapper.get('[data-block="recent"]').attributes("data-status")).toBe(
      "pending",
    );
    land([]);
    await fetching;
    await nextTick();
    expect(wrapper.attributes("data-loading")).toBeUndefined();
  });

  it("shows the pending slot until a block's props are held", async () => {
    const { wrapper, service } = mountBlocks(undefined, {
      slots: {
        pending: `<template #pending="{ block }"><i>{{ block.id }}</i></template>`,
      },
    });
    expect(wrapper.findAll("i").map((i) => i.text())).toEqual([
      "hero",
      "body",
      "recent",
    ]);
    await service.init();
    await nextTick();
    expect(wrapper.find("i").exists()).toBe(false);
  });

  it("shows the failed slot for a block that failed, and draws the rest", async () => {
    sermons.mockRejectedValue(new Error("down"));
    const { wrapper, service } = mountBlocks(undefined, {
      slots: {
        failed: `<template #failed="{ block }"><b>{{ block.error }}</b></template>`,
      },
    });
    await service.init();
    await nextTick();
    expect(wrapper.get('[data-block="recent"] b').text()).toBe("down");
    expect(wrapper.find(".f-block-hero").exists()).toBe(true);
  });

  it("draws nothing for a failed block by default", async () => {
    sermons.mockRejectedValue(new Error("down"));
    const { wrapper, service } = mountBlocks();
    await service.init();
    await nextTick();
    const row = wrapper.get('[data-block="recent"]');
    expect(row.attributes("data-status")).toBe("failed");
    expect(row.element.children).toHaveLength(0);
  });

  it("shows the failed slot for a renderer it has no component for", async () => {
    const { wrapper, service } = mountBlocks(
      [{ id: "q", type: "quote", payload: { text: "Selah" } }],
      { slots: { failed: `<b>none</b>` } },
    );
    await service.init();
    await nextTick();
    expect(wrapper.get('[data-block="q"]').text()).toBe("none");
  });

  it("draws an app's own renderer beside the package's", async () => {
    const { wrapper, service } = mountBlocks(
      [
        {
          id: "q",
          type: "quote",
          payload: { text: "Selah" },
          draw: { align: "center" },
        },
      ],
      { props: { renderers: { quote: { component: Quote } } } },
    );
    await service.init();
    await nextTick();
    const quote = wrapper.get("blockquote");
    expect(quote.text()).toBe("Selah");
    expect(quote.attributes("data-align")).toBe("center");
  });

  it("lets a renderer take the place of one of the package's", async () => {
    const { wrapper, service } = mountBlocks(
      [{ id: "a", type: "article", payload: { text: "One" } }],
      { props: { renderers: { prose: { component: Quote } } } },
    );
    await service.init();
    await nextTick();
    expect(wrapper.find(".f-block-prose").exists()).toBe(false);
    expect(wrapper.find("blockquote").exists()).toBe(true);
  });

  it("pt.renderer hands a renderer props over what was fetched", async () => {
    const { wrapper, service } = mountBlocks(
      [{ id: "q", type: "quote", payload: { text: "Selah" } }],
      {
        props: {
          renderers: { quote: { component: Quote } },
          pt: { renderer: () => ({ cite: "!" }), block: () => ({ id: "x" }) },
        },
      },
    );
    await service.init();
    await nextTick();
    expect(wrapper.get("blockquote").text()).toBe("Selah!");
    expect(wrapper.get(".f-blocks-block").attributes("id")).toBe("x");
  });

  it("the block slot replaces what a row holds", async () => {
    const { wrapper, service } = mountBlocks(undefined, {
      slots: {
        block: `<template #block="{ block }"><u>{{ block.type }}:{{ block.drawn }}</u></template>`,
      },
    });
    await service.init();
    await nextTick();
    expect(wrapper.findAll("u").map((u) => u.text())).toEqual([
      "welcome:true",
      "article:true",
      "sermons:true",
    ]);
    expect(wrapper.find(".f-block").exists()).toBe(false);
  });

  it("blockPrepend and blockAppend stand around a row's block", async () => {
    const { wrapper, service } = mountBlocks(
      [{ id: "a", type: "article", payload: { text: "One" } }],
      {
        slots: {
          blockPrepend: `<template #blockPrepend="{ block }"><i>{{ block.type }}</i></template>`,
          blockAppend: `<template #blockAppend="{ block }"><b>{{ block.status }}</b></template>`,
        },
      },
    );
    await service.init();
    await nextTick();
    const row = wrapper.get(".f-blocks-block");
    expect(
      Array.from(row.element.children).map((child) => child.tagName),
    ).toEqual(["I", "SECTION", "B"]);
    expect(row.get("b").text()).toBe("ready");
  });

  it("shows the empty slot with no block", () => {
    const { wrapper } = mountBlocks([], { slots: { empty: `<i>None</i>` } });
    expect(wrapper.get("i").text()).toBe("None");
  });

  it("follows the list as it is edited", async () => {
    const { wrapper, service } = mountBlocks();
    await service.init();
    service.move("recent", 0);
    service.remove("body");
    await nextTick();
    expect(
      wrapper
        .findAll(".f-blocks-block")
        .map((row) => row.attributes("data-block")),
    ).toEqual(["recent", "hero"]);
  });

  it("relays the service's events as emits", async () => {
    const { wrapper, service } = mountBlocks();
    await service.init();
    service.remove("body");
    expect(wrapper.emitted("fetched")).toHaveLength(3);
    expect(wrapper.emitted("initialized")).toHaveLength(1);
    expect(wrapper.emitted("removed")?.[0]?.[0]).toMatchObject({
      id: "test-blocks",
      index: 1,
    });
  });

  it("exposes the context", async () => {
    const { wrapper, service } = mountBlocks();
    const { ctx } = wrapper.vm as unknown as {
      ctx: { id: string; blocks: { id: string }; items: unknown[] };
    };
    expect(ctx.id).toBe("blocks");
    expect(ctx.blocks.id).toBe(service.id);
    expect(ctx.items).toHaveLength(3);
  });
});

describe("blocks context", () => {
  /** Blocks over a service that reads a context the test moves. */
  const mountRead = async () => {
    const context = reactive<Partial<Context>>({ params: { id: "ada" } });
    const state = reactive(
      createBlocksState([
        { id: "who", type: "profile", payload: {} },
        { id: "recent", type: "sermons", payload: { limit: 2 } },
      ]),
    ) as State;
    const service = new BlocksService("test-blocks", {}, state, {
      adapters,
      context: () => context,
    });
    const wrapper = mount(Blocks, { props: { service } });
    await service.init();
    await nextTick();
    return { wrapper, service, context };
  };

  it("fetches a block again as what its adapter reads of the context changes", async () => {
    const { wrapper, context } = await mountRead();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile ada");
    context.params = { id: "grace" };
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').text()).toBe("Profile grace");
    // The block that reads nothing of it is left as it was fetched.
    expect(sermons).toHaveBeenCalledOnce();
  });

  it("marks a block the context has not what its adapter reads", async () => {
    const { wrapper, context } = await mountRead();
    context.params = {};
    await flushPromises();
    expect(wrapper.get('[data-block="who"]').attributes("data-status")).toBe(
      "failed",
    );
    expect(wrapper.get('[data-block="recent"]').attributes("data-status")).toBe(
      "ready",
    );
  });
});

describe("blocks watch", () => {
  it("fetches a watched block again as a ref in its payload changes", async () => {
    const text = ref("One");
    const { wrapper, service } = mountBlocks([
      {
        id: "a",
        type: "article",
        // A ref the app holds: the reactive container reads through it.
        payload: { text } as unknown as { text: string },
        settings: { watch: true },
      },
    ]);
    await service.init();
    await nextTick();
    expect(wrapper.get(".f-block-prose p").text()).toBe("One");
    text.value = "Two";
    await flushPromises();
    expect(wrapper.get(".f-block-prose p").text()).toBe("Two");
  });

  it("leaves a block that is not watched as it was fetched", async () => {
    const text = ref("One");
    const { wrapper, service } = mountBlocks([
      {
        id: "a",
        type: "article",
        payload: { text } as unknown as { text: string },
      },
    ]);
    await service.init();
    text.value = "Two";
    await flushPromises();
    expect(wrapper.get(".f-block-prose p").text()).toBe("One");
  });

  it("fetches once for a change the service was told of", async () => {
    const { service } = mountBlocks([
      {
        id: "recent",
        type: "sermons",
        payload: { limit: 2 },
        settings: { watch: true },
      },
    ]);
    await service.init();
    sermons.mockClear();
    service.update("recent", { payload: { limit: 5 } });
    await flushPromises();
    expect(sermons).toHaveBeenCalledTimes(1);
    expect(sermons).toHaveBeenCalledWith(5);
  });

  it("fetches a watched block as it joins the list", async () => {
    const { wrapper, service } = mountBlocks([]);
    service.load([
      {
        id: "a",
        type: "article",
        payload: { text: "New" },
        settings: { watch: true },
      },
    ]);
    await flushPromises();
    expect(wrapper.get(".f-block-prose p").text()).toBe("New");
  });
});
