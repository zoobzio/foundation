import type { Root } from "hast";

import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, markRaw, nextTick } from "vue";
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import BlockHero from "../../src/components/block-hero.vue";
import { RouterLink } from "#test/mount/link";

/** A heading with a word set apart, over a line: the text's own to say. */
const body: Root = {
  type: "root",
  children: [
    {
      type: "element",
      tagName: "h1",
      properties: {},
      children: [
        { type: "text", value: "Welcome " },
        {
          type: "element",
          tagName: "em",
          properties: {},
          children: [{ type: "text", value: "home" }],
        },
      ],
    },
    {
      type: "element",
      tagName: "p",
      properties: {},
      children: [{ type: "text", value: "Sundays at ten." }],
    },
  ],
};

const props = {
  body,
  actions: [
    { label: "Visit", to: "/visit" },
    { label: "Watch", to: "/watch", target: "_blank" as const },
  ],
  media: { src: "/hero.jpg", alt: "The church" },
};

enableAutoUnmount(afterEach);

/**
 * A popover with what it holds drawn in place, and a picker of an app's
 * own, which answers with where a file it took was stored: what a layer
 * or an app puts behind the picture through `as`.
 */
const Inline = markRaw(
  defineComponent({
    props: { open: Boolean },
    emits: ["update:open"],
    setup:
      (given, { slots, emit }) =>
      () =>
        h("div", { "data-popover": "", "data-open": given.open || undefined }, [
          h("div", { onClick: () => emit("update:open", !given.open) }, [
            slots.trigger?.(),
          ]),
          given.open ? slots.content?.() : null,
        ]),
  }),
);

const Upload = markRaw(
  defineComponent({
    props: { modelValue: Object },
    emits: ["update:modelValue"],
    setup:
      (given, { emit }) =>
      () =>
        h(
          "button",
          {
            "data-upload": given.modelValue?.src ?? "",
            onClick: () =>
              emit("update:modelValue", { src: "/uploads/nave.jpg", alt: "" }),
          },
          "Upload",
        ),
  }),
);

/** The hero as a builder draws it, attached, so the editor has focus. */
const mountEditing = (over: object = {}, pt: object = {}) =>
  mount(BlockHero, {
    props: {
      ...props,
      editing: true,
      pt: { mediaPopover: { as: Inline }, ...pt },
      ...over,
    },
    attachTo: document.body,
  });

