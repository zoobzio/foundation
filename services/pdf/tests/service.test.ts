// Constructor-injected seams over the real engine — a plain state
// container, vi.fn() reader and writer, and vi.fn() listeners. PDFium runs
// in this process, so every test opens a real document, written by hand in
// `data.ts`, and asserts both the new state and the side-channel contracts
// (seam calls, events).
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { definePlugin, createCapabilityToken } from "@embedpdf/core";
import { AnnotationToken } from "@embedpdf/plugin-annotation";
import { PdfService } from "../src/service";
import { createPdfState } from "../src/state";
import type {
  Actions,
  Bytes,
  Change,
  Config,
  Options,
  State,
} from "../src/types";
import { box, fakeConfig, makeEngine, passthrough, pdf } from "./data";

const engine = makeEngine();
const services: PdfService<Bytes, Bytes>[] = [];

afterEach(async () => {
  await Promise.all(services.splice(0).map((service) => service.destroy()));
});

afterAll(async () => {
  await engine.destroy();
});

const makeService = (
  overrides: {
    state?: State;
    actions?: Partial<Actions<Bytes, Bytes>>;
    config?: Config;
    options?: Options;
  } = {},
) => {
  const config = overrides.config ?? fakeConfig;
  const state = overrides.state ?? createPdfState();
  const read = vi.fn(passthrough.read);
  const write = vi.fn(passthrough.write);
  const actions: Actions<Bytes, Bytes> = {
    read,
    write,
    engine,
    // Motion lands at once, so a page asked for is the page read back.
    stage: { scrollBehavior: "instant" },
    ...overrides.actions,
  };
  const service = new PdfService<Bytes, Bytes>(
    "test-pdf",
    config,
    state,
    actions,
    overrides.options,
  );
  services.push(service);
  const loaded = vi.fn();
  const failed = vi.fn();
  const closed = vi.fn();
  const change = vi.fn<(change: Change) => void>();
  service.on("loaded", loaded);
  service.on("failed", failed);
  service.on("closed", closed);
  service.on("change", change);
  return { service, state, read, write, loaded, failed, closed, change };
};

/** A service with a document of `count` pages shown in the test box. */
const makeLoaded = async (
  count = 4,
  overrides: Parameters<typeof makeService>[0] = {},
) => {
  const made = makeService(overrides);
  await made.service.load(pdf(count));
  made.service.resize(box);
  made.change.mockClear();
  return made;
};

/** The fields a spy saw written, in order. */
const fields = (change: ReturnType<typeof makeService>["change"]) =>
  change.mock.calls.map(([written]) => written.field);

describe("config", () => {
  it("exposes the id and a frozen config", () => {
    const { service } = makeService({ config: { search: false } });
    expect(service.id).toBe("test-pdf");
    expect(service.config).toEqual({ search: false });
    expect(Object.isFrozen(service.config)).toBe(true);
  });

  it("is not extensible, so a reactive proxy leaves it raw", () => {
    const { service } = makeService();
    expect(Object.isExtensible(service)).toBe(false);
  });

  it("exposes the kernel and the plugins as the context", () => {
    const { service } = makeService();
    expect(service.context.kernel.getStatus()).toBe("created");
    expect(service.context.plugins.map((plugin) => plugin.id)).toEqual([
      "stage",
      "render",
      "interaction",
      "selection",
      "search",
      "link",
      "outline",
      "annotation",
    ]);
  });

  it("the consumer's plugins come after the feature set's", () => {
    const token = createCapabilityToken<{ hello(): string }>("hello");
    const hello = definePlugin({
      id: "hello",
      token,
      scope: "workspace",
      create: () => ({ api: { hello: () => "hi" } }),
    });
    const { service } = makeService({ actions: { plugins: [hello] } });
    expect(service.context.plugins.at(-1)).toBe(hello);
    expect(service.context.kernel.capability(token).hello()).toBe("hi");
  });

  it("starts idle, and the kernel is not started until a load", () => {
    const { service, state } = makeService();
    expect(state).toEqual(createPdfState());
    expect(service.document).toBeNull();
    expect(service.context.kernel.getStatus()).toBe("created");
  });
});

