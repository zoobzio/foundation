import type { BlockCardsProps } from "../../src/types/components/block-cards";

import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, markRaw } from "vue";
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import BlockCards from "../../src/components/block-cards.vue";
import { tree } from "#test/data/blocks";
import { RouterLink } from "#test/mount/link";

const props: BlockCardsProps = {
  heading: "Recent sermons",
  items: [
    {
      key: "faith",
      media: { src: "/faith.jpg", alt: "A pulpit" },
      eyebrow: "Oct 4",
      title: "Faith & Works",
      subtitle: "Pastor Name",
      body: "James 2.",
      footer: "42 min",
      link: { to: "/sermons/faith" },
    },
    { title: "Plain" },
  ],
  action: { label: "All sermons", to: "/sermons" },
};

enableAutoUnmount(afterEach);

/** A popover with what it holds drawn in place. */
const Inline = markRaw(
  defineComponent({
    props: { open: Boolean },
    emits: ["update:open"],
    setup:
      (given, { slots, emit }) =>
      () =>
        h("div", { "data-popover": "" }, [
          h("div", { onClick: () => emit("update:open", !given.open) }, [
            slots.trigger?.(),
          ]),
          given.open ? slots.content?.() : null,
        ]),
  }),
);

/** Writes a plain text in its element, and leaves the element. */
const writeLine = async (
  line: { element: Element; trigger: (event: string) => Promise<void> },
  text: string,
) => {
  line.element.textContent = text;
  await line.trigger("blur");
};

/** The cards as a builder draws them, attached, so the editor has focus. */
const mountEditing = (over: Partial<BlockCardsProps> = {}) =>
  mount(BlockCards, {
    props: {
      ...props,
      editing: true,
      pt: { mediaPopover: () => ({ as: Inline }) },
      ...over,
    },
    attachTo: document.body,
  });

