import type { FakeEntry } from "#test/data/explorer";
import type { ExplorerColumn } from "@zoobzio/explorer";

import { describe, expect, it, vi } from "vitest";
import {
  cellColumns,
  explorerSortItems,
  isNodeSelected,
  nodeValue,
  runNodeAction,
  toggleNode,
} from "../../src/utils/explorer";
import { makeExplorer } from "#test/mount/explorer";
import {
  fakeEntryActions,
  fakeEntryColumns,
  fakeEntryFolderActions,
  fakeTree,
} from "#test/data/explorer";

describe("explorerSortItems", () => {
  it("lists the sortable columns by their sort field, with what a layer added", () => {
    // A layer widens the column by declaration merging; here, by hand.
    const tagged: ExplorerColumn<FakeEntry> & { icon: string } = {
      key: "name",
      label: "Name",
      sortable: true,
      icon: "tag",
    };
    const { service } = makeExplorer({
      columns: [
        tagged,
        { key: "size", label: "Size", sortable: true, sortKey: "bytes" },
        { key: "modified", label: "Modified" },
      ],
    });
    expect(explorerSortItems(service)).toEqual([
      { key: "name", label: "Name", icon: "tag" },
      { key: "bytes", label: "Size" },
    ]);
  });
});

describe("cellColumns", () => {
  it("leaves out the column a file is labelled by", () => {
    expect(cellColumns(makeExplorer().service).map((c) => c.key)).toEqual([
      "size",
      "modified",
    ]);
    expect(
      cellColumns(makeExplorer({ fileLabel: "id" }).service).map((c) => c.key),
    ).toEqual(["name", "size", "modified"]);
  });
});

describe("nodes", () => {
  const setup = async () => {
    const download = vi.fn();
    const rename = vi.fn();
    const made = makeExplorer(
      { actions: fakeEntryActions, folderActions: fakeEntryFolderActions },
      { actions: { download }, folderActions: { rename } },
    );
    await made.service.init();
    const [, media, file] = made.service.nodes;
    if (!media || !file) throw new Error("missing fixture node");
    return { ...made, media, file, download, rename };
  };
  const size = fakeEntryColumns[1]!;
  const modified = fakeEntryColumns[2]!;

  it("reads a file's value from its row and a folder's from its values", async () => {
    const { media, file } = await setup();
    expect(nodeValue(file, size)).toBe(2048);
    expect(nodeValue(media, size)).toBe(4096);
    expect(nodeValue(media, modified)).toBeUndefined();
  });

  it("selects a file by key and a folder by id", async () => {
    const { service, media, file } = await setup();
    toggleNode(service, file);
    toggleNode(service, media);
    expect([...service.selected]).toEqual(["1"]);
    expect([...service.selectedFolders]).toEqual(["media"]);
    expect(isNodeSelected(service, file)).toBe(true);
    expect(isNodeSelected(service, media)).toBe(true);
    toggleNode(service, file);
    expect(isNodeSelected(service, file)).toBe(false);
  });

  it("runs a node's action where it stands", async () => {
    const { service, media, file, download, rename } = await setup();
    runNodeAction(service, file, "download");
    runNodeAction(service, media, "rename");
    expect(download).toHaveBeenCalledExactlyOnceWith(
      fakeTree[""]?.files[0],
      [],
    );
    expect(rename).toHaveBeenCalledExactlyOnceWith(fakeTree[""]?.folders[1], [
      "media",
    ]);
  });
});
