import type { Block } from "@zoobzio/blocks";

import { describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import Page from "../../src/components/page.vue";
import PageSplit from "../../src/components/page-split.vue";
import { adapters } from "#test/data/blocks";
import { layouts } from "#test/data/pages";
import { makePages } from "#test/mount/pages";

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

  it("draws a page of the shipped split, and keeps its frame through a recast", async () => {
    const { service } = makePages();
    await service.open("sided");
    const wrapper = mount(Page, { props: { service, layouts, adapters } });
    await flushPromises();
    const split = wrapper.get(".f-page-split");
    expect(split.attributes("data-side")).toBe("start");
    expect(
      split.findAll("[data-region]").map((r) => r.attributes("data-region")),
    ).toEqual(["header", "main", "aside", "footer"]);
    expect(split.get(".f-page-split-aside").text()).toBe("Sundays.");
    expect(split.get(".f-page-frame-footer").text()).toBe("Come by.");

    // The same names under every framed kind: the header and the footer
    // stay where they were, and the aside is held, not drawn.
    service.recast("framed");
    await flushPromises();
    const stack = wrapper.get(".f-page-stack");
    expect(
      stack.findAll("[data-region]").map((r) => r.attributes("data-region")),
    ).toEqual(["header", "main", "footer"]);
    expect(stack.get(".f-page-frame-header").text()).toContain("About us");
    expect(stack.get(".f-page-frame-footer").text()).toBe("Come by.");
    expect(service.draft?.regions.aside).toHaveLength(1);
  });
});