describe("block cards", () => {
  it("draws each region of a card that has it", () => {
    const wrapper = mount(BlockCards, { props });
    expect(wrapper.get("h2").text()).toBe("Recent sermons");
    const [full, plain] = wrapper.findAll(".f-block-card");
    expect(full?.attributes("data-key")).toBe("faith");
    expect(full?.get("img").attributes("alt")).toBe("A pulpit");
    expect(full?.get(".f-block-card-eyebrow").text()).toBe("Oct 4");
    expect(full?.get("h3 a").attributes("href")).toBe("/sermons/faith");
    expect(full?.get(".f-block-card-subtitle").text()).toBe("Pastor Name");
    expect(full?.get("p.f-block-card-body").text()).toBe("James 2.");
    expect(full?.get(".f-block-card-footer").text()).toBe("42 min");

    expect(plain?.attributes("data-key")).toBe("1");
    expect(plain?.get("h3").text()).toBe("Plain");
    expect(plain?.find("a").exists()).toBe(false);
    expect(plain?.findAll("img, p")).toHaveLength(0);
  });

  it("draws a body that is a tree as rich text", () => {
    const wrapper = mount(BlockCards, {
      props: { items: [{ title: "Rich", body: tree }] },
    });
    expect(wrapper.get("div.f-block-card-body p").text()).toBe(
      "Grace and peace.",
    );
  });

  it("draws neither heading nor action without one", () => {
    const wrapper = mount(BlockCards, {
      props: { items: [{ title: "Only" }] },
    });
    expect(wrapper.find("h2").exists()).toBe(false);
    expect(wrapper.find(".f-block-cards-action").exists()).toBe(false);
  });

  it("carries the draw, over the defaults", () => {
    const wrapper = mount(BlockCards, {
      props: { ...props, draw: { columns: "3" } },
    });
    expect(wrapper.attributes("data-columns")).toBe("3");
    expect(wrapper.attributes("data-media")).toBe("top");
  });

  it("draws the action as an anchor, inert while disabled", () => {
    const wrapper = mount(BlockCards, { props });
    const action = wrapper.get(".f-block-cards-action");
    expect(action.text()).toBe("All sermons");
    expect(action.attributes("href")).toBe("/sermons");
    const off = mount(BlockCards, {
      props: { ...props, action: { ...props.action!, disabled: true } },
    });
    expect(off.get(".f-block-cards-action").attributes("href")).toBeUndefined();
  });

  it("pt.link swaps a title's anchor for a component", () => {
    const wrapper = mount(BlockCards, {
      props: {
        ...props,
        pt: {
          link: () => ({ as: RouterLink }),
          card: (item) => ({ id: `card-${item.key}` }),
        },
      },
    });
    expect(wrapper.get("h3 a[data-router]").attributes("href")).toBe(
      "/sermons/faith",
    );
    expect(wrapper.find("#card-faith").exists()).toBe(true);
  });

  it("a region's slot replaces it, and the card slot the card", () => {
    const regions = mount(BlockCards, {
      props,
      slots: {
        title: `<template #title="{ item }"><b>{{ item.title }}!</b></template>`,
      },
    });
    expect(regions.findAll("b").map((b) => b.text())).toEqual([
      "Faith & Works!",
      "Plain!",
    ]);
    expect(regions.find("h3").exists()).toBe(false);

    const whole = mount(BlockCards, {
      props,
      slots: {
        card: `<template #card="{ item }"><u>{{ item.key }}</u></template>`,
      },
    });
    expect(whole.findAll("u").map((u) => u.text())).toEqual(["faith", "1"]);
    expect(whole.find(".f-block-card").exists()).toBe(false);
  });

  it("is edited nowhere unless it is being edited", () => {
    const wrapper = mount(BlockCards, { props });
    expect(wrapper.attributes("data-editing")).toBeUndefined();
    expect(wrapper.find("[contenteditable]").exists()).toBe(false);
    expect(wrapper.find("[data-editable]").exists()).toBe(false);
    expect(wrapper.find(".f-block-card-media-edit").exists()).toBe(false);
  });

  it("writes its heading in place, and takes away one that was emptied", async () => {
    const wrapper = mountEditing();
    expect(wrapper.attributes("data-editing")).toBe("true");
    const heading = wrapper.get("h2");
    expect(heading.attributes("contenteditable")).toBe("plaintext-only");
    await writeLine(heading, "  Latest sermons ");
    // The element is as it was drawn until the block is handed the edit.
    expect(heading.text()).toBe("Recent sermons");
    await writeLine(heading, "Recent sermons");
    await writeLine(heading, "");
    expect(wrapper.emitted("edit")).toEqual([
      [{ heading: "Latest sermons" }],
      [{ heading: undefined }],
    ]);
  });

  it("writes each plain text of a card in place, among the other cards", async () => {
    const wrapper = mountEditing();
    const [first, second] = props.items;
    const card = wrapper.get(".f-block-card");
    await writeLine(card.get(".f-block-card-eyebrow"), "Oct 5");
    await writeLine(card.get("p.f-block-card-body"), "James 2:14.");
    await writeLine(card.get(".f-block-card-footer"), "");
    expect(wrapper.emitted("edit")).toEqual([
      [{ items: [{ ...first, eyebrow: "Oct 5" }, second] }],
      [{ items: [{ ...first, body: "James 2:14." }, second] }],
      [{ items: [{ ...first, footer: undefined }, second] }],
    ]);
  });

  it("writes a title as text, not as its link, and keeps one that was emptied", async () => {
    const wrapper = mountEditing();
    const [first, second] = props.items;
    const title = wrapper.get(".f-block-card h3");
    expect(title.find("a").exists()).toBe(false);
    expect(title.attributes("data-linked")).toBe("");
    expect(title.text()).toBe("Faith & Works");
    await writeLine(title, "");
    expect(wrapper.emitted("edit")).toBeUndefined();
    await writeLine(title, "Faith and Works");
    expect(wrapper.emitted("edit")).toEqual([
      [{ items: [{ ...first, title: "Faith and Works" }, second] }],
    ]);
  });

  it("Escape leaves a text as it was", async () => {
    const wrapper = mountEditing();
    const eyebrow = wrapper.get(".f-block-card-eyebrow");
    eyebrow.element.textContent = "Oct 5";
    await eyebrow.trigger("keydown", { key: "Escape" });
    expect(eyebrow.text()).toBe("Oct 4");
    await eyebrow.trigger("blur");
    expect(wrapper.emitted("edit")).toBeUndefined();
  });

  it("opens the editor over the body that was pressed, and emits it as it is written", async () => {
    const items = [
      { title: "One", body: tree },
      { title: "Two", body: tree },
    ];
    const wrapper = mountEditing({ items });
    const [one, two] = wrapper.findAll("div.f-block-card-body");
    expect(one?.attributes("data-editable")).toBe("true");
    await two?.trigger("click");
    await flushPromises();
    expect(wrapper.findAll(".f-data-editor")).toHaveLength(1);
    expect(two?.attributes("data-writing")).toBe("");
    expect(one?.attributes("data-writing")).toBeUndefined();
    expect(two?.get(".f-data-editor").attributes("data-mounted")).toBe("true");
    expect(wrapper.vm.ctx.writing).toBe("1");

    wrapper.vm.ctx.editor?.run((chain) =>
      chain.focus("end").insertContent(" Amen."),
    );
    const edits = wrapper.emitted<[{ items: typeof items }]>("edit");
    expect(edits).toHaveLength(1);
    const written = edits?.[0]?.[0].items;
    expect(written?.[0]).toEqual(items[0]);
    expect(JSON.stringify(written?.[1]?.body)).toContain(
      "Grace and peace. Amen.",
    );

    // The editor stays as the block is handed the edit back.
    const editor = wrapper.get(".f-data-editor").element;
    await wrapper.setProps({ items: written });
    expect(wrapper.get(".f-data-editor").element).toBe(editor);

    // A press in another body closes it, and opens that one.
    one?.element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    await one?.trigger("click");
    await flushPromises();
    expect(one?.find(".f-data-editor").exists()).toBe(true);
    await wrapper.setProps({ editing: false });
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
  });

  it("names a card's picture through the popover it opens, and offers one to a card with none", async () => {
    const wrapper = mountEditing();
    const [first, second] = props.items;
    const [held, bare] = wrapper.findAll(".f-block-card-media-edit");
    expect(held?.attributes("aria-label")).toBe("Change image");
    expect(held?.get("img").attributes("src")).toBe("/faith.jpg");
    expect(bare?.attributes("data-empty")).toBe("");
    expect(bare?.attributes("aria-label")).toBe("Add image");
    expect(bare?.text()).toBe("Add image");

    await bare?.trigger("click");
    expect(wrapper.vm.ctx.picking).toBe("1");
    const form = wrapper.get(".f-block-media-input");
    await form.get(".f-block-media-input-src").setValue("/plain.jpg");
    await form.trigger("submit");
    expect(wrapper.vm.ctx.picking).toBeNull();

    await held?.trigger("click");
    await wrapper.get(".f-block-media-input-remove").trigger("click");
    expect(wrapper.emitted("edit")).toEqual([
      [
        {
          items: [first, { ...second, media: { src: "/plain.jpg", alt: "" } }],
        },
      ],
      [{ items: [{ ...first, media: undefined }, second] }],
    ]);
  });
});
