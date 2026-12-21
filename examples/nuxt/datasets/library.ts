// The church's shared files again, as a browser reads them: this file
// runs as the app is built, never in a browser. It is the files of
// `assets`, their folders, and their columns, built into a file of its
// own for the browser blocks that name `library`: a folder at a time,
// with a search a visitor carries down the folders they open.
import { defineBrowserDataset } from "@zoobzio/browser";
import assets from "./assets";

export default defineBrowserDataset({
  load: assets.load,
  path: assets.path,
  fileKey: assets.fileKey,
  columns: assets.columns,
  ...(assets.folders && { folders: assets.folders }),
  rootLabel: "Library",
});
