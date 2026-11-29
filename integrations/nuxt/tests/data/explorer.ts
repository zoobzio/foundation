import type { ExplorerColumn, ExplorerFetchResult } from "@zoobzio/explorer";

export type FakeEntry = {
  id: number;
  name: string;
  size: number;
  url: string;
};

export const fakeEntryColumns: ExplorerColumn<FakeEntry>[] = [
  { key: "name", label: "Name", type: "text", sortable: true },
  { key: "size", label: "Size", type: "filesize", sortable: true },
  { key: "url", label: "URL", type: "url" },
];

const entry = (id: number, name: string): FakeEntry => ({
  id,
  name,
  size: id * 1024,
  url: `https://cdn.example/${name}`,
});

/**
 * A small tree, keyed by folder id: what a fetch answers for each branch.
 */
export const fakeTree: Record<string, ExplorerFetchResult<FakeEntry>> = {
  "": {
    folders: [
      { key: "archive", label: "Archive" },
      { key: "media", label: "Media", count: 12 },
    ],
    files: [entry(1, "readme.md")],
  },
  archive: { folders: [], files: [] },
  media: { folders: [], files: [entry(2, "logo.svg"), entry(3, "hero.png")] },
};