describe("load", () => {
  it("opens the source through the reader and shows the document", async () => {
    const { service, state, read, loaded } = makeService();
    const file = pdf(4);
    await expect(service.load(file)).resolves.toBe(true);
    expect(read).toHaveBeenCalledWith(file, service.context);
    expect(state).toMatchObject({
      status: "ready",
      error: null,
      revision: 1,
      pages: 4,
      page: 1,
      rotation: 0,
      tool: "pointer",
    });
    expect(service.document).not.toBeNull();
    expect(loaded).toHaveBeenCalledWith({
      id: "test-pdf",
      revision: 1,
      pages: 4,
    });
  });

  it("is loading while the document opens", async () => {
    const { service, state } = makeService();
    const pending = service.load(pdf(2));
    expect(state.status).toBe("loading");
    await pending;
    expect(state.status).toBe("ready");
  });

  it("replaces the open document, and the kernel holds one", async () => {
    const { service, state, loaded } = await makeLoaded(4);
    service.go(3);
    await service.load(pdf(2));
    expect(state).toMatchObject({ revision: 2, pages: 2, page: 1 });
    expect(service.context.kernel.documents.getCount()).toBe(1);
    expect(loaded).toHaveBeenCalledTimes(2);
  });

  it("the last load asked for is the one that shows", async () => {
    const { service, state, loaded } = makeService();
    const [first, second] = await Promise.all([
      service.load(pdf(2)),
      service.load(pdf(3)),
    ]);
    expect([first, second]).toEqual([false, true]);
    expect(state.pages).toBe(3);
    expect(state.revision).toBe(1);
    expect(loaded).toHaveBeenCalledTimes(1);
    expect(service.context.kernel.documents.getCount()).toBe(1);
  });

  it("a file that is no PDF fails into the state, and does not reject", async () => {
    const { service, state, failed, loaded } = makeService();
    await expect(service.load(new Uint8Array([1, 2, 3]))).resolves.toBe(false);
    expect(state.status).toBe("error");
    expect(state.error?.code).toEqual(expect.any(String));
    expect(state.error?.message).toEqual(expect.any(String));
    expect(failed).toHaveBeenCalledWith({
      id: "test-pdf",
      error: state.error,
    });
    expect(loaded).not.toHaveBeenCalled();
    expect(service.document).toBeNull();
    expect(service.context.kernel.documents.getCount()).toBe(0);
  });

  it("a failed load takes the document that was open with it", async () => {
    const { service, state } = await makeLoaded(4);
    await service.load(new Uint8Array([1, 2, 3]));
    expect(state).toMatchObject({ status: "error", pages: 0, page: 0 });
    expect(state.revision).toBe(1);
  });

  it("a load after a failure clears the error", async () => {
    const { service, state } = makeService();
    await service.load(new Uint8Array([1, 2, 3]));
    await service.load(pdf(1));
    expect(state).toMatchObject({ status: "ready", error: null, pages: 1 });
  });

  it("the reader's own throw reaches the caller, and nothing is asked", async () => {
    const { service, state } = makeService({
      actions: {
        read: () => {
          throw new Error("unreadable");
        },
      },
    });
    await expect(service.load(pdf(1))).rejects.toThrow("unreadable");
    expect(state.status).toBe("idle");
  });
});

describe("close", () => {
  it("closes the document and rests idle, keeping the revision", async () => {
    const { service, state, closed } = await makeLoaded(4);
    await service.close();
    expect(state).toEqual({ ...createPdfState(), revision: 1 });
    expect(service.document).toBeNull();
    expect(service.context.kernel.documents.getCount()).toBe(0);
    expect(closed).toHaveBeenCalledWith({ id: "test-pdf" });
  });

  it("says nothing with no document to close", async () => {
    const { service, closed } = makeService();
    await service.close();
    expect(closed).not.toHaveBeenCalled();
  });

  it("overtakes a load that is out", async () => {
    const { service, state, loaded } = makeService();
    const pending = service.load(pdf(2));
    await service.close();
    await expect(pending).resolves.toBe(false);
    expect(state.status).toBe("idle");
    expect(loaded).not.toHaveBeenCalled();
    expect(service.context.kernel.documents.getCount()).toBe(0);
  });
});

