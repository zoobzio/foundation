import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import PageFrame from "../../src/components/page-frame.vue";

const block = { id: "a", type: "article", payload: {} };

const slots = {
  header: "<p class='in-header'>Header</p>",
  default: "<p class='in-body'>Body</p>",
  footer: "<p class='in-footer'>Footer</p>",
};

describe("page frame", () => {
  it("draws the header, what stands between, and the footer, in that order", () => {
    const wrapper = mount(PageFrame, {
      props: { regions: { header: [block], footer: [block] } },
      slots,
    });
    expect(wrapper.classes()).toContain("f-page-frame");
    expect(wrapper.attributes("data-header")).toBe("true");
    expect(wrapper.attributes("data-footer")).toBe("true");
    expect(wrapper.findAll("p").map((p) => p.text())).toEqual([
      "Header",
      "Body",
      "Footer",
    ]);
    expect(wrapper.find(".f-page-frame-header .in-header").exists()).toBe(true);
    expect(wrapper.find(".f-page-frame-footer .in-footer").exists()).toBe(true);
  });

  it("leaves out a region that holds no block", () => {
    const wrapper = mount(PageFrame, {
      props: { regions: { header: [], main: [block] } },
      slots,
    });
    expect(wrapper.attributes("data-header")).toBeUndefined();
    expect(wrapper.attributes("data-footer")).toBeUndefined();
    expect(wrapper.find(".f-page-frame-header").exists()).toBe(false);
    expect(wrapper.find(".f-page-frame-footer").exists()).toBe(false);
    expect(wrapper.text()).toBe("Body");
  });

  it("follows the regions as they are filled", async () => {
    const wrapper = mount(PageFrame, { props: { regions: {} }, slots });
    expect(wrapper.find(".in-header").exists()).toBe(false);
    await wrapper.setProps({ regions: { header: [block] } });
    expect(wrapper.find(".in-header").exists()).toBe(true);
  });

  it("takes passthrough on each part", () => {
    const wrapper = mount(PageFrame, {
      props: {
        regions: { header: [block], footer: [block] },
        pt: {
          root: { id: "frame" },
          header: { "aria-label": "Top" },
          footer: { "aria-label": "Bottom" },
        },
      },
      slots,
    });
    expect(wrapper.attributes("id")).toBe("frame");
    expect(wrapper.get(".f-page-frame-header").attributes("aria-label")).toBe(
      "Top",
    );
    expect(wrapper.get(".f-page-frame-footer").attributes("aria-label")).toBe(
      "Bottom",
    );
  });
});
