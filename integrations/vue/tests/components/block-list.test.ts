import type { BlockListProps } from "../../src/types/components/block-list";

import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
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

enableAutoUnmount(afterEach);

/** Writes a plain text in its element, and leaves the element. */
const writeLine = async (
  line: { element: Element; trigger: (event: string) => Promise<void> },
  text: string,
) => {
  line.element.textContent = text;
  await line.trigger("blur");
};

/** The list as a builder draws it, attached, so the editor has focus. */
const mountEditing = (over: Partial<BlockListProps> = {}) =>
  mount(BlockList, {
    props: { ...props, editing: true, ...over },
    attachTo: document.body,
  });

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

  it("is edited nowhere unless it is being edited", () => {
    const wrapper = mount(BlockList, { props });
    expect(wrapper.attributes("data-editing")).toBeUndefined();
    expect(wrapper.find("[contenteditable]").exists()).toBe(false);
    expect(wrapper.find("[data-editable]").exists()).toBe(false);
  });

  it("writes its heading and each plain text of an entry in place", async () => {
    const wrapper = mountEditing();
    const [first, second] = props.items;
    expect(wrapper.attributes("data-editing")).toBe("true");
    await writeLine(wrapper.get("h2"), "Next week");
    const entry = wrapper.get(".f-block-list-item");
    await writeLine(entry.get(".f-block-list-subtitle"), "Everyone welcome");
    await writeLine(entry.get(".f-block-list-eyebrow"), "");
    // The time is the form's: it is drawn, and not written.
    expect(entry.get("time").attributes("contenteditable")).toBeUndefined();
    expect(wrapper.emitted("edit")).toEqual([
      [{ heading: "Next week" }],
      [{ items: [{ ...first, subtitle: "Everyone welcome" }, second] }],
      [{ items: [{ ...first, eyebrow: undefined }, second] }],
    ]);
  });

  it("writes a title as text, not as its link, and keeps one that was emptied", async () => {
    const wrapper = mountEditing();
    const [first, second] = props.items;
    const title = wrapper.get(".f-block-list-item h3");
    expect(title.find("a").exists()).toBe(false);
    expect(title.attributes("data-linked")).toBe("");
    await writeLine(title, "");
    expect(wrapper.emitted("edit")).toBeUndefined();
    await writeLine(title, "Evening prayer");
    expect(wrapper.emitted("edit")).toEqual([
      [{ items: [{ ...first, title: "Evening prayer" }, second] }],
    ]);
  });

  it("opens the editor over the body that was pressed, and emits it as it is written", async () => {
    const items = [
      { title: "One", time: "2026-10-04T18:00:00Z", body: tree },
      { title: "Two", body: tree },
    ];
    const wrapper = mountEditing({ items });
    const [one, two] = wrapper.findAll("div.f-block-list-body");
    await one?.trigger("keydown", { key: "Enter" });
    await flushPromises();
    expect(wrapper.findAll(".f-data-editor")).toHaveLength(1);
    expect(one?.attributes("data-writing")).toBe("");
    expect(two?.attributes("data-writing")).toBeUndefined();
    expect(wrapper.vm.ctx.writing).toBe("0");

    wrapper.vm.ctx.editor?.run((chain) =>
      chain.focus("end").insertContent(" Amen."),
    );
    const edits = wrapper.emitted<[{ items: typeof items }]>("edit");
    expect(edits).toHaveLength(1);
    const written = edits?.[0]?.[0].items;
    // The entry is as the block was handed it: its time as it is stored.
    expect(written?.[0]?.time).toBe("2026-10-04T18:00:00Z");
    expect(JSON.stringify(written?.[0]?.body)).toContain(
      "Grace and peace. Amen.",
    );
    expect(written?.[1]).toEqual(items[1]);

    await wrapper.get(".f-data-editor-content").trigger("keydown", {
      key: "Escape",
    });
    expect(wrapper.find(".f-data-editor").exists()).toBe(false);
    expect(wrapper.vm.ctx.editor).toBeNull();
  });
});
