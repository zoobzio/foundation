import type { Search, StateKey } from "./types";

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const PDF_STATE_FIELDS: Record<StateKey, null> = {
  status: null,
  error: null,
  revision: null,
  pages: null,
  page: null,
  zoom: null,
  mode: null,
  rotation: null,
  tool: null,
  selected: null,
  search: null,
  outline: null,
  annotations: null,
};

/** The search of a viewer that was asked nothing. */
export const PDF_NO_SEARCH: Search = {
  query: "",
  status: "idle",
  hits: 0,
  hit: 0,
};

/** The tool that selects text and follows links. */
export const PDF_POINTER_TOOL = "pointer";

/** The tool that drags the view. */
export const PDF_PAN_TOOL = "pan";

/**
 * The kinds of annotation the viewer does not list: a link and a form's
 * field are the document's own, and a popup is the window of another.
 */
export const PDF_UNLISTED_KINDS: readonly string[] = [
  "link",
  "widget",
  "popup",
];

/** The code of a failure that is not EmbedPDF's own. */
export const PDF_UNKNOWN_FAILURE = "unknown";
