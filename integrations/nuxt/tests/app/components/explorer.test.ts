// The explorer wrapper: the layer's Tree, Menu, Checkbox and search behind
// the vue explorer's parts, NuxtLink under a url cell's `link`, the tree
// drawn with the layer's icons and text, the service events relayed.
import type { FakeEntry } from "#test/data/explorer";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import Explorer from "../../../app/components/explorer";
import { makeExplorer } from "#test/mount/explorer";

const mounted: { unmount: () => void }[] = [];

const mountExplorer = (props: {
  service: ReturnType<typeof makeExplorer>["service"];
  pt?: object;
}) => {
  const wrapper = mount(Explorer<FakeEntry>, {
    props,
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
};

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

type Wrapper = ReturnType<typeof mountExplorer>;

const row = (wrapper: Wrapper, label: string) => {
  const found = wrapper
    .findAll(".f-tree-item")
    .find((item) => item.get(".f-span").text() === label);
  if (!found) throw new Error(`no row ${label}`);
  return found;
};

const icons = (wrapper: ReturnType<Wrapper["get"]>) =>
  wrapper.findAll("svg[data-icon]").map((svg) => svg.attributes("data-icon"));

describe("explorer wrapper", () => {
  it("draws a folder's toggle and its icon, open or closed, and none for a file", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    expect(icons(row(wrapper, "Media"))).toEqual(["expand", "folder"]);
    expect(icons(row(wrapper, "readme.md"))).toEqual([]);
    await row(wrapper, "Media").trigger("click");
    await flushPromises();
    expect(icons(row(wrapper, "Media"))).toEqual(["expand", "folder-open"]);
    expect(wrapper.findAll(".f-tree-item")).toHaveLength(5);
    expect(wrapper.emitted("toggled")).toHaveLength(1);
  });

  it("renders url cells through NuxtLink with the recipe's attributes", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    const link = row(wrapper, "readme.md").get("a[data-nuxt]");
    expect(link.attributes("href")).toBe("https://cdn.example/readme.md");
    expect(link.attributes("target")).toBe("_blank");
    expect(row(wrapper, "Media").find("a[data-nuxt]").exists()).toBe(false);
  });

  it("draws the name of a file that leads somewhere through NuxtLink", async () => {
    const { service } = makeExplorer({
      link: (entry) => `/files/${entry.id}`,
    });
    await service.init();
    const wrapper = mountExplorer({ service });
    const link = wrapper.get(
      '.f-tree-item[data-kind="file"] a[data-nuxt][href="/files/1"]',
    );
    expect(link.text()).toBe("readme.md");
    expect(link.attributes("target")).toBeUndefined();
  });

  it("composes a consumer's pt.link over NuxtLink", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({
      service,
      pt: { link: () => ({ class: "custom" }) },
    });
    expect(wrapper.get("a[data-nuxt]").classes()).toContain("custom");
  });

  it("formats a cell through the app's service", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    expect(row(wrapper, "readme.md").get('[data-column="size"]').text()).toBe(
      "1 kB",
    );
  });

  it("draws the toolbar in the explorer's words, with the layer's icons", async () => {
    const { service } = makeExplorer(
      { actions: { open: { label: "Open" } } },
      { actions: { open: vi.fn() } },
    );
    await service.init();
    const wrapper = mountExplorer({ service });
    const search = wrapper.get(".f-explorer-search");
    expect(search.get("svg[data-icon]").attributes("data-icon")).toBe("magic");
    expect(search.get("input").attributes("placeholder")).toBe("Search...");
    expect(
      wrapper
        .get('button[aria-label="Refresh"] svg[data-icon]')
        .attributes("data-icon"),
    ).toBe("refresh");
    const sort = wrapper.get('button[aria-label="Sort"]');
    expect(sort.get("svg[data-icon]").attributes("data-icon")).toBe("sort");
    service.sortBy("name");
    await flushPromises();
    expect(sort.get("svg[data-icon]").attributes("data-icon")).toBe("sort-asc");
    const actions = row(wrapper, "readme.md").get(
      'button[aria-label="Actions"]',
    );
    expect(actions.get("svg[data-icon]").attributes("data-icon")).toBe(
      "actions",
    );
    expect(actions.text()).toBe("");
  });

  it("draws the sync menu in the visitor's locale", async () => {
    const { service } = makeExplorer({}, { refresh: vi.fn() });
    await service.init();
    service.sync?.setInterval(60_000);
    const wrapper = mountExplorer({ service });
    await wrapper
      .get('button[aria-label="Refresh"]')
      .trigger("click", { button: 0, ctrlKey: false });
    await flushPromises();
    const items = Array.from(
      document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    );
    expect(items.map((el) => el.textContent?.trim()).slice(0, 2)).toEqual([
      "Refresh now",
      "Off",
    ]);
    expect(
      items.filter((el) => el.querySelector('svg[data-icon="check"]')),
    ).toHaveLength(1);
  });

  it("names an empty root apart from a search with no match", async () => {
    const { service } = makeExplorer(
      {},
      {},
      { "": { folders: [], files: [] } },
    );
    await service.init();
    const wrapper = mountExplorer({ service });
    expect(wrapper.get(".f-explorer-empty").text()).toBe("Nothing here");
    service.query.add({ kind: "literal", key: "text", value: "zzz" });
    await flushPromises();
    expect(wrapper.get(".f-explorer-empty").text()).toBe("No matches");
  });

  it("selects through the layer's checkbox, and clears in the explorer's words", async () => {
    const { service } = makeExplorer(
      { bulkActions: { purge: { label: "Purge" } } },
      { bulkActions: { purge: vi.fn() } },
    );
    await service.init();
    const wrapper = mountExplorer({ service });
    await row(wrapper, "Media")
      .get(".f-explorer-node-select button")
      .trigger("click");
    expect([...service.selectedFolders]).toEqual(["media"]);
    expect(service.expanded).toEqual([]);
    expect(wrapper.get(".f-explorer-bulk-action-clear").text()).toBe("Clear");
  });
});
