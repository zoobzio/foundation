import type { TocLink } from "../../src/types/common";

import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import Toc from "../../src/components/toc.vue";
import { RouterLink } from "#test/mount/link";

const entries: TocLink[] = [
  { id: "who-we-are", depth: 1, text: "Who we are" },
  { id: "our-story", depth: 2, text: "Our story" },
  { id: "the-early-years", depth: 3, text: "The early years" },
];

/**
 * Headings in the page, each with its top where the test puts it: the
 * tops are read as they are when asked for, so a test moves one by
 * writing it.
 */
const headings = <T extends Record<string, number>>(tops: T): T => {
  for (const id of Object.keys(tops)) {
    const heading = document.createElement("h2");
    heading.id = id;
    heading.getBoundingClientRect = () => new DOMRect(0, tops[id], 0, 0);
    document.body.append(heading);
  }
  return tops;
};

/** A frame, run as soon as it is asked for. */
const frames = () =>
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => {
    run(0);
    return 0;
  });

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("toc", () => {
  it("lists an anchor to each entry's heading, at its depth", () => {
    const wrapper = mount(Toc, { props: { entries } });
    expect(wrapper.element.tagName).toBe("NAV");
    expect(wrapper.classes()).toContain("f-toc");
    const items = wrapper.findAll(".f-toc-item");
    expect(items.map((item) => item.attributes("data-depth"))).toEqual([
      "1",
      "2",
      "3",
    ]);
    const links = wrapper.findAll("a.f-toc-link");
    expect(links.map((link) => link.attributes("href"))).toEqual([
      "#who-we-are",
      "#our-story",
      "#the-early-years",
    ]);
    expect(links.map((link) => link.text())).toEqual([
      "Who we are",
      "Our story",
      "The early years",
    ]);
  });

  it("is titled and named by its label, Contents by default", () => {
    const wrapper = mount(Toc, { props: { entries } });
    expect(wrapper.attributes("aria-label")).toBe("Contents");
    expect(wrapper.get(".f-toc-title").text()).toBe("Contents");
    const named = mount(Toc, { props: { entries, label: "On this page" } });
    expect(named.attributes("aria-label")).toBe("On this page");
    expect(named.get(".f-toc-title").text()).toBe("On this page");
  });

  it("draws nothing with no entries", () => {
    const wrapper = mount(Toc, { props: { entries: [] } });
    expect(wrapper.find("nav").exists()).toBe(false);
  });

  it("marks the entries whose sections are on screen", async () => {
    headings({ "who-we-are": -400, "our-story": 200, "the-early-years": 2000 });
    const wrapper = mount(Toc, { props: { entries }, attachTo: document.body });
    const active = () =>
      wrapper
        .findAll(".f-toc-item")
        .map((item) => item.attributes("data-active"));
    await nextTick();
    expect(active()).toEqual(["", "", undefined]);
    expect(wrapper.get(".f-toc-marker").attributes("data-active")).toBe("");
    expect(wrapper.vm.ctx.active).toEqual(["who-we-are", "our-story"]);
    wrapper.unmount();
  });

  it("reads the sections again as the page scrolls", async () => {
    frames();
    const at = headings({
      "who-we-are": 100,
      "our-story": 2000,
      "the-early-years": 3000,
    });
    const wrapper = mount(Toc, { props: { entries }, attachTo: document.body });
    await nextTick();
    expect(wrapper.vm.ctx.active).toEqual(["who-we-are"]);
    at["who-we-are"] = -2000;
    at["our-story"] = -100;
    at["the-early-years"] = 900;
    window.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.vm.ctx.active).toEqual(["our-story"]);
    wrapper.unmount();
  });

  it("offset is how much of the top of the page is covered", async () => {
    headings({ "who-we-are": -400, "our-story": 50, "the-early-years": 300 });
    const wrapper = mount(Toc, {
      props: { entries, offset: 60 },
      attachTo: document.body,
    });
    await nextTick();
    expect(wrapper.vm.ctx.active).toEqual(["our-story", "the-early-years"]);
    wrapper.unmount();
  });

  it("stops listening once it is gone", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const wrapper = mount(Toc, { props: { entries } });
    wrapper.unmount();
    expect(remove.mock.calls.map(([name]) => name)).toEqual(
      expect.arrayContaining(["scroll", "resize"]),
    );
  });

  it("pt.link swaps the anchor, which keeps the href", () => {
    const wrapper = mount(Toc, {
      props: {
        entries,
        pt: { root: { id: "x" }, link: () => ({ as: RouterLink }) },
      },
    });
    expect(wrapper.attributes("id")).toBe("x");
    const link = wrapper.get("a[data-router]");
    expect(link.attributes("href")).toBe("#who-we-are");
    expect(link.classes()).toContain("f-toc-link");
  });

  it("the title and entry slots replace what they name", () => {
    const wrapper = mount(Toc, {
      props: { entries },
      slots: {
        title: `<template #title="{ label }"><h2>{{ label }}!</h2></template>`,
        entry: `<template #entry="{ entry }"><b>{{ entry.depth }}</b></template>`,
      },
    });
    expect(wrapper.get("h2").text()).toBe("Contents!");
    expect(wrapper.find(".f-toc-title").exists()).toBe(false);
    expect(wrapper.findAll("a b").map((b) => b.text())).toEqual([
      "1",
      "2",
      "3",
    ]);
  });
});
