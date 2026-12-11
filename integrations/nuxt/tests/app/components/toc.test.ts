// The table of contents wrapper: the vue table of contents with NuxtLink
// laid under each entry's anchor, and its label in the visitor's locale.
import type { TocLink } from "@zoobzio/vue/types/common";

import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import Toc from "../../../app/components/toc";

const entries: TocLink[] = [
  { id: "who-we-are", depth: 1, text: "Who we are" },
  { id: "our-story", depth: 2, text: "Our story" },
];

describe("toc wrapper", () => {
  it("renders each entry through NuxtLink, to its heading", () => {
    const wrapper = mount(Toc, { props: { entries } });
    const links = wrapper.findAll("a[data-nuxt]");
    expect(links.map((a) => a.attributes("href"))).toEqual([
      "#who-we-are",
      "#our-story",
    ]);
    expect(links.map((a) => a.text())).toEqual(["Who we are", "Our story"]);
    expect(links[0]?.classes()).toContain("f-toc-link");
  });

  it("is titled and named in the visitor's locale, unless it is named", () => {
    const wrapper = mount(Toc, { props: { entries } });
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Contents");
    expect(wrapper.get(".f-toc-title").text()).toBe("Contents");
    const own = mount(Toc, { props: { entries, label: "On this page" } });
    expect(own.get("nav").attributes("aria-label")).toBe("On this page");
    expect(own.get(".f-toc-title").text()).toBe("On this page");
  });

  it("composes a consumer's pt.link over NuxtLink", () => {
    const wrapper = mount(Toc, {
      props: { entries, pt: { link: () => ({ class: "custom" }) } },
    });
    const link = wrapper.get("a[data-nuxt]");
    expect(link.classes()).toContain("custom");
    expect(link.attributes("href")).toBe("#who-we-are");
  });
});
