import type { BlockListProps } from "../../src/types/components/block-list";

import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import BlockList from "../../src/components/block-list.vue";
import { tree } from "#test/data/blocks";

const props: BlockListProps = {
  heading: "This week",
  items: [
    {
      key: "prayer",
      time: "2026-10-04T18:00:00Z",
      eyebrow: "Sanctuary",
      title: "Prayer",
      subtitle: "All welcome",
      body: "An hour of prayer.",
      footer: "Weekly",
      link: { to: "/events/prayer" },
    },
    { title: "Potluck" },
  ],
  action: { label: "All events", to: "/events" },
};

describe("block list", () => {
  it("draws each region of an entry that has it", () => {
    const wrapper = mount(BlockList, { props });
    expect(wrapper.get("h2").text()).toBe("This week");
    expect(wrapper.find("ul.f-ul").exists()).toBe(true);
    const [full, plain] = wrapper.findAll(".f-block-list-item");
    const time = full?.get("time");
    expect(time?.attributes("datetime")).toBe("2026-10-04T18:00:00Z");
    expect(time?.text()).toBe("Oct 4, 2026");
    expect(full?.get(".f-block-list-eyebrow").text()).toBe("Sanctuary");
    expect(full?.get("h3 a").attributes("href")).toBe("/events/prayer");
    expect(full?.get(".f-block-list-subtitle").text()).toBe("All welcome");
    expect(full?.get("p.f-block-list-body").text()).toBe("An hour of prayer.");
    expect(full?.get(".f-block-list-footer").text()).toBe("Weekly");

    expect(plain?.attributes("data-key")).toBe("1");
    expect(plain?.get("h3").text()).toBe("Potluck");
    expect(plain?.findAll("time, a, p")).toHaveLength(0);
  });

  it("reads a time as the draw says, a level down over the defaults", () => {
    const wrapper = mount(BlockList, {
      props: {
        ...props,
        draw: { time: { zone: "America/Denver", date: "none", time: "short" } },
      },
    });
    expect(wrapper.get("time").text()).toMatch(/^12:00/);
  });

  it("is a numbered list where the draw orders it", () => {
    const wrapper = mount(BlockList, {
      props: { ...props, draw: { ordered: true } },
    });
    expect(wrapper.find("ol.f-ol").exists()).toBe(true);
    expect(wrapper.find("ul").exists()).toBe(false);
    expect(wrapper.attributes("data-ordered")).toBe("true");
  });

  it("draws a body that is a tree as rich text", () => {
    const wrapper = mount(BlockList, {
      props: { items: [{ title: "Rich", body: tree }] },
    });
    expect(wrapper.get("div.f-block-list-body p").text()).toBe(
      "Grace and peace.",
    );
    expect(wrapper.find("h2").exists()).toBe(false);
    expect(wrapper.find(".f-block-list-action").exists()).toBe(false);
  });

  it("draws the action as an anchor", () => {
    const wrapper = mount(BlockList, { props });
    expect(wrapper.get(".f-block-list-action").attributes("href")).toBe(
      "/events",
    );
  });

  it("a region's slot replaces it, and the item slot the entry", () => {
    const regions = mount(BlockList, {
      props,
      slots: {
        time: `<template #time="{ item }"><b>{{ item.datetime ?? "never" }}</b></template>`,
      },
    });
    expect(regions.findAll("b").map((b) => b.text())).toEqual([
      "2026-10-04T18:00:00Z",
      "never",
    ]);

    const whole = mount(BlockList, {
      props: { ...props, pt: { item: (item) => ({ id: `e-${item.key}` }) } },
      slots: {
        item: `<template #item="{ item }"><u>{{ item.title }}</u></template>`,
      },
    });
    expect(whole.findAll("u").map((u) => u.text())).toEqual([
      "Prayer",
      "Potluck",
    ]);
    expect(whole.find("#e-prayer").exists()).toBe(true);
    expect(whole.find("h3").exists()).toBe(false);
  });
});