describe("save and print", () => {
  it("saves the document's bytes through the writer", async () => {
    const { service, write } = await makeLoaded(2);
    const saved = await service.save();
    expect(new TextDecoder().decode(saved.slice(0, 5))).toBe("%PDF-");
    expect(write).toHaveBeenCalledWith(saved, service.context);
    expect(service.can.save()).toBe(true);
  });

  it("the writer decides the form", async () => {
    const made = makeService();
    const service = new PdfService<Bytes, number>(
      "sized",
      {},
      createPdfState(),
      {
        read: passthrough.read,
        write: (document) => document.length,
        engine,
      },
    );
    await service.load(pdf(1));
    await expect(service.save()).resolves.toBeGreaterThan(0);
    await service.destroy();
    expect(made.service.can.save()).toBe(false);
  });

  it("rejects with no document, and where saving is off", async () => {
    const idle = makeService();
    await expect(idle.service.save()).rejects.toThrow("no document to save");
    const off = await makeLoaded(1, { config: { save: false } });
    expect(off.service.can.save()).toBe(false);
    await expect(off.service.save()).rejects.toThrow("no document to save");
  });

  it("does not print with no printer lent", async () => {
    const { service } = await makeLoaded(1);
    expect(service.can.print()).toBe(false);
    await expect(service.print()).resolves.toBe(false);
  });

  it("prints through the host's printer, unless printing is off", async () => {
    const print = vi.fn(async () => {});
    const printer = {
      stage: vi.fn(async () => ({ print, destroy: () => {} })),
    };
    const on = await makeLoaded(1, { actions: { host: { printer } } });
    expect(on.service.can.print()).toBe(true);
    await expect(on.service.print()).resolves.toBe(true);
    expect(printer.stage).toHaveBeenCalledTimes(1);

    const off = await makeLoaded(1, {
      config: { print: false },
      actions: { host: { printer } },
    });
    expect(off.service.can.print()).toBe(false);
    await expect(off.service.print()).resolves.toBe(false);
    expect(printer.stage).toHaveBeenCalledTimes(1);
  });
});

describe("unlock", () => {
  it("is refused where the document is not locked", async () => {
    const idle = makeService();
    await expect(idle.service.unlock("secret")).resolves.toBe(false);
    const { service } = await makeLoaded(1);
    await expect(service.unlock("secret")).resolves.toBe(false);
  });
});

describe("pages", () => {
  it("goes to a page, counted from one", async () => {
    const { service, state, change } = await makeLoaded(4);
    expect(service.go(3)).toBe(true);
    expect(state.page).toBe(3);
    expect(fields(change)).toContain("page");
  });

  it("refuses a page the document does not have", async () => {
    const { service, state } = await makeLoaded(4);
    expect(service.go(0)).toBe(false);
    expect(service.go(5)).toBe(false);
    expect(service.go(1.5)).toBe(false);
    expect(state.page).toBe(1);
  });

  it("walks forward and back, and stops at the ends", async () => {
    const { service, state } = await makeLoaded(2);
    expect(service.can.previous()).toBe(false);
    expect(service.previous()).toBe(false);
    expect(service.can.next()).toBe(true);
    expect(service.next()).toBe(true);
    expect(state.page).toBe(2);
    expect(service.can.next()).toBe(false);
    expect(service.next()).toBe(false);
    expect(service.can.previous()).toBe(true);
    expect(service.previous()).toBe(true);
    expect(state.page).toBe(1);
  });

  it("every command is refused with no document", () => {
    const { service } = makeService();
    expect(service.go(1)).toBe(false);
    expect(service.next()).toBe(false);
    expect(service.scale(2)).toBe(false);
    expect(service.zoomIn()).toBe(false);
    expect(service.zoomOut()).toBe(false);
    expect(service.rotate()).toBe(false);
    expect(service.use("pan")).toBe(false);
    expect(service.resize(box)).toBe(false);
    expect(service.hit("next")).toBe(false);
    expect(service.deselect()).toBe(false);
    expect(service.expand("1")).toBe(false);
    expect(service.follow("1")).toBe(false);
    expect(service.pick(null)).toBe(false);
    expect(service.can).toMatchObject({});
    for (const check of [
      service.can.next,
      service.can.previous,
      service.can.zoomIn,
      service.can.zoomOut,
      service.can.find,
      service.can.annotate,
      service.can.print,
      service.can.save,
    ]) {
      expect(check()).toBe(false);
    }
    expect(service.can.use("pan")).toBe(false);
  });
});

