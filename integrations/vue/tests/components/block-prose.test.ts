import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { defineComponent, h, markRaw } from "vue";
import BlockProse from "../../src/components/block-prose.vue";
import { headed, tree } from "#test/data/blocks";

const Loud = markRaw(
  defineComponent({
    name: "Loud",
    setup(_, { slots }) {
      return () => h("strong", slots.default?.());
    },
  }),
);

describe("block prose", () => {
  it("draws the tree as its elements, at the normal width", () => {
    const wrapper = mount(BlockProse, { props: { tree } });
    expect(wrapper.classes()).toContain("f-block-prose");
    expect(wrapper.attributes("data-width")).toBe("normal");
    expect(wrapper.get("p").text()).toBe("Grace and peace.");
  });

  it("carries the draw's width", () => {
    const wrapper = mount(BlockProse, {
      props: { tree, draw: { width: "wide" } },
    });
    expect(wrapper.attributes("data-width")).toBe("wide");
  });

  it("pt.document names the components that stand in for elements", () => {
    const wrapper = mount(BlockProse, {
      props: { tree, pt: { document: { components: { p: Loud } } } },
    });
    expect(wrapper.find("p").exists()).toBe(false);
    expect(wrapper.get("strong").text()).toBe("Grace and peace.");
  });

  it("pt.document swaps what renders the tree, which keeps the tree", () => {
    const Other = markRaw(
      defineComponent({
        name: "Other",
        props: { tree: Object },
        setup(props) {
          return () => h("pre", props.tree?.type);
        },
      }),
    );
    const wrapper = mount(BlockProse, {
      props: { tree, pt: { document: { as: Other }, root: { id: "x" } } },
    });
    expect(wrapper.get("pre").text()).toBe("root");
    expect(wrapper.attributes("id")).toBe("x");
  });

  it("the document slot replaces what renders the tree", () => {
    const wrapper = mount(BlockProse, {
      props: { tree },
      slots: {
        document: `<template #document="{ draw }"><i>{{ draw.width }}</i></template>`,
      },
    });
    expect(wrapper.get("i").text()).toBe("normal");
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("draws no table of contents unless the draw asks for one", () => {
    const wrapper = mount(BlockProse, { props: { tree: headed } });
    expect(wrapper.attributes("data-toc")).toBeUndefined();
    expect(wrapper.find(".f-toc").exists()).toBe(false);
    expect(wrapper.find(".f-block-prose-body").exists()).toBe(false);
    expect(wrapper.element.firstElementChild?.tagName).toBe("H1");
  });

  it("draw.toc lists the tree's headings before the text", () => {
    const wrapper = mount(BlockProse, {
      props: { tree: headed, draw: { toc: true } },
    });
    expect(wrapper.attributes("data-toc")).toBe("");
    expect(
      wrapper.findAll(".f-block-prose > *").map((part) => part.classes()),
    ).toEqual([
      ["f-aside", "f-block-prose-toc"],
      ["f-group", "f-block-prose-body"],
    ]);
    expect(
      wrapper.findAll(".f-toc-link").map((link) => link.attributes("href")),
    ).toEqual(["#who-we-are", "#our-story", "#the-early-years"]);
    expect(wrapper.get(".f-block-prose-body h1").attributes("id")).toBe(
      "who-we-are",
    );
    expect(wrapper.vm.ctx.entries).toHaveLength(3);
  });

  it("draws none for a text with no heading to list", () => {
    const wrapper = mount(BlockProse, {
      props: { tree, draw: { toc: true } },
    });
    expect(wrapper.attributes("data-toc")).toBeUndefined();
    expect(wrapper.find(".f-block-prose-toc").exists()).toBe(false);
    expect(wrapper.element.firstElementChild?.tagName).toBe("P");
  });

  it("pt.toc reaches the table of contents, and swaps it", () => {
    const named = mount(BlockProse, {
      props: {
        tree: headed,
        draw: { toc: true },
        pt: { toc: { label: "On this page" } },
      },
    });
    expect(named.get(".f-toc-title").text()).toBe("On this page");
    const Other = markRaw(
      defineComponent({
        name: "Other",
        props: { entries: Array },
        setup(props) {
          return () => h("pre", props.entries?.length);
        },
      }),
    );
    const swapped = mount(BlockProse, {
      props: {
        tree: headed,
        draw: { toc: true },
        pt: { toc: { as: Other } },
      },
    });
    expect(swapped.get(".f-block-prose-toc pre").text()).toBe("3");
  });

  it("the toc slot replaces what renders the table of contents", () => {
    const wrapper = mount(BlockProse, {
      props: { tree: headed, draw: { toc: true } },
      slots: {
        toc: `<template #toc="{ entries }"><i>{{ entries.length }}</i></template>`,
      },
    });
    expect(wrapper.get(".f-block-prose-toc i").text()).toBe("3");
    expect(wrapper.find(".f-toc").exists()).toBe(false);
  });
});
