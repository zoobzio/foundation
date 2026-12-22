import type { ExplorerProps } from "../../src/types/components/explorer";
import type { FakeEntry } from "#test/data/explorer";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import Explorer from "../../src/components/explorer.vue";
import { makeExplorer } from "#test/mount/explorer";
import {
  fakeEntryActions,
  fakeEntryFolderActions,
  fakeExplorerBulkActions,
  fakeTree,
} from "#test/data/explorer";

const mounted: { unmount: () => void }[] = [];

const mountExplorer = (
  props: ExplorerProps<FakeEntry>,
  slots: Record<string, string> = {},
) => {
  const wrapper = mount(Explorer<FakeEntry>, {
    props,
    slots,
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
};

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

const menuItem = (label: string) =>
  Array.from(
    document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ).find((el) => el.textContent?.includes(label));

type Wrapper = ReturnType<typeof mountExplorer>;

/** The rows on screen, as their labels behind their depth. */
const rows = (wrapper: Wrapper) =>
  wrapper
    .findAll(".f-tree-item")
    .map(
      (row) => `${row.attributes("aria-level")} ${row.get(".f-span").text()}`,
    );

const row = (wrapper: Wrapper, label: string) => {
  const found = wrapper
    .findAll(".f-tree-item")
    .find((item) => item.get(".f-span").text() === label);
  if (!found) throw new Error(`no row ${label}`);
  return found;
};

describe("explorer", () => {
  it("renders nothing before init and the root after", async () => {
    const { service } = makeExplorer();
    const wrapper = mountExplorer({ service });
    expect(wrapper.find(".f-explorer-empty").exists()).toBe(false);
    expect(wrapper.findAll(".f-tree-item")).toHaveLength(0);
    await service.init();
    await flushPromises();
    expect(rows(wrapper)).toEqual(["1 Drafts", "1 Media", "1 readme.md"]);
    expect(wrapper.get(".f-explorer-tree").attributes("role")).toBe("tree");
  });

  it("marks a row with its kind", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    expect(row(wrapper, "Media").attributes("data-kind")).toBe("folder");
    expect(row(wrapper, "readme.md").attributes("data-kind")).toBe("file");
    expect(row(wrapper, "Media").attributes("aria-expanded")).toBe("false");
    expect(row(wrapper, "readme.md").attributes("aria-expanded")).toBe(
      undefined,
    );
  });

  it("opens a folder in place on a click, and closes it on the next", async () => {
    const { service, fetch } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    await row(wrapper, "Media").trigger("click");
    expect(service.expanded).toEqual(["media"]);
    await flushPromises();
    expect(rows(wrapper)).toEqual([
      "1 Drafts",
      "1 Media",
      "2 Raw",
      "2 logo.svg",
      "1 readme.md",
    ]);
    expect(row(wrapper, "Media").attributes("aria-expanded")).toBe("true");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted("toggled")).toEqual([
      [{ id: "test-explorer", path: ["media"], expanded: true }],
    ]);
    await row(wrapper, "Media").trigger("click");
    expect(service.expanded).toEqual([]);
    expect(rows(wrapper)).toEqual(["1 Drafts", "1 Media", "1 readme.md"]);
  });

  it("marks a folder whose branch is out", async () => {
    let land!: () => void;
    const { service } = makeExplorer(
      {},
      {
        fetch: vi.fn(async ({ path }) => {
          if (path.length) await new Promise<void>((res) => (land = res));
          return fakeTree[path.join("/")]!;
        }),
      },
    );
    await service.init();
    const wrapper = mountExplorer(
      { service },
      {
        nodeToggle: `<template #nodeToggle="{ isPending, isExpanded }"><i class="toggle" :data-pending="isPending" :data-open="isExpanded" /></template>`,
      },
    );
    await row(wrapper, "Drafts").trigger("click");
    expect(row(wrapper, "Drafts").attributes("data-pending")).toBe("");
    expect(
      row(wrapper, "Drafts").get(".toggle").attributes("data-pending"),
    ).toBe("true");
    land();
    await flushPromises();
    expect(row(wrapper, "Drafts").attributes("data-pending")).toBeUndefined();
    expect(row(wrapper, "Drafts").get(".toggle").attributes("data-open")).toBe(
      "true",
    );
    expect(rows(wrapper)).toContain("2 draft.md");
  });

  it("emits select for the node a visitor activates", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    await row(wrapper, "readme.md").trigger("click");
    const [node] = wrapper.emitted("select")?.[0] ?? [];
    expect(node).toMatchObject({ kind: "file", key: "#1", path: [] });
    expect(service.expanded).toEqual([]);
  });

  it("draws the name of a file the config links as an anchor, beside its actions", async () => {
    const { service } = makeExplorer(
      {
        link: (entry) => (entry.id === 1 ? `/files/${entry.id}` : undefined),
        actions: fakeEntryActions,
      },
      { actions: { download: vi.fn() } },
    );
    await service.init();
    await service.expand("drafts");
    const wrapper = mountExplorer({
      service,
      pt: { tree: { pt: { link: () => ({ class: "led" }) } } },
    });
    await flushPromises();
    const [draft, readme] = wrapper.findAll('.f-tree-item[data-kind="file"]');
    const link = readme!.get("a.f-anchor");
    expect(link.attributes("href")).toBe("/files/1");
    expect(link.classes()).toContain("led");
    expect(link.text()).toBe("readme.md");
    expect(readme!.find(".f-explorer-node-actions").exists()).toBe(true);
    expect(draft!.find("a").exists()).toBe(false);
    expect(draft!.get(".f-span").text()).toBe("draft.md");
    expect(row(wrapper, "Media").find("a").exists()).toBe(false);
  });

  it("shows a node's values under the columns but the label's", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({ service });
    const cells = (label: string) =>
      row(wrapper, label)
        .findAll(".f-explorer-cell")
        .map((c) => `${c.attributes("data-column")}=${c.text()}`);
    expect(cells("readme.md")).toEqual(["size=2 kB", "modified=Jan 15, 2025"]);
    expect(cells("Media")).toEqual(["size=4 kB", "modified="]);
    expect(row(wrapper, "Media").get(".f-explorer-node-count").text()).toBe(
      "12",
    );
    expect(row(wrapper, "Drafts").find(".f-explorer-node-count").exists()).toBe(
      false,
    );
  });

  it("cascades the cell slots: key, then type, then every cell", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer(
      { service },
      {
        "cell:size": `<template #cell:size="{ value, node }"><b>{{ node.kind }}:{{ value ?? "-" }}</b></template>`,
        "cell:date": `<template #cell:date="{ column }"><i>{{ column.label }}</i></template>`,
      },
    );
    const texts = row(wrapper, "readme.md")
      .findAll(".f-explorer-cell")
      .map((c) => c.html());
    expect(texts[0]).toContain("<b>file:2048</b>");
    expect(texts[1]).toContain("<i>Modified</i>");
  });

  it("swaps the tree for the empty state once an empty root settles", async () => {
    const { service } = makeExplorer(
      {},
      {},
      { "": { folders: [], files: [] } },
    );
    const wrapper = mountExplorer({ service });
    await service.init();
    await flushPromises();
    expect(wrapper.get(".f-explorer-empty").text()).toBe("Nothing here");
    expect(wrapper.find(".f-explorer-tree").exists()).toBe(false);
    service.query.add({ kind: "literal", key: "text", value: "zzz" });
    await flushPromises();
    expect(wrapper.get(".f-explorer-empty").text()).toBe("No matches");
  });

  describe("toolbar", () => {
    it("renders the search over the service's query, unless told not to", async () => {
      const { service } = makeExplorer();
      const wrapper = mountExplorer({ service });
      expect(wrapper.find(".f-explorer-search").exists()).toBe(true);
      const hidden = mountExplorer({
        service: makeExplorer({ searchable: false }).service,
      });
      expect(hidden.find(".f-explorer-search").exists()).toBe(false);
    });

    it("sorts from the sort menu", async () => {
      const { service } = makeExplorer();
      await service.init();
      const wrapper = mountExplorer({ service });
      await wrapper.get('button[aria-label="Sort"]').trigger("click");
      await flushPromises();
      menuItem("Size")?.click();
      await flushPromises();
      expect(service.sortField).toBe("size");
    });

    it("fetches the tree again from the refresh", async () => {
      const { service, fetch } = makeExplorer();
      await service.init();
      const wrapper = mountExplorer({ service });
      await wrapper.get('button[aria-label="Refresh"]').trigger("click");
      await flushPromises();
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(wrapper.emitted("updated")).toHaveLength(1);
    });

    it("puts the sync menu behind the refresh where there is a sync", async () => {
      const refresh = vi.fn().mockResolvedValue(false);
      const { service } = makeExplorer(
        { sync: { intervals: [30_000] } },
        { refresh },
      );
      await service.init();
      const wrapper = mountExplorer({ service });
      await wrapper.get('button[aria-label="Refresh"]').trigger("click");
      await flushPromises();
      menuItem("Every 30 seconds")?.click();
      await flushPromises();
      expect(service.sync?.interval).toBe(30_000);
      expect(wrapper.classes()).toContain("f-explorer-live");
    });
  });

  describe("selection", () => {
    it("has no checkboxes without a bulk action", async () => {
      const { service } = makeExplorer();
      await service.init();
      const wrapper = mountExplorer({ service });
      expect(wrapper.find(".f-explorer-node-select").exists()).toBe(false);
      expect(wrapper.find(".f-explorer-bulk-actions").exists()).toBe(false);
    });

    it("selects a node from its checkbox without opening it", async () => {
      const purge = vi.fn();
      const { service } = makeExplorer(
        { bulkActions: fakeExplorerBulkActions },
        { bulkActions: { purge } },
      );
      await service.init();
      const wrapper = mountExplorer({ service });
      await row(wrapper, "Media")
        .get(".f-explorer-node-select button")
        .trigger("click");
      await row(wrapper, "readme.md")
        .get(".f-explorer-node-select button")
        .trigger("click");
      expect([...service.selectedFolders]).toEqual(["media"]);
      expect([...service.selected]).toEqual(["1"]);
      expect(service.expanded).toEqual([]);
      expect(wrapper.emitted("select")).toBeUndefined();
      expect(row(wrapper, "Media").attributes("data-checked")).toBe("");
      const bar = wrapper.get(".f-explorer-bulk-actions");
      expect(bar.get(".f-explorer-bulk-actions-count").text()).toBe(
        "2 selected",
      );
      await bar.get(".f-explorer-bulk-action").trigger("click");
      expect(purge).toHaveBeenCalledExactlyOnceWith(
        new Set(["1"]),
        new Set(["media"]),
      );
      await bar.get(".f-explorer-bulk-action-clear").trigger("click");
      expect(service.hasSelection).toBe(false);
    });
  });

  describe("actions", () => {
    it("runs a file's action and a folder's, each from its own menu", async () => {
      const download = vi.fn();
      const rename = vi.fn();
      const { service } = makeExplorer(
        { actions: fakeEntryActions, folderActions: fakeEntryFolderActions },
        { actions: { download }, folderActions: { rename } },
      );
      await service.init();
      await service.expand("media");
      const wrapper = mountExplorer({ service });
      await row(wrapper, "logo.svg")
        .get('.f-explorer-node-actions button[aria-label="Actions"]')
        .trigger("click");
      await flushPromises();
      menuItem("Download")?.click();
      await flushPromises();
      expect(download).toHaveBeenCalledExactlyOnceWith(
        fakeTree.media?.files[0],
        ["media"],
      );
      await row(wrapper, "Raw")
        .get('.f-explorer-node-actions button[aria-label="Actions"]')
        .trigger("click");
      await flushPromises();
      menuItem("Rename")?.click();
      await flushPromises();
      expect(rename).toHaveBeenCalledExactlyOnceWith(
        fakeTree.media?.folders[0],
        ["media", "raw"],
      );
      // Neither menu opened or closed a folder on the way.
      expect(service.expanded).toEqual(["media"]);
    });

    it("gives a kind with no action no menu", async () => {
      const { service } = makeExplorer({ actions: fakeEntryActions });
      await service.init();
      const wrapper = mountExplorer({ service });
      expect(
        row(wrapper, "readme.md").find(".f-explorer-node-actions").exists(),
      ).toBe(true);
      expect(
        row(wrapper, "Media").find(".f-explorer-node-actions").exists(),
      ).toBe(false);
    });
  });

  it("takes passthrough for its parts", async () => {
    const { service } = makeExplorer();
    await service.init();
    const wrapper = mountExplorer({
      service,
      pt: {
        tree: { pt: { root: { dir: "rtl" } } },
        refresh: { label: "Reload" },
      },
    });
    expect(wrapper.get(".f-explorer-tree").attributes("dir")).toBe("rtl");
    expect(wrapper.find('button[aria-label="Reload"]').exists()).toBe(true);
    // The explorer's own marks on a row survive a consumer's tree `pt`.
    expect(row(wrapper, "Media").attributes("data-kind")).toBe("folder");
  });
});
