import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import BlockEmbed from "../../src/components/block-embed.vue";

const props = { src: "https://www.youtube.com/embed/abc", title: "Recording" };

describe("block embed", () => {
  it("draws a titled frame, as the defaults shape it", () => {
    const wrapper = mount(BlockEmbed, { props });
    const frame = wrapper.get("iframe.f-block-embed-frame");
    expect(frame.attributes("src")).toBe(props.src);
    expect(frame.attributes("title")).toBe("Recording");
    expect(frame.attributes("loading")).toBe("lazy");
    expect(frame.attributes("allowfullscreen")).toBeDefined();
    expect(frame.attributes("style")).toContain("aspect-ratio: 16 / 9");
  });

  it("carries the draw, over the defaults", () => {
    const wrapper = mount(BlockEmbed, {
      props: {
        ...props,
        draw: { ratio: "4 / 3", loading: "eager", fullscreen: false },
      },
    });
    const frame = wrapper.get("iframe");
    expect(frame.attributes("style")).toContain("aspect-ratio: 4 / 3");
    expect(frame.attributes("loading")).toBe("eager");
    expect(frame.attributes("allowfullscreen")).toBeUndefined();
  });

  it("draws no frame for an address that would run in the page", () => {
    const wrapper = mount(BlockEmbed, {
      props: { src: "javascript:alert(1)", title: "No" },
    });
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.classes()).toContain("f-block-embed");
  });

  it("pt reaches the frame and the root", () => {
    const wrapper = mount(BlockEmbed, {
      props: {
        ...props,
        pt: { frame: { referrerpolicy: "no-referrer" }, root: { id: "x" } },
      },
    });
    expect(wrapper.attributes("id")).toBe("x");
    expect(wrapper.get("iframe").attributes("referrerpolicy")).toBe(
      "no-referrer",
    );
  });

  it("the frame slot replaces the frame", () => {
    const wrapper = mount(BlockEmbed, {
      props,
      slots: {
        frame: `<template #frame="{ src }"><a :href="src">Watch</a></template>`,
      },
    });
    expect(wrapper.get("a").attributes("href")).toBe(props.src);
    expect(wrapper.find("iframe").exists()).toBe(false);
  });
});
