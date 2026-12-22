// The gallery wrapper: the layer's search, sort, and refresh, and the
// layer's text for the button that loads the next page and for a gallery
// with no record. What a card holds is the record's own.
import type { GalleryCard } from "@zoobzio/vue/types/components/gallery";
import type { Sermon } from "#test/data/gallery";

import { afterEach, describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import Gallery from "../../../app/components/gallery";
import { makeGallery } from "#test/mount/gallery";

const mounted: { unmount: () => void }[] = [];

const card: GalleryCard<Sermon> = {
  media: "cover",
  eyebrow: "given",
  title: "title",
  subtitle: "speaker",
};

const mountGallery = async (
  made: ReturnType<typeof makeGallery>,
  props: { card?: GalleryCard<Sermon> } = { card },
) => {
  await made.service.init();
  const wrapper = mount(Gallery<Sermon>, {
    props: { service: made.service, ...props },
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
};

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("gallery wrapper", () => {
  it("keeps what a card holds as written, the first card leading", async () => {
    const wrapper = await mountGallery(makeGallery());
    const lead = wrapper.get(".f-data-gallery-card[data-lead]");
    expect(lead.attributes("data-key")).toBe("e5");
    expect(lead.get(".f-data-gallery-card-title").text()).toBe("Echo");
    expect(lead.get(".f-data-gallery-card-eyebrow").text()).toBe("Mar 4, 2026");
    expect(wrapper.findAll(".f-data-gallery-card")).toHaveLength(3);
  });

  it("names the button that loads the next page, and loads it", async () => {
    const made = makeGallery();
    const wrapper = await mountGallery(made);
    const more = wrapper.get("button.f-data-gallery-more");
    expect(more.text()).toBe("Load more");
    expect(more.attributes("aria-label")).toBe("Load more");
    await more.trigger("click");
    await flushPromises();
    expect(made.service.records).toHaveLength(5);
    expect(wrapper.find(".f-data-gallery-more").exists()).toBe(false);
  });

  it("dresses the search of a searchable gallery, and renders none otherwise", async () => {
    const wrapper = await mountGallery(makeGallery());
    const search = wrapper.get(".f-data-gallery-search");
    expect(search.get("input").attributes("placeholder")).toBe("Search...");
    expect(search.find("kbd").exists()).toBe(true);
    const plain = await mountGallery(makeGallery({ searchable: false }));
    expect(plain.find(".f-data-gallery-search").exists()).toBe(false);
  });

  it("draws the refresh and the sort as icons, named by their labels", async () => {
    const made = makeGallery();
    const wrapper = await mountGallery(made);
    const refresh = wrapper.get('button[aria-label="Refresh"]');
    expect(refresh.text()).toBe("");
    expect(refresh.get("svg[data-icon]").attributes("data-icon")).toBe(
      "refresh",
    );
    const sort = wrapper.get('button[aria-label="Sort"]');
    expect(sort.get("svg[data-icon]").attributes("data-icon")).toBe("sort");
    made.service.sortBy("title");
    await flushPromises();
    expect(
      wrapper
        .get('button[aria-label="Sort"] svg[data-icon]')
        .attributes("data-icon"),
    ).toBe("sort-asc");
    expect(
      wrapper.get(".f-data-gallery-card[data-lead]").attributes("data-key"),
    ).toBe("a1");
  });

  it("says a gallery with no record is empty, in the layer's text", async () => {
    const wrapper = await mountGallery(makeGallery({}, {}, []));
    expect(wrapper.get(".f-data-gallery-empty").text()).toBe("Nothing yet");
  });

  it("draws the title of a record that leads somewhere as a link to it", async () => {
    const wrapper = await mountGallery(makeGallery(), {
      card: { ...card, link: (sermon) => `/sermons/${sermon.slug}` },
    });
    const anchor = wrapper.get('[data-key="d4"] .f-data-gallery-card-title a');
    expect(anchor.attributes("href")).toBe("/sermons/d4");
    expect(anchor.text()).toBe("Delta");
  });
});
