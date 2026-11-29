import type {
  ActionDescriptor,
  ExplorerColumn,
  ExplorerFetchResult,
} from "@zoobzio/explorer";

export type FakeEntry = {
  id: number;
  name: string;
  size: number;
  modified: string;
};

export const fakeEntryColumns: ExplorerColumn<FakeEntry>[] = [
  { key: "name", label: "Name", type: "text", sortable: true },
  { key: "size", label: "Size", type: "filesize", sortable: true },
  { key: "modified", label: "Modified", type: "date" },
];

// Midday timestamps parse as local time, keeping formatted dates stable
// across the timezone the suite runs in.
const entry = (id: number, name: string, size: number): FakeEntry => ({
  id,
  name,
  size,
  modified: "2025-01-15T12:00:00",
});

/**
 * A small tree, keyed by folder id: what a fetch answers for each branch.
 */
export const fakeTree: Record<string, ExplorerFetchResult<FakeEntry>> = {
  "": {
    folders: [
      { key: "drafts", label: "Drafts" },
      { key: "media", label: "Media", count: 12, values: { size: 4096 } },
    ],
    files: [entry(1, "readme.md", 2048)],
  },
  drafts: { folders: [], files: [entry(2, "draft.md", 512)] },
  media: {
    folders: [{ key: "raw", label: "Raw" }],
    files: [entry(3, "logo.svg", 1024)],
  },
  "media/raw": { folders: [], files: [entry(4, "shot.raw", 1048576)] },
};

export const fakeEntryActions: Record<string, ActionDescriptor> = {
  download: { label: "Download" },
};

export const fakeEntryFolderActions: Record<string, ActionDescriptor> = {
  rename: { label: "Rename" },
};

export const fakeExplorerBulkActions: Record<string, ActionDescriptor> = {
  purge: { label: "Purge" },
};
