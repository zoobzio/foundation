// Gold standard: factories. `create*` splits the options once and returns the
// id-scoped composable; the tests assert that composition through the shim's
// Nuxt seams — the shared keyed container and the hook relay — not the
// service's own logic.
import type { PdfOptions } from "../../../app/types/pdf";
import type { Bytes, Service } from "@zoobzio/pdf";

import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import { useNuxtApp } from "#app";
import { createPdf } from "../../../app/factories/pdf";
import { makeEngine, passthrough, pdf } from "#test/data/pdf";

const engine = makeEngine();
const made: Service<Bytes, Bytes>[] = [];

const makeOptions = (
  overrides: Partial<PdfOptions<Bytes, Bytes>> = {},
): PdfOptions<Bytes, Bytes> => ({
  read: passthrough.read,
  write: passthrough.write,
  engine,
  ...overrides,
});

/** A service of a factory's composable, destroyed after the test. */
const use = (id: string, overrides?: Partial<PdfOptions<Bytes, Bytes>>) => {
  const service = createPdf(id, makeOptions(overrides))();
  made.push(service);
  return service;
};

afterEach(async () => {
  await Promise.all(made.splice(0).map((service) => service.destroy()));
});

afterAll(async () => {
  await engine.destroy();
});

describe("createPdf", () => {
  it("returns a composable building a service over the shared store", () => {
    const viewer = use("contract");
    expect(viewer.id).toBe("contract");
    expect(viewer.status).toBe("idle");
    expect(viewer.revision).toBe(0);
  });

  it("splits the feature set from the actions", () => {
    const viewer = use("contract", { search: false, outline: false });
    expect(viewer.config).toEqual({ search: false, outline: false });
    expect(viewer.context.plugins.map((plugin) => plugin.id)).toEqual([
      "stage",
      "render",
      "interaction",
      "selection",
      "link",
      "annotation",
    ]);
  });

  it("opens and saves through the wired seams", async () => {
    const read = vi.fn(passthrough.read);
    const write = vi.fn(passthrough.write);
    const viewer = use("contract", { read, write });
    const file = pdf(2);
    await viewer.load(file);
    expect(read).toHaveBeenCalledWith(file, viewer.context);
    const saved = await viewer.save();
    expect(write).toHaveBeenCalledWith(saved, viewer.context);
  });

  it("lends the browser's host, so the viewer can print", async () => {
    const viewer = use("contract");
    await viewer.load(pdf(1));
    expect(viewer.can.print()).toBe(true);
  });

  it("a host of the consumer's own stands in place of the browser's", async () => {
    const viewer = use("contract", { host: {} });
    await viewer.load(pdf(1));
    expect(viewer.can.print()).toBe(false);
  });

  it("relays service events onto the Nuxt hook bus", async () => {
    const loaded = vi.fn();
    const failed = vi.fn();
    const closed = vi.fn();
    useNuxtApp().hooks.addHooks({
      "pdf:loaded": loaded,
      "pdf:failed": failed,
      "pdf:closed": closed,
    });
    const viewer = use("contract");
    await viewer.load(pdf(2));
    expect(loaded).toHaveBeenCalledWith({
      id: "contract",
      revision: 1,
      pages: 2,
    });
    await viewer.close();
    expect(closed).toHaveBeenCalledWith({ id: "contract" });
    await viewer.load(new Uint8Array([1, 2, 3]));
    expect(failed).toHaveBeenCalledWith({
      id: "contract",
      error: viewer.error,
    });
  });

  it("logs each relayed event under the service's id", async () => {
    const viewer = use("contract");
    await viewer.load(pdf(1));
    expect(useNuxtApp().$logger("contract").debug).toHaveBeenCalledWith(
      "Pdf loaded",
      { id: "contract", revision: 1, pages: 1 },
    );
  });

  it("every call of one composable shares the id's container", async () => {
    const useContract = createPdf("contract", makeOptions());
    const a = useContract();
    const b = useContract();
    made.push(a, b);
    expect(a).not.toBe(b);
    await a.load(pdf(2));
    expect(b.revision).toBe(1);
  });

  it("different ids stay independent", async () => {
    const a = use("contract");
    const b = use("invoice");
    await a.load(pdf(2));
    expect(b.revision).toBe(0);
  });

  it("takes the kernel down with the scope it was called in", async () => {
    const scope = effectScope();
    const viewer = scope.run(() => createPdf("contract", makeOptions())())!;
    await viewer.load(pdf(1));
    scope.stop();
    await vi.waitFor(() =>
      expect(viewer.context.kernel.getStatus()).toBe("destroyed"),
    );
  });
});