describe("zoom and rotation", () => {
  it("sets a level, and the mode is then custom", async () => {
    const { service, state } = await makeLoaded(2);
    expect(service.scale(2)).toBe(true);
    expect(state).toMatchObject({ zoom: 2, mode: "custom" });
  });

  it("sets a fit mode, and the level follows the box", async () => {
    const { service, state } = await makeLoaded(2);
    expect(service.scale("fit-width")).toBe(true);
    expect(state.mode).toBe("fit-width");
    const fitted = state.zoom;
    service.resize({ width: 400, height: 600 });
    expect(state.zoom).toBeLessThan(fitted);
  });

  it("refuses a level that is no positive number", async () => {
    const { service, state } = await makeLoaded(2);
    service.scale(2);
    expect(service.scale(0)).toBe(false);
    expect(service.scale(-1)).toBe(false);
    expect(service.scale(Number.NaN)).toBe(false);
    expect(state.zoom).toBe(2);
  });

  it("steps in and out", async () => {
    const { service, state } = await makeLoaded(2);
    service.scale(1);
    expect(service.can.zoomIn()).toBe(true);
    expect(service.zoomIn()).toBe(true);
    expect(state.zoom).toBeGreaterThan(1);
    const stepped = state.zoom;
    expect(service.can.zoomOut()).toBe(true);
    expect(service.zoomOut()).toBe(true);
    expect(state.zoom).toBeLessThan(stepped);
  });

  it("turns the view a quarter at a time, either way", async () => {
    const { service, state } = await makeLoaded(2);
    expect(service.rotate()).toBe(true);
    expect(state.rotation).toBe(90);
    service.rotate(-90);
    service.rotate(-90);
    expect(state.rotation).toBe(270);
  });
});

describe("tools", () => {
  it("starts on the pointer and takes another tool", async () => {
    const { service, state, change } = await makeLoaded(1);
    expect(state.tool).toBe("pointer");
    expect(service.can.use("pan")).toBe(true);
    expect(service.use("pan")).toBe(true);
    expect(state.tool).toBe("pan");
    expect(fields(change)).toEqual(["tool"]);
  });

  it("refuses a tool the viewer does not have", async () => {
    const { service, state } = await makeLoaded(1);
    expect(service.can.use("scalpel")).toBe(false);
    expect(service.use("scalpel")).toBe(false);
    expect(state.tool).toBe("pointer");
  });
});

describe("search", () => {
  it("finds text across the document", async () => {
    const { service, state } = await makeLoaded(4);
    expect(service.can.find()).toBe(true);
    await expect(service.find("needle")).resolves.toBe(2);
    expect(state.search).toEqual({
      query: "needle",
      status: "complete",
      hits: 2,
      hit: 1,
    });
  });

  it("moves between hits, bringing each into view, and wraps", async () => {
    const { service, state } = await makeLoaded(4);
    await service.find("needle");
    expect(service.hit("next")).toBe(true);
    expect(state.search.hit).toBe(2);
    expect(state.page).toBe(3);
    expect(service.hit("next")).toBe(true);
    expect(state.search.hit).toBe(1);
    expect(service.hit("previous")).toBe(true);
    expect(state.search.hit).toBe(2);
    expect(service.hit(1)).toBe(true);
    expect(state.search.hit).toBe(1);
    expect(state.page).toBe(1);
  });

  it("refuses a hit the search does not have", async () => {
    const { service } = await makeLoaded(4);
    expect(service.hit("next")).toBe(false);
    await service.find("needle");
    expect(service.hit(0)).toBe(false);
    expect(service.hit(3)).toBe(false);
  });

  it("reads the text as it is told to", async () => {
    const { service } = await makeLoaded(4);
    await expect(service.find("NEEDLE")).resolves.toBe(2);
    await expect(service.find("NEEDLE", { case: true })).resolves.toBe(0);
    await expect(service.find("need", { word: true })).resolves.toBe(0);
    await expect(service.find("Page \\d", { regex: true })).resolves.toBe(4);
  });

  it("an empty text clears the search", async () => {
    const { service, state } = await makeLoaded(4);
    await service.find("needle");
    await expect(service.find("")).resolves.toBe(0);
    expect(state.search).toEqual({
      query: "",
      status: "idle",
      hits: 0,
      hit: 0,
    });
  });

  it("a new document starts with nothing searched", async () => {
    const { service, state } = await makeLoaded(4);
    await service.find("needle");
    await service.load(pdf(2));
    expect(state.search.hits).toBe(0);
  });

  it("is refused where search is off", async () => {
    const { service, state } = await makeLoaded(4, {
      config: { search: false },
    });
    expect(service.can.find()).toBe(false);
    await expect(service.find("needle")).resolves.toBe(0);
    expect(state.search.status).toBe("idle");
  });
});

