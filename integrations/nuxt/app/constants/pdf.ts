import type { IconAlias } from "../types/icon";
import type { AppMessage } from "../types/text";

/**
 * The icon of each tool of the PDF viewer, by the tool's key. The viewer
 * wrapper draws these as each button's content, in place of the label
 * text.
 */
export const PDF_TOOL_ICONS: Readonly<Record<string, IconAlias>> = {
  outline: "outline",
  previous: "prev",
  next: "next",
  zoomOut: "zoom-out",
  zoomIn: "zoom-in",
  "fit-width": "fit-width",
  "fit-page": "fit-page",
  rotate: "rotate",
  pointer: "pointer",
  pan: "pan",
  download: "download",
  print: "print",
};

/**
 * The message of each tool's label, by the tool's key. A tool the layer
 * does not name — one an app adds — has none, and its own label stands.
 */
export const PDF_TOOL_TEXT: Readonly<Record<string, AppMessage>> = {
  outline: "pdf.outline",
  previous: "pdf.previous",
  next: "pdf.next",
  zoomOut: "pdf.zoomOut",
  zoomIn: "pdf.zoomIn",
  "fit-width": "pdf.fitWidth",
  "fit-page": "pdf.fitPage",
  rotate: "pdf.rotate",
  pointer: "pdf.pointer",
  pan: "pdf.pan",
  download: "pdf.download",
  print: "pdf.print",
};

/** The icon of each of the search's two buttons, by direction. */
export const PDF_HIT_ICONS: Readonly<Record<string, IconAlias>> = {
  previous: "prev",
  next: "next",
};

/** The message of each of the search's two buttons, by direction. */
export const PDF_HIT_TEXT: Readonly<Record<string, AppMessage>> = {
  previous: "pdf.previousHit",
  next: "pdf.nextHit",
};
