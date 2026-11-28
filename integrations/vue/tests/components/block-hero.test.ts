import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import BlockHero from "../../src/components/block-hero.vue";
import { RouterLink } from "#test/mount/link";

const props = {
  tagline: "Welcome",
  taglineHighlight: "home",
  description: "Sundays at ten.",
  action: { label: "Visit", to: "/visit" },
  media: { src: "/hero.jpg", alt: "The church" },
};

describe("block hero", () => {
  it("draws the hero with its picture beside it", () => {
    const wrapper = mount(BlockHero, { props });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["f-section", "f-block-hero"]),
    );
    expect(wrapper.get("h1").text()).toContain("Welcome");
    expect(wrapper.get("em").text()).toBe("home");
    expect(wrapper.get("p").text()).toBe("Sundays at ten.");
    expect(wrapper.get("a").attributes("href")).toBe("/visit");
    const image = wrapper.get("img.f-block-hero-media");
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

  it("draws no picture without one", () => {
    const wrapper = mount(BlockHero, { props: { tagline: "Welcome" } });
    expect(wrapper.find("img").exists()).toBe(false);
  });

  it("pt reaches the hero's own parts, and the picture", () => {
    const wrapper = mount(BlockHero, {
      props: {
        ...props,
        pt: {
          hero: { pt: { link: { as: RouterLink } } },
          media: { loading: "lazy" },
        },
      },
    });
    expect(wrapper.get("a[data-router]").attributes("href")).toBe("/visit");
    expect(wrapper.get("img").attributes("loading")).toBe("lazy");
  });

  it("the media slot replaces the picture", () => {
    const wrapper = mount(BlockHero, {
      props,
      slots: {
        media: `<template #media="{ media }"><i>{{ media.alt }}</i></template>`,
      },
    });
    expect(wrapper.get("i").text()).toBe("The church");
    expect(wrapper.find("img").exists()).toBe(false);
  });
});