describe("outline", () => {
  it("holds nothing until it is read, then the top entries", async () => {
    const { service, state } = await makeLoaded(4);
    expect(state.outline).toEqual([]);
    await expect(service.contents()).resolves.toBe(true);
    expect(state.outline.map((entry) => entry.title)).toEqual([
      "Chapter one",
      "Chapter two",
    ]);
    expect(state.outline[0]).toMatchObject({
      depth: 0,
      parent: true,
      open: false,
    });
  });

  it("shows and hides the entries under one", async () => {
    const { service, state } = await makeLoaded(4);
    await service.contents();
    const key = state.outline[0]!.key;
    expect(service.expand(key)).toBe(true);
    expect(state.outline.map((entry) => entry.title)).toEqual([
      "Chapter one",
      "Section",
      "Chapter two",
    ]);
    expect(state.outline[1]).toMatchObject({ depth: 1, parent: false });
    expect(service.expand(key, true)).toBe(true);
    expect(state.outline).toHaveLength(3);
    expect(service.expand(key, false)).toBe(true);
    expect(state.outline).toHaveLength(2);
  });

  it("goes where an entry points", async () => {
    const { service, state } = await makeLoaded(4);
    await service.contents();
    expect(service.follow(state.outline[1]!.key)).toBe(true);
    expect(state.page).toBe(4);
  });

  it("refuses a key the outline does not show", async () => {
    const { service } = await makeLoaded(4);
    await service.contents();
    expect(service.expand("nope")).toBe(false);
    expect(service.follow("nope")).toBe(false);
  });

  it("is refused where the outline is off", async () => {
    const { service, state } = await makeLoaded(4, {
      config: { outline: false },
    });
    await expect(service.contents()).resolves.toBe(false);
    expect(state.outline).toEqual([]);
  });
});

describe("selection", () => {
  it("has nothing selected, and nothing to clear", async () => {
    const { service, state } = await makeLoaded(1);
    expect(state.selected).toBe(false);
    expect(service.deselect()).toBe(false);
  });
});

