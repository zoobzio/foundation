import type { PdfEmits, PdfToolGroup } from "../types/components/pdf";

/** The service events the viewer relays as emits. Each is a declared emit. */
export const PDF_EVENTS = [
  "loaded",
  "failed",
  "closed",
] as const satisfies readonly (keyof PdfEmits)[];

/** The groups of the toolbar, in the order they render. */
export const PDF_TOOL_GROUPS: readonly PdfToolGroup[] = [
  "panels",
  "pages",
  "zoom",
  "view",
  "pointer",
  "document",
];

/** The fit modes the toolbar offers, in order, each with its label. */
export const PDF_FITS: readonly (readonly [
  mode: "fit-width" | "fit-page",
  label: string,
])[] = [
  ["fit-width", "Fit width"],
  ["fit-page", "Fit page"],
];

/** The pointer's tools the toolbar offers, in order, each with its label. */
export const PDF_POINTERS: readonly (readonly [tool: string, label: string])[] =
  [
    ["pointer", "Select"],
    ["pan", "Pan"],
  ];

/**
 * The annotation tools the panel offers, in order, each with its label:
 * the four marks over selected text, the pen, the text box, the note, and
 * the three shapes.
 */
export const PDF_MARKERS: readonly (readonly [tool: string, label: string])[] =
  [
    ["highlight", "Highlight"],
    ["underline", "Underline"],
    ["strikeout", "Strikethrough"],
    ["squiggly", "Squiggly"],
    ["ink", "Draw"],
    ["free-text", "Text"],
    ["note", "Note"],
    ["square", "Rectangle"],
    ["circle", "Ellipse"],
    ["line", "Line"],
  ];

/**
 * The label of each kind of annotation the panel's tools make, by the
 * kind as the document names it. A kind not named here reads as it is.
 */
export const PDF_KIND_LABELS: Readonly<Record<string, string>> = {
  highlight: "Highlight",
  underline: "Underline",
  strikeout: "Strikethrough",
  squiggly: "Squiggly",
  ink: "Drawing",
  "free-text": "Text",
  text: "Note",
  square: "Rectangle",
  circle: "Ellipse",
  line: "Line",
};

/** The file name a download is saved under when the viewer is given none. */
export const PDF_FILE_NAME = "document.pdf";

export const PDF_OUTLINE_LABEL = "Outline";
export const PDF_ANNOTATIONS_LABEL = "Annotations";
export const PDF_PREVIOUS_LABEL = "Previous page";
export const PDF_NEXT_LABEL = "Next page";
export const PDF_ZOOM_OUT_LABEL = "Zoom out";
export const PDF_ZOOM_IN_LABEL = "Zoom in";
export const PDF_ROTATE_LABEL = "Rotate";
export const PDF_DOWNLOAD_LABEL = "Download";
export const PDF_PRINT_LABEL = "Print";

/** The accessible names of the page's input and the search's. */
export const PDF_PAGE_LABEL = "Page";
export const PDF_SEARCH_LABEL = "Search";

/** The buttons of the search: the hit before, the hit after. */
export const PDF_PREVIOUS_HIT_LABEL = "Previous";
export const PDF_NEXT_HIT_LABEL = "Next";

/** The buttons of a row of the outline that has rows under it. */
export const PDF_EXPAND_LABEL = "Expand";
export const PDF_COLLAPSE_LABEL = "Collapse";

/** What stands in for the pages, by status. */
export const PDF_IDLE_LABEL = "No document";
export const PDF_LOADING_LABEL = "Loading…";
export const PDF_ERROR_LABEL = "The document could not be opened";

/** The form of a locked document: its field and its button. */
export const PDF_PASSWORD_LABEL = "Password";
export const PDF_UNLOCK_LABEL = "Unlock";

/** The annotations' panel: its empty state, a row's text field, and its delete. */
export const PDF_NO_ANNOTATIONS_LABEL = "No annotations";
export const PDF_COMMENT_LABEL = "Comment";
export const PDF_ERASE_LABEL = "Delete";
