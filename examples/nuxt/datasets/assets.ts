// The church's shared files, as a dataset: this file runs as the app is
// built, never in a browser. Its `load` is where an app asks its own API;
// here it makes the files up, dated back from the day of the build. What
// it answers is built into a file the app serves, and every block that
// names `assets` reads that one file: an explorer a branch at a time,
// and a browser a folder at a time. The tree, the search, and the sort
// are answered in the visitor's browser.
import { defineDirectoryDataset } from "@zoobzio/dataset";

/** A file of the archive, as the backend serves one. */
type Asset = {
  id: string;
  name: string;
  kind: string;
  size: number;
  modified: string;
  folder: string;
};

const DAY = 86_400_000;

/** Where the files are, each folder with what it holds. */
const FOLDERS: [folder: string, kind: string, names: string[]][] = [
  ["", "Document", ["Welcome.pdf", "Calendar.pdf"]],
  ["bulletins", "Document", ["Advent.pdf", "Lent.pdf", "Easter.pdf"]],
  ["bulletins/archive", "Document", ["2024.pdf", "2025.pdf"]],
  ["media", "Image", ["Logo.svg", "Banner.jpg"]],
  ["media/photos", "Image", ["Picnic.jpg", "Choir.jpg", "Baptism.jpg"]],
  ["media/photos/easter", "Image", ["Sunrise.jpg", "Brunch.jpg"]],
  ["media/audio", "Audio", ["Anthem.mp3", "Sermon.mp3"]],
  ["minutes", "Document", ["January.docx", "February.docx", "March.docx"]],
];

const started = Date.now();

export default defineDirectoryDataset<Asset>({
  load: () =>
    FOLDERS.flatMap(([folder, kind, names], at) =>
      names.map((name, index) => ({
        id: `${folder || "root"}/${name}`,
        name,
        kind,
        size: 48_000 * (at + 1) * (index + 2),
        modified: new Date(started - (at * 9 + index * 4) * DAY).toISOString(),
        folder,
      })),
    ),
  path: (asset) => asset.folder,
  key: "id",
  label: "name",
  columns: [
    { key: "name", label: "Name", sortable: true },
    { key: "kind", label: "Kind", type: "enum" },
    {
      key: "size",
      label: "Size",
      type: "filesize",
      sortable: true,
      operators: ["over", "under"],
      defaultOperator: "over",
    },
    {
      key: "modified",
      label: "Modified",
      type: "datetime",
      sortable: true,
      operators: ["on", "before", "after"],
    },
  ],
  folders: {
    bulletins: { label: "Bulletins" },
    "bulletins/archive": { label: "Archive" },
    media: { label: "Media" },
    "media/photos": { label: "Photos" },
    "media/photos/easter": { label: "Easter" },
    "media/audio": { label: "Audio" },
    minutes: { label: "Minutes" },
  },
});
