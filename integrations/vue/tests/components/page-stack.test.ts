import type { Block } from "@zoobzio/blocks";

import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import PageStack from "../../src/components/page-stack.vue";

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
});