describe("annotations", () => {
  /** Draws a square on a page, counted from one, as a view's tool would. */
  const draw = async (
    service: PdfService<Bytes, Bytes>,
    page: number,
    contents: string | null = null,
  ) => {
    const annotator = service.context.kernel.capability(
      AnnotationToken,
      service.document!,
    );
    const { annotation } = await annotator.create(page - 1, {
      subtype: "square",
      rect: { x: 100, y: 100, width: 80, height: 50 },
      contents,
    });
    return { annotator, annotation };
  };

  it("holds none in a document with none, then each one made", async () => {
    const { service, state, change } = await makeLoaded(3);
    expect(state.annotations).toEqual([]);
    expect(service.can.annotate()).toBe(true);
    await draw(service, 2, "Check this");
    expect(state.annotations).toEqual([
      {
        key: expect.any(String),
        page: 2,
        kind: "square",
        text: "Check this",
        author: "",
        selected: false,
      },
    ]);
    expect(fields(change)).toContain("annotations");
    const saved = new TextDecoder().decode(await service.save());
    expect(saved).toContain("/Square");
  });

  it("takes an annotation tool as the pointer's", async () => {
    const { service, state } = await makeLoaded(1);
    expect(service.can.use("highlight")).toBe(true);
    expect(service.use("highlight")).toBe(true);
    expect(state.tool).toBe("highlight");
    expect(service.use("ink")).toBe(true);
    expect(state.tool).toBe("ink");
  });

  it("leaves a reply out of the list", async () => {
    const { service, state } = await makeLoaded(1);
    const { annotator, annotation } = await draw(service, 1);
    await annotator.comments.reply(annotation.ref, "Agreed");
    expect(state.annotations).toHaveLength(1);
  });

  it("picks one, bringing it into view, and then none", async () => {
    const { service, state } = await makeLoaded(4);
    await draw(service, 3);
    const key = state.annotations[0]!.key;
    expect(state.page).toBe(1);
    expect(service.pick(key)).toBe(true);
    expect(state.annotations[0]?.selected).toBe(true);
    expect(state.page).toBe(3);
    expect(service.pick(null)).toBe(true);
    expect(state.annotations[0]?.selected).toBe(false);
    expect(service.pick("nope")).toBe(false);
  });

  it("sets the text one carries", async () => {
    const { service, state } = await makeLoaded(1);
    await draw(service, 1, "First");
    const key = state.annotations[0]!.key;
    expect(await service.note(key, "Second")).toBe(true);
    expect(state.annotations[0]?.text).toBe("Second");
    expect(await service.note("nope", "Third")).toBe(false);
  });

  it("erases the one named, or the ones selected", async () => {
    const { service, state } = await makeLoaded(1);
    await draw(service, 1);
    await draw(service, 1);
    const [first, second] = state.annotations.map(({ key }) => key);
    expect(await service.erase("nope")).toBe(false);
    expect(await service.erase()).toBe(false);
    expect(await service.erase(first)).toBe(true);
    expect(state.annotations.map(({ key }) => key)).toEqual([second]);
    service.pick(second!);
    expect(await service.erase()).toBe(true);
    expect(state.annotations).toEqual([]);
  });

  it("a new document starts with none", async () => {
    const { service, state } = await makeLoaded(1);
    await draw(service, 1);
    await service.load(pdf(1));
    expect(state.annotations).toEqual([]);
    expect(service.pick("14")).toBe(false);
  });

  it("is refused where annotations are off", async () => {
    const { service, state } = await makeLoaded(1, {
      config: { annotations: false },
    });
    expect(service.can.annotate()).toBe(false);
    expect(service.can.use("highlight")).toBe(false);
    expect(service.use("highlight")).toBe(false);
    expect(service.pick(null)).toBe(false);
    expect(await service.note("1", "text")).toBe(false);
    expect(await service.erase()).toBe(false);
    expect(await service.erase("1")).toBe(false);
    expect(state.annotations).toEqual([]);
  });
});

describe("the state container", () => {
  it("writes a field only where it differs", async () => {
    const { service, change } = await makeLoaded(4);
    service.go(1);
    service.scale(2);
    change.mockClear();
    service.scale(2);
    service.go(1);
    expect(fields(change)).toEqual([]);
  });

  it("passes reads and writes through the middleware", async () => {
    const { service, state } = await makeLoaded(4, {
      options: {
        get: { state: { zoom: (zoom) => Math.round(zoom * 100) } },
        set: { state: { page: (page) => page * 10 } },
      },
    });
    service.scale(1.5);
    expect(state.zoom).toBe(1.5);
    expect(service.zoom).toBe(150);
    service.go(2);
    expect(state.page).toBe(20);
  });

  it("emits change with the field and the values around the write", async () => {
    const { service, change } = await makeLoaded(4);
    service.rotate();
    expect(change).toHaveBeenCalledWith({
      field: "rotation",
      before: 0,
      after: 90,
    });
  });
});

describe("destroy", () => {
  it("closes the document and takes the kernel down, not the engine", async () => {
    const { service, state, closed } = await makeLoaded(2);
    await service.destroy();
    expect(state.status).toBe("idle");
    expect(service.context.kernel.getStatus()).toBe("destroyed");
    expect(closed).toHaveBeenCalledWith({ id: "test-pdf" });

    const next = makeService();
    await expect(next.service.load(pdf(1))).resolves.toBe(true);
  });

  it("says nothing where no document was open", async () => {
    const { service, closed } = makeService();
    await service.destroy();
    expect(closed).not.toHaveBeenCalled();
  });
});
