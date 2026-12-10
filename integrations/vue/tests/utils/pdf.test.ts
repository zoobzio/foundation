import { afterAll, afterEach, describe, expect, it } from "vitest";
import {
  pdfGroups,
  pdfHost,
  pdfKind,
  pdfMarkers,
  pdfPercent,
  pdfTools,
} from "../../src/utils/pdf";
import { makePdf } from "#test/mount/pdf";
import { box, makeEngine, pdf } from "#test/data/pdf";

const engine = makeEngine();
const made: ReturnType<typeof makePdf>["service"][] = [];

const make = (
  ...args: Parameters<typeof makePdf> extends [unknown, ...infer R] ? R : never
) => {
  const result = makePdf(engine, ...args);
  made.push(result.service);
  return result;
};

afterEach(async () => {
  await Promise.all(made.splice(0).map((service) => service.destroy()));
});

afterAll(async () => {
  await engine.destroy();
});

const options = {
  outlined: false,
  outline: () => {},
  annotated: false,
  annotate: () => {},
  name: "a.pdf",
};

describe("pdfHost", () => {
  it("lends a browser's clock, printer, and measurer", () => {
    const host = pdfHost();
    expect(host.clock).toBeDefined();
    expect(host.printer).toBeDefined();
    expect(host.measurer).toBeDefined();
  });
});

describe("pdfPercent", () => {
  it("reads the zoom as a whole percentage", () => {
    expect(pdfPercent(1)).toBe("100%");
    expect(pdfPercent(0.9215)).toBe("92%");
    expect(pdfPercent(2.5)).toBe("250%");
  });
});

describe("pdfTools", () => {
  it("offers every tool of the feature set, in group order", () => {
    const { service } = make();
    const tools = pdfTools(service, options);
    expect(tools.map((tool) => tool.key)).toEqual([
      "outline",
      "annotations",
      "previous",
      "next",
      "zoomOut",
      "zoomIn",
      "fit-width",
      "fit-page",
      "rotate",
      "pointer",
      "pan",
      "download",
      "print",
    ]);
    expect(pdfGroups(tools).map((group) => group.name)).toEqual([
      "panels",
      "pages",
      "zoom",
      "view",
      "pointer",
      "document",
    ]);
  });

  it("leaves out the tools of a feature that is off", () => {
    const { service } = make({
      outline: false,
      annotations: false,
      save: false,
      print: false,
    });
    const tools = pdfTools(service, options);
    const keys = tools.map((tool) => tool.key);
    expect(keys).not.toContain("outline");
    expect(keys).not.toContain("annotations");
    expect(keys).not.toContain("download");
    expect(keys).not.toContain("print");
    expect(pdfGroups(tools).map((group) => group.name)).toEqual([
      "pages",
      "zoom",
      "view",
      "pointer",
    ]);
  });

  it("every tool is disabled with no document", () => {
    const { service } = make();
    expect(pdfTools(service, options).every((tool) => tool.disabled)).toBe(
      true,
    );
  });

  it("follows the document: what applies is enabled, what is on is active", async () => {
    const { service } = make();
    await service.load(pdf(3));
    service.resize(box);
    const by = () =>
      Object.fromEntries(
        pdfTools(service, options).map((tool) => [tool.key, tool]),
      );
    expect(by().previous?.disabled).toBe(true);
    expect(by().next?.disabled).toBe(false);
    expect(by().pointer?.active).toBe(true);
    expect(by().pan?.active).toBe(false);
    expect(by().download?.disabled).toBe(false);
    // No printer was lent.
    expect(by().print?.disabled).toBe(true);

    by().next?.run();
    expect(service.page).toBe(2);
    by()["fit-width"]?.run();
    expect(by()["fit-width"]?.active).toBe(true);
    expect(by()["fit-page"]?.active).toBe(false);
    by().pan?.run();
    expect(by().pan?.active).toBe(true);
    by().rotate?.run();
    expect(service.rotation).toBe(90);
    service.scale(1);
    by().zoomIn?.run();
    expect(service.zoom).toBeGreaterThan(1);
    by().zoomOut?.run();
    by().previous?.run();
    expect(service.page).toBe(1);
  });

  it("the outline's tool reports the panel and runs its toggle", async () => {
    const { service } = make();
    await service.load(pdf(1));
    let toggled = 0;
    const [tool] = pdfTools(service, {
      ...options,
      outlined: true,
      outline: () => {
        toggled += 1;
      },
    });
    expect(tool).toMatchObject({
      key: "outline",
      kind: "toggle",
      active: true,
    });
    tool?.run();
    expect(toggled).toBe(1);
  });
});

describe("the annotations' tools", () => {
  it("the panel's tool reports the panel and runs its toggle", async () => {
    const { service } = make();
    await service.load(pdf(1));
    let toggled = 0;
    const tool = pdfTools(service, {
      ...options,
      annotated: true,
      annotate: () => {
        toggled += 1;
      },
    }).find((entry) => entry.key === "annotations");
    expect(tool).toMatchObject({
      kind: "toggle",
      group: "panels",
      active: true,
      disabled: false,
    });
    tool?.run();
    expect(toggled).toBe(1);
  });

  it("offers each marker, disabled with no document", () => {
    const { service } = make();
    const markers = pdfMarkers(service);
    expect(markers.map((tool) => tool.key)).toEqual([
      "highlight",
      "underline",
      "strikeout",
      "squiggly",
      "ink",
      "free-text",
      "note",
      "square",
      "circle",
      "line",
    ]);
    expect(markers.every((tool) => tool.disabled)).toBe(true);
    expect(markers.every((tool) => tool.group === "annotations")).toBe(true);
  });

  it("a marker takes the pointer, and hands it back when pressed again", async () => {
    const { service } = make();
    await service.load(pdf(1));
    const ink = () => pdfMarkers(service).find((tool) => tool.key === "ink");
    expect(ink()).toMatchObject({ active: false, disabled: false });
    ink()?.run();
    expect(service.tool).toBe("ink");
    expect(ink()?.active).toBe(true);
    ink()?.run();
    expect(service.tool).toBe("pointer");
  });

  it("offers no marker where annotations are off", () => {
    const { service } = make({ annotations: false });
    expect(pdfMarkers(service)).toEqual([]);
  });

  it("reads a kind by its label, or as it is", () => {
    expect(pdfKind("text")).toBe("Note");
    expect(pdfKind("free-text")).toBe("Text");
    expect(pdfKind("stamp")).toBe("stamp");
  });
});
