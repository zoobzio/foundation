import type { Root } from "hast";

import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, markRaw, nextTick } from "vue";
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

enableAutoUnmount(afterEach);

/** The block as a builder draws it, attached, so the editor has focus. */
const mountEditing = (over: object = {}) =>
  mount(BlockProse, {
    props: { tree, editing: true, ...over },
    attachTo: document.body,
  });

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

  it("is edited nowhere unless it is being edited", async () => {
    const wrapper = mount(BlockProse, { props: { tree } });
    expect(wrapper.attributes("data-editing")).toBeUndefined();
    expect(wrapper.find(".f-block-prose-body").exists()).toBe(false);
    await wrapper.trigger("click");
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.emitted("edit")).toBeUndefined();
  });

  it("opens the editor over the text when the text is pressed", async () => {
    const wrapper = mountEditing();
    expect(wrapper.attributes("data-editing")).toBe("true");
    // The text stands in its own element while the block is edited.
    const text = wrapper.get(".f-block-prose > .f-block-prose-body");
    expect(text.attributes("data-editable")).toBe("true");
    expect(text.attributes("tabindex")).toBe("0");
    expect(text.get("p").text()).toBe("Grace and peace.");

    await text.trigger("click");
    await flushPromises();
    expect(text.attributes("data-writing")).toBe("");
    expect(text.attributes("tabindex")).toBeUndefined();
    const editor = wrapper.get(".f-data-editor");
    expect(editor.attributes("data-mounted")).toBe("true");
    expect(editor.get("p").text()).toBe("Grace and peace.");
    expect(wrapper.emitted("edit")).toBeUndefined();
  });

  it("emits the tree as it is written", async () => {
    const wrapper = mountEditing();
    await wrapper.get(".f-block-prose-body").trigger("click");
    await flushPromises();
    wrapper.vm.ctx.editor?.run((chain) =>
      chain.focus("end").insertContent(" Come in."),
    );
    const edits = wrapper.emitted<[{ tree: Root }]>("edit");
    expect(edits).toHaveLength(1);
    const written = edits?.[0]?.[0].tree;
    expect(written?.type).toBe("root");
    expect(JSON.stringify(written)).toContain("Grace and peace. Come in.");
    // The text is the editor's own while it is written: the tree handed
    // back for the change does not take it over.
    await wrapper.setProps({ tree: written });
    expect(wrapper.get(".f-data-editor p").text()).toBe(
      "Grace and peace. Come in.",
    );
  });

  it("keeps the editor as the text gains and loses its contents", async () => {
    const wrapper = mountEditing({ draw: { toc: true } });
    expect(wrapper.find(".f-block-prose-toc").exists()).toBe(false);
    await wrapper.get(".f-block-prose-body").trigger("click");
    await flushPromises();
    const editor = wrapper.get(".f-data-editor").element;
    const { editor: service } = wrapper.vm.ctx;

    // A heading was written, and the tree handed back lists it.
    await wrapper.setProps({ tree: headed });
    expect(wrapper.attributes("data-toc")).toBe("");
    expect(wrapper.findAll(".f-toc-link")).toHaveLength(3);
    expect(wrapper.get(".f-data-editor").element).toBe(editor);
    expect(wrapper.vm.ctx.editor).toBe(service);
    expect(wrapper.get(".f-data-editor").attributes("data-mounted")).toBe(
      "true",
    );

    await wrapper.setProps({ tree });
    expect(wrapper.find(".f-block-prose-toc").exists()).toBe(false);
    expect(wrapper.get(".f-data-editor").element).toBe(editor);
  });

  it("closes the editor on Escape, on a press outside, and when no longer edited", async () => {
    const wrapper = mountEditing();
    const text = wrapper.get(".f-block-prose-body");
    await text.trigger("click");
    await flushPromises();
    await wrapper.get(".f-data-editor-content").trigger("keydown", {
      key: "Escape",
    });
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(text.get("p").text()).toBe("Grace and peace.");

    await text.trigger("keydown", { key: "Enter" });
    await flushPromises();
    await wrapper.get(".f-data-editor-toolbar").trigger("pointerdown");
    expect(wrapper.find(".f-data-editor").exists()).toBe(true);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);

    await text.trigger("click");
    await flushPromises();
    await wrapper.setProps({ editing: false });
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.vm.ctx.editor).toBeNull();
    expect(wrapper.find(".f-block-prose-body").exists()).toBe(false);
  });

  it("pt.editor swaps what the text is written in, built for its service", async () => {
    const Other = markRaw(
      defineComponent({
        name: "Other",
        props: { service: Object },
        setup(props) {
          return () => h("pre", { "data-writer": "" }, props.service?.id);
        },
      }),
    );
    const wrapper = mountEditing({ pt: { editor: () => ({ as: Other }) } });
    await wrapper.get(".f-block-prose-body").trigger("click");
    await flushPromises();
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.get("[data-writer]").text()).toBe(wrapper.vm.ctx.editor?.id);
  });
});
