import type { IconAlias } from "../types/icon";
import type { AppMessage } from "../types/text";

/**
 * The icon of each tool of the PDF viewer, by the tool's key: the
 * toolbar's, and the annotation tools of the annotations' panel. The
 * viewer wrapper draws these as each button's content, in place of the
 * label text.
 */
export const PDF_TOOL_ICONS: Readonly<Record<string, IconAlias>> = {
  outline: "outline",
  annotations: "annotate",
  highlight: "highlight",
  underline: "underline",
  strikeout: "strike",
  squiggly: "squiggly",
  ink: "draw",
  "free-text": "text-box",
  note: "note",
  square: "square",
  circle: "circle",
  line: "line",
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
  annotations: "pdf.annotations",
  highlight: "pdf.highlight",
  underline: "pdf.underline",
  strikeout: "pdf.strikeout",
  squiggly: "pdf.squiggly",
  ink: "pdf.ink",
  "free-text": "pdf.freeText",
  note: "pdf.note",
  square: "pdf.square",
  circle: "pdf.circle",
  line: "pdf.line",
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

/**
 * The message of each kind of annotation, by the kind as the document
 * names it. A kind the layer does not name reads as it is.
 */
export const PDF_KIND_TEXT: Readonly<Record<string, AppMessage>> = {
  highlight: "pdf.highlight",
  underline: "pdf.underline",
  strikeout: "pdf.strikeout",
  squiggly: "pdf.squiggly",
  ink: "pdf.drawing",
  "free-text": "pdf.freeText",
  text: "pdf.note",
  square: "pdf.square",
  circle: "pdf.circle",
  line: "pdf.line",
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
