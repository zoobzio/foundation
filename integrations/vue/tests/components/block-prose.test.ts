import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { defineComponent, h, markRaw } from "vue";
import BlockProse from "../../src/components/block-prose.vue";
import { tree } from "#test/data/blocks";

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
});
