import type {
  PdfGroup,
  PdfTool,
  PdfToolGroup,
  PdfToolKind,
} from "../types/components/pdf";
import type { Host, Service } from "@zoobzio/pdf";

import {
  browserClock,
  browserPrinter,
  browserTextMeasurer,
  saveFile,
} from "@embedpdf/web";
import {
  PDF_ANNOTATIONS_LABEL,
  PDF_DOWNLOAD_LABEL,
  PDF_FITS,
  PDF_KIND_LABELS,
  PDF_MARKERS,
  PDF_NEXT_LABEL,
  PDF_OUTLINE_LABEL,
  PDF_POINTERS,
  PDF_PREVIOUS_LABEL,
  PDF_PRINT_LABEL,
  PDF_ROTATE_LABEL,
  PDF_TOOL_GROUPS,
  PDF_ZOOM_IN_LABEL,
  PDF_ZOOM_OUT_LABEL,
} from "../constants/pdf";

/**
 * What a browser lends a viewer: frames for its motion, the print dialog,
 * and the measuring of text. Hand it to the service as its `host`. Empty
 * where there is no window, so a service built on a server asks for
 * nothing the server lacks.
 */
export const pdfHost = (): Host => {
  if (typeof window === "undefined") return {};
  return {
    clock: browserClock(),
    printer: browserPrinter(),
    measurer: browserTextMeasurer(),
  };
};

/**
 * The zoom as a view reads it: a whole percentage.
 */
export const pdfPercent = (zoom: number): string =>
  `${Math.round(zoom * 100)}%`;

/**
 * Saves the document as a file of the visitor's, under `name`: the
 * document's bytes as the kernel gives them, not through the writer,
 * whose form is the consumer's and need not be a file. Nothing is saved
 * where the service would not save.
 */
export const pdfDownload = async <I, O>(
  service: Service<I, O>,
  name: string,
): Promise<boolean> => {
  const id = service.document;
  if (!id || !service.can.save()) return false;
  const bytes = await service.context.kernel.documents.download(id);
  saveFile(bytes, name, "application/pdf");
  return true;
};

/**
 * What the toolbar's tools are told that the service does not hold:
 * whether the outline's panel and the annotations' are open and how each
 * is opened and shut, and the name a download is saved under.
 */
export type PdfToolOptions = {
  outlined: boolean;
  outline: () => void;
  annotated: boolean;
  annotate: () => void;
  name: string;
};

/**
 * The toolbar of a service: one tool per command its feature set offers,
 * in a fixed order by group (the outline's panel and the annotations',
 * the pages, the zoom
 * with its fit modes, the rotation, the pointer's tools, then download
 * and print). Reads the service's state and `can`, so a computed over it
 * follows the document: a tool is `active` where its mode or tool is the
 * viewer's, and `disabled` where its command would not apply.
 */
export const pdfTools = <I, O>(
  service: Service<I, O>,
  options: PdfToolOptions,
): PdfTool[] => {
  const { can, config } = service;
  const ready = service.status === "ready";
  const tools: PdfTool[] = [];
  const tool = (
    key: string,
    label: string,
    kind: PdfToolKind,
    group: PdfToolGroup,
    on: boolean,
    enabled: boolean,
    run: () => unknown,
  ): void => {
    tools.push({
      key,
      label,
      kind,
      group,
      active: on,
      disabled: !enabled,
      run: () => {
        run();
      },
    });
  };

  if (config.outline !== false) {
    tool(
      "outline",
      PDF_OUTLINE_LABEL,
      "toggle",
      "panels",
      options.outlined,
      ready,
      options.outline,
    );
  }
  if (config.annotations !== false) {
    tool(
      "annotations",
      PDF_ANNOTATIONS_LABEL,
      "toggle",
      "panels",
      options.annotated,
      ready,
      options.annotate,
    );
  }
  tool(
    "previous",
    PDF_PREVIOUS_LABEL,
    "action",
    "pages",
    false,
    can.previous(),
    () => service.previous(),
  );
  tool("next", PDF_NEXT_LABEL, "action", "pages", false, can.next(), () =>
    service.next(),
  );
  tool(
    "zoomOut",
    PDF_ZOOM_OUT_LABEL,
    "action",
    "zoom",
    false,
    can.zoomOut(),
    () => service.zoomOut(),
  );
  tool("zoomIn", PDF_ZOOM_IN_LABEL, "action", "zoom", false, can.zoomIn(), () =>
    service.zoomIn(),
  );
  for (const [mode, label] of PDF_FITS) {
    tool(
      mode,
      label,
      "toggle",
      "zoom",
      ready && service.mode === mode,
      ready,
      () => service.scale(mode),
    );
  }
  tool("rotate", PDF_ROTATE_LABEL, "action", "view", false, ready, () =>
    service.rotate(),
  );
  for (const [name, label] of PDF_POINTERS) {
    tool(
      name,
      label,
      "toggle",
      "pointer",
      service.tool === name,
      can.use(name),
      () => service.use(name),
    );
  }
  if (config.save !== false) {
    tool(
      "download",
      PDF_DOWNLOAD_LABEL,
      "action",
      "document",
      false,
      can.save(),
      () => pdfDownload(service, options.name),
    );
  }
  if (config.print !== false) {
    tool(
      "print",
      PDF_PRINT_LABEL,
      "action",
      "document",
      false,
      can.print(),
      () => service.print(),
    );
  }
  return tools;
};

/**
 * The tools by group, in the toolbar's group order, keeping each group's
 * own order. A group with no tool is left out, so no separator stands
 * beside nothing.
 */
export const pdfGroups = (tools: PdfTool[]): PdfGroup[] =>
  PDF_TOOL_GROUPS.map((name) => ({
    name,
    tools: tools.filter((tool) => tool.group === name),
  })).filter((group) => group.tools.length > 0);

/**
 * The annotation tools of a service, as the annotations' panel offers
 * them: one toggle per tool of `PDF_MARKERS`, `active` while it is the
 * pointer's and `disabled` where the viewer cannot use it. Pressing one
 * makes it the pointer's tool; pressing the active one hands the pointer
 * back. None where annotations are off.
 */
export const pdfMarkers = <I, O>(service: Service<I, O>): PdfTool[] => {
  if (service.config.annotations === false) return [];
  return PDF_MARKERS.map(([key, label]) => {
    const active = service.tool === key;
    return {
      key,
      label,
      kind: "toggle",
      group: "annotations",
      active,
      disabled: !service.can.use(key),
      run: () => {
        service.use(active ? "pointer" : key);
      },
    };
  });
};

/**
 * The kind of an annotation as a view reads it: its label where the
 * viewer names the kind, the kind itself otherwise.
 */
export const pdfKind = (kind: string): string => PDF_KIND_LABELS[kind] ?? kind;
