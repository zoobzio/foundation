import type {
  GalleryCard,
  GalleryProps,
} from "../../src/types/components/gallery";
import type { FetchResult } from "@zoobzio/gallery";
import type { Sermon } from "#test/data/gallery";

import { afterEach, describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import Gallery from "../../src/components/gallery.vue";
import { galleryCard } from "../../src/utils/gallery";
import { makeGallery } from "#test/mount/gallery";

const mounted: { unmount: () => void }[] = [];

const card: GalleryCard<Sermon> = {
  media: "cover",
  eyebrow: "given",
  title: "title",
  subtitle: "speaker",
  body: "summary",
  footer: "minutes",
};

const mountGallery = async (
  props: GalleryProps<Sermon>,
  slots: Record<string, string> = {},
) => {
  await props.service.init();
  const wrapper = mount(Gallery<Sermon>, {
    props,
    slots,
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
};

/** The keys of the cards a gallery draws, in their order. */
const keys = (wrapper: Awaited<ReturnType<typeof mountGallery>>) =>
  wrapper
    .findAll(".f-data-gallery-card")
    .map((found) => found.attributes("data-key"));

/** A promise settled from outside, so a test orders what comes back. */
const deferred = <V>() => {
  let resolve!: (value: V) => void;
  const promise = new Promise<V>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("gallery", () => {
  it("draws the records as cards in one list, the first of them leading", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    expect(
      wrapper.get("ul.f-data-gallery-items").element.children,
    ).toHaveLength(3);
    expect(keys(wrapper)).toEqual(["e5", "d4", "c3"]);
    const items = wrapper.findAll(".f-data-gallery-item");
    expect(items[0]?.attributes("data-lead")).toBe("true");
    expect(items[1]?.attributes("data-lead")).toBe(undefined);
    const cards = wrapper.findAll(".f-data-gallery-card");
    expect(cards[0]?.element.tagName).toBe("ARTICLE");
    expect(cards[0]?.attributes("data-lead")).toBe("true");
    expect(cards[2]?.attributes("data-lead")).toBe(undefined);
  });

  it("fills each region of a card from the property the card names, as its column writes it", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    const found = wrapper.get('[data-key="d4"]');
    const media = found.get("img.f-data-gallery-card-media");
    expect(media.attributes("src")).toBe("/covers/d4.jpg");
    expect(media.attributes("alt")).toBe("Delta");
    expect(found.get(".f-data-gallery-card-eyebrow").text()).toBe(
      "Mar 3, 2026",
    );
    expect(found.get("h3.f-data-gallery-card-title").text()).toBe("Delta");
    expect(found.get(".f-data-gallery-card-subtitle").text()).toBe("Grace");
    // A property the gallery has no column of reads as text.
    expect(found.get(".f-data-gallery-card-body").text()).toBe("On delta.");
    expect(found.get(".f-data-gallery-card-footer").text()).toBe("30");
  });

  it("writes in the gallery's locale and zone", async () => {
    const { service } = makeGallery({
      locale: "nl-NL",
      timeZone: "Asia/Tokyo",
      columns: [{ key: "given", label: "Given", type: "datetime" }],
    });
    const wrapper = await mountGallery({ service, card: { title: "given" } });
    expect(
      wrapper.get('[data-key="e5"] .f-data-gallery-card-title').text(),
    ).toBe("4 mrt 2026, 19:00");
  });

  it("draws no region the card names no property for, or a record holds nothing under", async () => {
    const { service } = makeGallery({}, {}, [
      {
        slug: "x1",
        title: "Xray",
        speaker: "",
        given: "",
        minutes: 0,
        cover: "",
        summary: "",
      },
    ]);
    const wrapper = await mountGallery({
      service,
      card: { media: "cover", title: "title", subtitle: "speaker" },
    });
    const found = wrapper.get('[data-key="x1"]');
    expect(found.find("img").exists()).toBe(false);
    expect(found.find(".f-data-gallery-card-subtitle").exists()).toBe(false);
    expect(found.find(".f-data-gallery-card-eyebrow").exists()).toBe(false);
    expect(found.find(".f-data-gallery-card-footer").exists()).toBe(false);
    expect(found.text()).toBe("Xray");
  });

  it("reads a card off the columns where it is handed none", async () => {
    const { service } = makeGallery();
    expect(galleryCard(service)).toEqual({
      media: "cover",
      title: "title",
      subtitle: "speaker",
      footer: "given",
    });
    const wrapper = await mountGallery({ service });
    const found = wrapper.get('[data-key="e5"]');
    expect(found.get("img").attributes("src")).toBe("/covers/e5.jpg");
    expect(found.get(".f-data-gallery-card-title").text()).toBe("Echo");
    expect(found.get(".f-data-gallery-card-subtitle").text()).toBe("Ada");
    expect(found.get(".f-data-gallery-card-footer").text()).toBe("Mar 4, 2026");
  });

  it("names a picture by the property the card gives for it", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({
      service,
      card: { ...card, mediaAlt: "speaker" },
    });
    expect(wrapper.get('[data-key="d4"] img').attributes("alt")).toBe("Grace");
  });

  it("draws the title of a record that leads somewhere as an anchor to it", async () => {
    const { service } = makeGallery();
    const routed = await mountGallery({
      service,
      card: {
        ...card,
        link: (sermon) =>
          sermon.slug === "d4" ? undefined : `/sermons/${sermon.slug}`,
      },
    });
    const anchor = routed.get('[data-key="e5"] .f-data-gallery-card-title a');
    expect(anchor.attributes("href")).toBe("/sermons/e5");
    expect(anchor.text()).toBe("Echo");
    expect(routed.find('[data-key="d4"] a').exists()).toBe(false);
    const held = await mountGallery({
      service: makeGallery().service,
      card: { title: "title", link: "cover" },
    });
    expect(held.get('[data-key="c3"] a').attributes("href")).toBe(
      "/covers/c3.jpg",
    );
  });

  it("loads the next page from the button under the cards, until there is none", async () => {
    const { service, fetch } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    const more = wrapper.get("button.f-data-gallery-more");
    expect(more.text()).toBe("Load more");
    await more.trigger("click");
    await flushPromises();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(keys(wrapper)).toEqual(["e5", "d4", "c3", "b2", "a1"]);
    // The one that led still leads.
    expect(
      wrapper
        .findAll(".f-data-gallery-item")
        .filter((item) => item.attributes("data-lead") === "true"),
    ).toHaveLength(1);
    expect(wrapper.find(".f-data-gallery-more").exists()).toBe(false);
    expect(wrapper.emitted("appended")?.at(0)).toEqual([
      { id: "test-gallery", count: 5, added: 2, rowCount: 5, more: false },
    ]);
  });

  it("marks itself and holds the button while a page is out", async () => {
    const { service, fetch } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    const out = deferred<FetchResult<Sermon>>();
    fetch.mockImplementationOnce(() => out.promise);
    await wrapper.get(".f-data-gallery-more").trigger("click");
    expect(wrapper.attributes("data-appending")).toBe("true");
    expect(wrapper.attributes("data-loading")).toBe(undefined);
    expect(
      wrapper.get(".f-data-gallery-more").attributes("disabled"),
    ).toBeDefined();
    out.resolve({ data: [], rowCount: 5 });
    await flushPromises();
    expect(wrapper.attributes("data-appending")).toBe(undefined);
  });

  it("goes back to the first page from the refresh: the pages added after it go", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    await service.loadMore();
    await nextTick();
    expect(keys(wrapper)).toHaveLength(5);
    const refresh = wrapper
      .findAll(".f-data-gallery-controls button")
      .find((button) => button.text() === "Refresh");
    await refresh?.trigger("click");
    await flushPromises();
    expect(keys(wrapper)).toEqual(["e5", "d4", "c3"]);
    expect(wrapper.find(".f-data-gallery-more").exists()).toBe(true);
  });

  it("marks itself while a fetch is out", async () => {
    const { service, fetch } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    const out = deferred<FetchResult<Sermon>>();
    fetch.mockImplementationOnce(() => out.promise);
    const done = service.fetch();
    await nextTick();
    expect(wrapper.attributes("data-loading")).toBe("true");
    out.resolve({ data: [], rowCount: 0 });
    await done;
    await nextTick();
    expect(wrapper.attributes("data-loading")).toBe(undefined);
  });

  it("says so when there is no record", async () => {
    const { service } = makeGallery({}, {}, []);
    const wrapper = await mountGallery({ service });
    expect(wrapper.find(".f-data-gallery-items").exists()).toBe(false);
    expect(wrapper.get(".f-data-gallery-empty").text()).toBe("Nothing yet");
    expect(wrapper.find(".f-data-gallery-more").exists()).toBe(false);
  });

  it("renders the search where the service is searchable, and none where it is not", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({ service });
    expect(wrapper.find(".f-data-gallery-search").exists()).toBe(true);
    const plain = makeGallery({ searchable: false });
    const without = await mountGallery({ service: plain.service });
    expect(without.find(".f-data-gallery-search").exists()).toBe(false);
  });

  it("sorts from the sort menu, the first of the new order leading", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    const trigger = wrapper
      .findAll(".f-data-gallery-controls button")
      .find((button) => button.text() === "Sort");
    expect(trigger).toBeDefined();
    service.sortBy("title");
    await flushPromises();
    expect(keys(wrapper)).toEqual(["a1", "b2", "c3"]);
    expect(
      wrapper
        .get(".f-data-gallery-item[data-lead] article")
        .attributes("data-key"),
    ).toBe("a1");
    expect(wrapper.emitted("sorted")?.at(0)).toEqual([
      { id: "test-gallery", sortField: "title", sortDirection: "asc" },
    ]);
  });

  it("draws no sort where no column sorts", async () => {
    const { service } = makeGallery({
      columns: [{ key: "title", label: "Title" }],
    });
    const wrapper = await mountGallery({ service });
    expect(
      wrapper
        .findAll(".f-data-gallery-controls button")
        .some((button) => button.text() === "Sort"),
    ).toBe(false);
  });

  it("draws a consumer's own card in the card slot, told which leads", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery(
      { service, card },
      {
        card: `<template #card="{ item }"><b class="own" :data-lead="item.lead">{{ item.record.slug }}</b></template>`,
      },
    );
    const own = wrapper.findAll(".own");
    expect(own.map((one) => one.text())).toEqual(["e5", "d4", "c3"]);
    expect(own[0]?.attributes("data-lead")).toBe("true");
    expect(own[1]?.attributes("data-lead")).toBe("false");
    expect(wrapper.find(".f-data-gallery-card").exists()).toBe(false);
  });

  it("fills the card's slots around and in place of what it holds", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery(
      { service, card },
      {
        cardPrepend: `<i class="before" />`,
        cardAppend: `<i class="after" />`,
        footer: `<template #footer="{ item }"><small class="mins">{{ item.record.minutes }} min</small></template>`,
      },
    );
    const found = wrapper.get('[data-key="e5"]');
    expect(found.element.firstElementChild?.className).toBe("before");
    expect(found.element.lastElementChild?.className).toBe("after");
    expect(found.get(".mins").text()).toBe("30 min");
    expect(found.find(".f-data-gallery-card-footer").exists()).toBe(false);
  });

  it("pt reaches the list, each entry, each card, and the button", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({
      service,
      card,
      pt: {
        items: { id: "list" },
        item: (item) => ({ id: `slot-${item.key}` }),
        card: (item) => ({ title: item.record.speaker }),
        media: () => ({ loading: "lazy" }),
        link: () => ({ rel: "next" }),
        more: { label: "More sermons" },
      },
    });
    expect(wrapper.get(".f-data-gallery-items").attributes("id")).toBe("list");
    expect(wrapper.get(".f-data-gallery-item").attributes("id")).toBe(
      "slot-e5",
    );
    expect(wrapper.get('[data-key="d4"]').attributes("title")).toBe("Grace");
    expect(wrapper.get('[data-key="d4"] img').attributes("loading")).toBe(
      "lazy",
    );
    expect(wrapper.get(".f-data-gallery-more").text()).toBe("More sermons");
  });

  it("serves its view model on ctx", async () => {
    const { service } = makeGallery();
    const wrapper = await mountGallery({ service, card });
    const { ctx } = wrapper.vm;
    expect(ctx.gallery.id).toBe(service.id);
    expect(ctx.items.map((item) => item.key)).toEqual(["e5", "d4", "c3"]);
    expect(ctx.items[0]?.lead).toBe(true);
    expect(ctx.el).toBe(wrapper.element);
  });
});
