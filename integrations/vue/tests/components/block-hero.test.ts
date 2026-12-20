import type { Root } from "hast";

import { describe, expect, it } from "vitest";
import { defineComponent, h, markRaw } from "vue";
import { mount } from "@vue/test-utils";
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
});
