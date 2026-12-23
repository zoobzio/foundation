import type { Block } from "@zoobzio/blocks";

import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import PageSplit from "../../src/components/page-split.vue";

const block: Block = { id: "a", type: "article", payload: { text: "Hi" } };

const slots = {
  header: "<p>Header</p>",
  main: "<p>Main</p>",
  aside: "<p>Aside</p>",
  footer: "<p>Footer</p>",
};

const filled = {
  header: [block],
  main: [block],
  aside: [block],
  footer: [block],
};

describe("page split", () => {
  it("places its two regions side by side, between the header and the footer", () => {
    const wrapper = mount(PageSplit, {
      props: { config: { side: "end" }, regions: filled },
      slots,
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["f-page-frame", "f-page-split"]),
    );
    expect(wrapper.attributes("data-side")).toBe("end");
    expect(wrapper.attributes("data-aside")).toBe("true");
    expect(wrapper.findAll("p").map((p) => p.text())).toEqual([
      "Header",
      "Main",
      "Aside",
      "Footer",
    ]);
    const body = wrapper.get(".f-page-split-body");
    expect(body.get(".f-page-split-main").text()).toBe("Main");
    expect(body.get(".f-page-split-aside").text()).toBe("Aside");
    // The frame's regions stand outside the columns.
    expect(body.text()).toBe("MainAside");
  });

  it("names the side its config does", () => {
    const wrapper = mount(PageSplit, {
      props: { config: { side: "start" }, regions: filled },
      slots,
    });
    expect(wrapper.attributes("data-side")).toBe("start");
  });

  it("leaves out the narrower column while its region holds no block", async () => {
    const wrapper = mount(PageSplit, {
      props: { config: { side: "end" }, regions: { ...filled, aside: [] } },
      slots,
    });
    expect(wrapper.attributes("data-aside")).toBeUndefined();
    expect(wrapper.find(".f-page-split-aside").exists()).toBe(false);
    await wrapper.setProps({ regions: filled });
    expect(wrapper.find(".f-page-split-aside").exists()).toBe(true);
  });

  it("takes passthrough on its own parts and the frame's", () => {
    const wrapper = mount(PageSplit, {
      props: {
        config: { side: "end" },
        regions: filled,
        pt: {
          root: { id: "split" },
          footer: { id: "bottom" },
          body: { id: "columns" },
          aside: { "aria-label": "Beside" },
        },
      },
      slots,
    });
    expect(wrapper.attributes("id")).toBe("split");
    expect(wrapper.get(".f-page-frame-footer").attributes("id")).toBe("bottom");
    expect(wrapper.get(".f-page-split-body").attributes("id")).toBe("columns");
    expect(wrapper.get(".f-page-split-aside").attributes("aria-label")).toBe(
      "Beside",
    );
  });
});