describe("block hero", () => {
  it("draws its three sections: the body, the actions, and the picture", () => {
    const wrapper = mount(BlockHero, { props });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["f-section", "f-block", "f-block-hero"]),
    );
    const text = wrapper.get(".f-block-hero-content > .f-block-hero-body");
    expect(text.get("h1").text()).toBe("Welcome home");
    expect(text.get("h1 em").text()).toBe("home");
    expect(text.get("p").text()).toBe("Sundays at ten.");
    const actions = wrapper.findAll(
      ".f-block-hero-content > .f-block-hero-actions > a.f-block-hero-action",
    );
    expect(actions.map((action) => action.text())).toEqual(["Visit", "Watch"]);
    expect(actions.map((action) => action.attributes("href"))).toEqual([
      "/visit",
      "/watch",
    ]);
    expect(actions[1]?.attributes("target")).toBe("_blank");
    const image = wrapper.get(
      ".f-block-hero-showcase > img.f-block-hero-media",
    );
    expect(image.attributes("src")).toBe("/hero.jpg");
    expect(image.attributes("alt")).toBe("The church");
  });

  it("carries the draw, over the defaults", () => {
    const plain = mount(BlockHero, { props });
    expect(plain.attributes("data-align")).toBe("start");
    expect(plain.attributes("data-media")).toBe("end");
    const drawn = mount(BlockHero, {
      props: { ...props, draw: { align: "center" } },
    });
    expect(drawn.attributes("data-align")).toBe("center");
    expect(drawn.attributes("data-media")).toBe("end");
  });

  it("draws the body alone where that is all it holds", () => {
    const wrapper = mount(BlockHero, { props: { body } });
    expect(wrapper.get("h1").text()).toBe("Welcome home");
    expect(wrapper.find(".f-block-hero-actions").exists()).toBe(false);
    expect(wrapper.find(".f-block-hero-showcase").exists()).toBe(false);
    expect(wrapper.find("img").exists()).toBe(false);
    expect(
      mount(BlockHero, { props: { body, actions: [] } })
        .find(".f-block-hero-actions")
        .exists(),
    ).toBe(false);
  });

  it("drops the href of a disabled action", () => {
    const wrapper = mount(BlockHero, {
      props: {
        body,
        actions: [{ label: "Soon", to: "/soon", disabled: true }],
      },
    });
    expect(wrapper.get("a").attributes("href")).toBeUndefined();
  });

  it("pt reaches the root, the body, the actions, and the picture", () => {
    const Plain = markRaw(
      defineComponent({
        props: { tree: Object },
        setup: (given) => () =>
          h("b", { "data-plain": "" }, String(given.tree?.children.length)),
      }),
    );
    const wrapper = mount(BlockHero, {
      props: {
        ...props,
        pt: {
          root: { id: "top" },
          body: { as: Plain },
          actions: { "aria-label": "Next" },
          link: (action: { to: string }) => ({
            as: RouterLink,
            title: action.to,
          }),
          media: { loading: "lazy" },
        },
      },
    });
    expect(wrapper.attributes("id")).toBe("top");
    expect(wrapper.get("[data-plain]").text()).toBe("2");
    expect(wrapper.find("h1").exists()).toBe(false);
    expect(wrapper.get(".f-block-hero-actions").attributes("aria-label")).toBe(
      "Next",
    );
    const [first] = wrapper.findAll("a[data-router]");
    expect(first?.attributes("href")).toBe("/visit");
    expect(first?.attributes("title")).toBe("/visit");
    expect(wrapper.get("img").attributes("loading")).toBe("lazy");
  });

  it("a slot replaces each section", () => {
    const wrapper = mount(BlockHero, {
      props,
      slots: {
        body: `<template #body="{ body }"><i class="b">{{ body.children.length }}</i></template>`,
        actions: `<template #actions="{ actions }"><i class="a">{{ actions.length }}</i></template>`,
        media: `<template #media="{ media }"><i class="m">{{ media.alt }}</i></template>`,
      },
    });
    expect(wrapper.get(".f-block-hero-body .b").text()).toBe("2");
    expect(wrapper.get(".f-block-hero-actions .a").text()).toBe("2");
    expect(wrapper.get(".f-block-hero-showcase .m").text()).toBe("The church");
    expect(wrapper.find("h1").exists()).toBe(false);
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.find("img").exists()).toBe(false);
  });

  it("actionLabel replaces the text of an action, keeping its link", () => {
    const wrapper = mount(BlockHero, {
      props,
      slots: {
        actionLabel: `<template #actionLabel="{ action }"><i>{{ action.label }}!</i></template>`,
      },
    });
    const [first] = wrapper.findAll("a");
    expect(first?.attributes("href")).toBe("/visit");
    expect(first?.get("i").text()).toBe("Visit!");
  });

  it("is edited nowhere unless it is being edited", async () => {
    const wrapper = mount(BlockHero, { props });
    expect(wrapper.attributes("data-editing")).toBeUndefined();
    const text = wrapper.get(".f-block-hero-body");
    expect(text.attributes("tabindex")).toBeUndefined();
    await text.trigger("click");
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.find(".f-block-hero-media-edit").exists()).toBe(false);
    expect(wrapper.emitted("edit")).toBeUndefined();
  });

  it("opens the editor over the text when the text is pressed", async () => {
    const wrapper = mountEditing();
    expect(wrapper.attributes("data-editing")).toBe("true");
    const text = wrapper.get(".f-block-hero-body");
    expect(text.attributes("data-editable")).toBe("true");
    expect(text.attributes("tabindex")).toBe("0");
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);

    await text.trigger("click");
    await flushPromises();
    expect(text.attributes("data-writing")).toBe("");
    expect(text.attributes("tabindex")).toBeUndefined();
    const editor = wrapper.get(".f-data-editor");
    // The editor is on, over the text as it was drawn.
    expect(editor.attributes("data-mounted")).toBe("true");
    expect(editor.get("h1").text()).toBe("Welcome home");
    expect(wrapper.emitted("edit")).toBeUndefined();
  });

  it("emits the body as it is written, as the tree it draws", async () => {
    const wrapper = mountEditing();
    await wrapper.get(".f-block-hero-body").trigger("click");
    await flushPromises();
    const { editor } = wrapper.vm.ctx;
    editor?.run((chain) => chain.focus("end").insertContent(" See you there."));
    const edits = wrapper.emitted<[{ body: Root }]>("edit");
    expect(edits).toHaveLength(1);
    const written = edits?.[0]?.[0].body;
    expect(written?.type).toBe("root");
    expect(JSON.stringify(written)).toContain("Sundays at ten. See you there.");
    expect(JSON.stringify(written)).toContain("Welcome ");
    // The text is the editor's own while it is written: the body handed
    // back for the change does not take it over.
    await wrapper.setProps({ body: written });
    expect(wrapper.get(".f-data-editor p").text()).toBe(
      "Sundays at ten. See you there.",
    );
  });

  it("closes the editor on Escape, and on a press outside the text", async () => {
    const wrapper = mountEditing();
    const text = wrapper.get(".f-block-hero-body");
    await text.trigger("click");
    await flushPromises();
    await wrapper.get(".f-data-editor-content").trigger("keydown", {
      key: "Escape",
    });
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(text.get("h1").text()).toBe("Welcome home");

    await text.trigger("click");
    await flushPromises();
    // A press in the text leaves it open.
    await wrapper.get(".f-data-editor-toolbar").trigger("pointerdown");
    expect(wrapper.find(".f-data-editor").exists()).toBe(true);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
  });

  it("closes the editor when the block is no longer edited", async () => {
    const wrapper = mountEditing();
    await wrapper.get(".f-block-hero-body").trigger("click");
    await flushPromises();
    await wrapper.setProps({ editing: false });
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.vm.ctx.editor).toBeNull();
  });

  it("opens with the keyboard, and follows no link of the text", async () => {
    const linked: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [
            {
              type: "element",
              tagName: "a",
              properties: { href: "/visit" },
              children: [{ type: "text", value: "Visit" }],
            },
          ],
        },
      ],
    };
    const wrapper = mountEditing({ body: linked });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    wrapper.get(".f-block-hero-body a").element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    await flushPromises();
    expect(wrapper.find(".f-data-editor").exists()).toBe(true);

    const keyed = mountEditing();
    await keyed.get(".f-block-hero-body").trigger("keydown", { key: "Enter" });
    await flushPromises();
    expect(keyed.find(".f-data-editor").exists()).toBe(true);
  });

  it("names another picture through the popover its picture opens", async () => {
    const wrapper = mountEditing();
    const trigger = wrapper.get(
      ".f-block-hero-showcase button.f-block-hero-media-edit",
    );
    expect(trigger.attributes("aria-label")).toBe("Change image");
    expect(trigger.get("img").attributes("src")).toBe("/hero.jpg");
    expect(wrapper.find(".f-block-media-input").exists()).toBe(false);

    await trigger.trigger("click");
    expect(wrapper.vm.ctx.picking).toBe(true);
    const form = wrapper.get(".f-block-media-input");
    expect(
      form.get<HTMLInputElement>(".f-block-media-input-src").element.value,
    ).toBe("/hero.jpg");
    await form.get(".f-block-media-input-src").setValue("/nave.jpg");
    await form.get(".f-block-media-input-alt").setValue("The nave");
    await form.trigger("submit");
    expect(wrapper.emitted("edit")).toEqual([
      [{ media: { src: "/nave.jpg", alt: "The nave" } }],
    ]);
    // Applied, so the popover is closed.
    expect(wrapper.find(".f-block-media-input").exists()).toBe(false);
  });

  it("opens the package's popover, over the page", async () => {
    const wrapper = mount(BlockHero, {
      props: { ...props, editing: true },
      attachTo: document.body,
    });
    await wrapper.get(".f-block-hero-media-edit").trigger("click");
    await flushPromises();
    expect(
      document.body.querySelector(".f-popover-content .f-block-media-input"),
    ).not.toBeNull();
  });

  it("offers a picture to a block with none, and takes one away", async () => {
    const bare = mountEditing({ media: undefined });
    const trigger = bare.get(".f-block-hero-media-edit");
    expect(trigger.attributes("data-empty")).toBe("");
    expect(trigger.attributes("aria-label")).toBe("Add image");
    expect(trigger.text()).toBe("Add image");
    expect(bare.find("img").exists()).toBe(false);

    const wrapper = mountEditing();
    await wrapper.get(".f-block-hero-media-edit").trigger("click");
    await wrapper.get(".f-block-media-input-remove").trigger("click");
    expect(wrapper.emitted("edit")).toEqual([[{ media: undefined }]]);
  });

  it("pt.mediaInput puts an app's own picker behind the picture", async () => {
    const wrapper = mountEditing({}, { mediaInput: { as: Upload } });
    await wrapper.get(".f-block-hero-media-edit").trigger("click");
    expect(wrapper.find(".f-block-media-input").exists()).toBe(false);
    const upload = wrapper.get("[data-upload]");
    expect(upload.attributes("data-upload")).toBe("/hero.jpg");
    await upload.trigger("click");
    expect(wrapper.emitted("edit")).toEqual([
      [{ media: { src: "/uploads/nave.jpg", alt: "" } }],
    ]);
    expect(wrapper.find("[data-upload]").exists()).toBe(false);
  });
});
