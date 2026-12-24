import type { Block } from "@zoobzio/blocks";

import { describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import Page from "../../src/components/page.vue";
import PageStack from "../../src/components/page-stack.vue";
import { adapters } from "#test/data/blocks";
import { layouts } from "#test/data/pages";
import { makePages } from "#test/mount/pages";

const block: Block = { id: "a", type: "article", payload: { text: "Hi" } };

const slots = {
  header: "<p>Header</p>",
  main: "<p>Main</p>",
  footer: "<p>Footer</p>",
};

describe("page stack", () => {
  it("places its region between the header and the footer", () => {
    const wrapper = mount(PageStack, {
      props: {
        config: {},
        regions: { header: [block], main: [block], footer: [block] },
      },
      slots,
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["f-page-frame", "f-page-stack"]),
    );
    expect(wrapper.findAll("p").map((p) => p.text())).toEqual([
      "Header",
      "Main",
      "Footer",
    ]);
    expect(wrapper.get(".f-page-stack-main").text()).toBe("Main");
  });

  it("draws its region alone where the frame's hold no block", () => {
    const wrapper = mount(PageStack, {
      props: { config: {}, regions: { header: [], main: [], footer: [] } },
      slots,
    });
    expect(wrapper.text()).toBe("Main");
  });

  it("hands its passthrough to the frame", () => {
    const wrapper = mount(PageStack, {
      props: {
        config: {},
        regions: { header: [block], main: [], footer: [] },
        pt: { root: { id: "stack" }, header: { id: "top" } },
      },
      slots,
    });
    expect(wrapper.attributes("id")).toBe("stack");
    expect(wrapper.get(".f-page-frame-header").attributes("id")).toBe("top");
  });

  it("draws a page of the shipped stack, its header a region as any other", async () => {
    const { service } = makePages();
    await service.open("framed");
    const wrapper = mount(Page, { props: { service, layouts, adapters } });
    await flushPromises();
    expect(wrapper.attributes("data-kind")).toBe("framed");
    const frame = wrapper.get(".f-page-stack");
    expect(
      frame
        .get('.f-page-frame-header [data-region="header"] [data-block="hero"]')
        .text(),
    ).toContain("Welcome home");
    expect(frame.get('.f-page-stack-main [data-region="main"]').text()).toBe(
      "Grace and peace.",
    );
    expect(frame.find(".f-page-frame-footer").exists()).toBe(false);

    // The footer is drawn once its region holds a block, and the header
    // is left out once its own holds none.
    const [hero] = service.draft?.regions.header ?? [];
    service.edit({ regions: { footer: [hero!], main: [] } });
    await flushPromises();
    expect(frame.find(".f-page-frame-header").exists()).toBe(false);
    expect(
      frame.get('.f-page-frame-footer [data-block="hero"]').text(),
    ).toContain("Welcome home");
  });
});
