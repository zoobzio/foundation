import type { BlockCardsProps } from "../../src/types/components/block-cards";

import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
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
});
