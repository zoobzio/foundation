import type {
  ActionDescriptor,
  Config,
  ExplorerColumn,
  ExplorerFetchResult,
} from "../src/types";

export type FakeFile = {
  id: number;
  name: string;
  size: number;
  modified: string;
};

export const fakeFileColumns: ExplorerColumn<FakeFile>[] = [
  { key: "name", label: "Name", type: "text", sortable: true },
  { key: "size", label: "Size", type: "filesize", sortable: true },
  { key: "modified", label: "Modified", type: "date" },
];

const file = (id: number, name: string): FakeFile => ({
  id,
  name,
  size: id * 512,
  modified: "2025-01-15T12:00:00",
});

/**
 * A small tree, keyed by folder id: what a fetch answers for each branch.
 * `media` holds `raw`, and a `drafts` of its own beside the root's.
 */
export const fakeTree: Record<string, ExplorerFetchResult<FakeFile>> = {
  "": {
    folders: [
      { key: "drafts", label: "Drafts" },
      { key: "media", label: "Media", count: 3, values: { size: 4096 } },
    ],
    files: [file(1, "readme.md"), file(2, "notes.md")],
  },
  drafts: { folders: [], files: [file(3, "draft.md")] },
  media: {
    folders: [
      { key: "drafts", label: "Drafts" },
      { key: "raw", label: "Raw" },
    ],
    files: [file(4, "logo.svg")],
  },
  "media/drafts": { folders: [], files: [file(5, "sketch.png")] },
  "media/raw": { folders: [], files: [file(6, "shot.raw"), file(7, "b.raw")] },
};

export const fakeFileActions: Record<string, ActionDescriptor> = {
  download: { label: "Download" },
};

export const fakeFolderActions: Record<string, ActionDescriptor> = {
  rename: { label: "Rename" },
};

export const fakeBulkActions: Record<string, ActionDescriptor> = {
  deleteSelected: { label: "Delete Selected" },
};

export const fakeConfig: Config<FakeFile> = {
  columns: fakeFileColumns,
  fileKey: "id",
};
