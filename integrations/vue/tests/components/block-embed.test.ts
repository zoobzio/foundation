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

  it("is edited nowhere unless it is being edited", () => {
    const wrapper = mount(BlockEmbed, { props });
    expect(wrapper.attributes("data-editing")).toBeUndefined();
    expect(wrapper.find(".f-block-embed-edit").exists()).toBe(false);
  });

  it("writes its title and its address in lines before the frame", async () => {
    const wrapper = mount(BlockEmbed, { props: { ...props, editing: true } });
    expect(wrapper.attributes("data-editing")).toBe("true");
    expect(
      wrapper.findAll(".f-block-embed > *").map((part) => part.classes()),
    ).toEqual([
      ["f-group", "f-block-embed-edit"],
      ["f-iframe", "f-block-embed-frame"],
    ]);
    const title = wrapper.get(".f-block-embed-title");
    const address = wrapper.get(".f-block-embed-address");
    expect(title.text()).toBe("Recording");
    expect(title.attributes("contenteditable")).toBe("plaintext-only");
    expect(title.attributes("role")).toBe("textbox");
    expect(title.attributes("aria-label")).toBe("Embed title");
    expect(address.text()).toBe(props.src);
    expect(address.attributes("aria-label")).toBe("Embed address");

    title.element.textContent = "Sunday's recording";
    await title.trigger("blur");
    address.element.textContent = " https://www.youtube.com/embed/xyz ";
    await address.trigger("blur");
    // A line that was emptied changes nothing.
    address.element.textContent = "";
    await address.trigger("blur");
    expect(address.text()).toBe(props.src);
    expect(wrapper.emitted("edit")).toEqual([
      [{ title: "Sunday's recording" }],
      [{ src: "https://www.youtube.com/embed/xyz" }],
    ]);
  });

  it("shows an address no frame loads, so it is written over", () => {
    const wrapper = mount(BlockEmbed, {
      props: { src: "javascript:alert(1)", title: "No", editing: true },
    });
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.get(".f-block-embed-address").text()).toBe(
      "javascript:alert(1)",
    );
  });

  it("pt names the lines for a screen reader", () => {
    const wrapper = mount(BlockEmbed, {
      props: {
        ...props,
        editing: true,
        pt: { title: { "aria-label": "Titre" } },
      },
    });
    expect(wrapper.get(".f-block-embed-title").attributes("aria-label")).toBe(
      "Titre",
    );
  });
});
