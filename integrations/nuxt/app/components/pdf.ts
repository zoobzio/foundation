// The vue PDF viewer as an icon toolbar: each tool draws its icon in place
// of its label, and the label, in the visitor's locale, stays the button's
// accessible name and its tooltip. A tool the layer has no icon for keeps
// its label as text. The page's input, the search, the outline's rows, the
// annotations' panel, the notices that stand in for the pages, and the form
// of a locked document read theirs in the visitor's locale too.
import type {
  PdfPassthrough,
  PdfTool,
} from "@zoobzio/vue/types/components/pdf";
import type { VNode } from "vue";

import Core from "@zoobzio/vue/components/pdf.vue";

import { h } from "vue";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { icon, iconOf } from "./icon";
import { text, textIn, textSlot } from "./text";
import {
  PDF_HIT_ICONS,
  PDF_HIT_TEXT,
  PDF_KIND_TEXT,
  PDF_TOOL_ICONS,
  PDF_TOOL_TEXT,
} from "../constants/pdf";

/**
 * The label of a tool as the visitor reads it: the contract's message for
 * a tool the layer names, the tool's own label otherwise.
 */
const labelOf = (tool: PdfTool): string =>
  text(PDF_TOOL_TEXT[tool.key] ?? tool.label);

/** What stands in for the pages: one message, in the viewer's own element. */
const notice = (
  settings: PdfPassthrough,
  message: "pdf.idle" | "pdf.loading" | "pdf.error",
  code?: string,
): VNode[] => [
  h(
    "p",
    { class: "f-p f-data-pdf-notice", "data-code": code, ...settings.notice },
    text(message),
  ),
];

export default wrap(Core, {
  pt: (pt) =>
    layer<PdfPassthrough>(pt, {
      tool: (tool) => {
        const label = labelOf(tool);
        return { label, title: label };
      },
      page: { "aria-label": text("pdf.page") },
      query: {
        "aria-label": text("pdf.search"),
        placeholder: text("pdf.search"),
      },
      hit: (direction) => {
        const label = text(PDF_HIT_TEXT[direction] ?? direction);
        return { "aria-label": label, title: label };
      },
      twist: (entry) => ({
        "aria-label": text(entry.open ? "pdf.collapse" : "pdf.expand"),
      }),
      marker: (tool) => {
        const label = labelOf(tool);
        return { label, title: label };
      },
      comment: () => {
        const label = text("pdf.comment");
        return { "aria-label": label, placeholder: label };
      },
      erase: () => {
        const label = text("pdf.erase");
        return { "aria-label": label, title: label };
      },
    }),
  slots: {
    toolLabel: ({ tool }) => {
      const name = PDF_TOOL_ICONS[tool.key];
      return name
        ? iconOf(name)
        : textSlot(PDF_TOOL_TEXT[tool.key] ?? tool.label);
    },
    hitLabel: ({ direction }) => iconOf(PDF_HIT_ICONS[direction]),
    twistLabel: ({ entry }) => [icon(entry.open ? "expand" : "next")],
    markerLabel: ({ tool }) => {
      const name = PDF_TOOL_ICONS[tool.key];
      return name
        ? iconOf(name)
        : textSlot(PDF_TOOL_TEXT[tool.key] ?? tool.label);
    },
    empty: ({ settings }) => [
      h(
        "p",
        { class: "f-p f-data-pdf-empty", ...settings.empty },
        text("pdf.noAnnotations"),
      ),
    ],
    annotation: ({ annotation }) => [
      h(
        "span",
        { class: "f-span f-data-pdf-kind" },
        text(PDF_KIND_TEXT[annotation.kind] ?? annotation.kind),
      ),
      h(
        "span",
        { class: "f-span f-data-pdf-where" },
        text("pdf.where", { page: annotation.page }),
      ),
    ],
    eraseLabel: () => [icon("remove")],
    idle: ({ settings }) => notice(settings, "pdf.idle"),
    loading: ({ settings }) => notice(settings, "pdf.loading"),
    error: ({ settings, pdf }) =>
      notice(settings, "pdf.error", pdf.error?.code),
    passwordLabel: () => textIn("span", "f-span", "pdf.password"),
    unlockLabel: () => textIn("span", "f-span", "pdf.unlock"),
  },
});
