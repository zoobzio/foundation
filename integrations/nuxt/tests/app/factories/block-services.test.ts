// Every block over a dataset has a service of its own that
// `createBlocks` makes and loads as the block is fetched, so a page
// built ahead draws it whole. The tests name a dataset of each kind in
// the manifest, with its head, and stand a `fetch` in for the app's
// server.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  buildDirectoryDataset,
  buildRecordsDataset,
  buildSeriesDataset,
  defineDirectoryDataset,
  defineRecordsDataset,
  defineSeriesDataset,
  headOf,
} from "@zoobzio/dataset";
import { datasets } from "#datasets";
import Blocks from "../../../app/components/blocks";
import { createBlocks } from "../../../app/factories/blocks";
import { blockServiceOf } from "../../../app/utils/block-services";
import {
  defineBrowserBlock,
  defineCalendarBlock,
  defineExplorerBlock,
  defineGalleryBlock,
  defineTimelineBlock,
} from "../../../app/utils/datasets";

const today = () => new Date().toISOString().slice(0, 10);

const through = <T>(held: T): T => JSON.parse(JSON.stringify(held));

const bundles = {
  people: async () =>
    through(
      await buildRecordsDataset(
        defineRecordsDataset({
          load: () => [
            { id: "a", name: "Ada Lovelace" },
            { id: "b", name: "Grace Hopper" },
          ],
          key: "id",
          columns: [{ key: "name", label: "Name", sortable: true }],
        }),
      ),
    ),
  events: async () =>
    through(
      await buildSeriesDataset(
        defineSeriesDataset({
          load: () => [
            { id: "e1", when: `${today()}T10:00:00Z`, name: "Morning service" },
          ],
          key: "id",
          at: "when",
          label: "name",
        }),
      ),
    ),
  files: async () =>
    through(
      await buildDirectoryDataset(
        defineDirectoryDataset({
          load: () => [
            { id: "f1", name: "Welcome.pdf", folder: [] },
            { id: "f2", name: "Minutes.pdf", folder: ["minutes"] },
          ],
          path: (file) => file.folder,
          key: "id",
          columns: [{ key: "name", label: "Name", sortable: true }],
        }),
      ),
    ),
};

const KINDS = {
  people: "records",
  events: "series",
  files: "directory",
} as const;

let fetch: ReturnType<typeof vi.fn>;
let built = 0;

beforeEach(async () => {
  const held: Record<string, unknown> = {};
  for (const name of ["people", "events", "files"] as const) {
    const bundle = await bundles[name]();
    const path = `/_datasets/${name}.s${++built}.json`;
    held[path] = bundle;
    datasets[name] = {
      kind: KINDS[name],
      path,
      head: through(headOf(bundle as never)),
    } as never;
  }
  fetch = vi.fn(
    async (path: string) => new Response(JSON.stringify(held[path])),
  );
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const name of ["people", "events", "files"]) delete datasets[name];
});

const CASES = [
  ["gallery", defineGalleryBlock, "people", "Ada Lovelace"],
  ["calendar", defineCalendarBlock, "events", "Morning service"],
  ["timeline", defineTimelineBlock, "events", "Morning service"],
  ["explorer", defineExplorerBlock, "files", "Welcome.pdf"],
  ["browser", defineBrowserBlock, "files", "Welcome.pdf"],
] as const;

describe.each(CASES)(
  "createBlocks over a %s block",
  (kind, define, dataset, shown) => {
    const make = () =>
      createBlocks(`page-${kind}-${++built}`, {
        adapters: { held: (define as () => unknown)() } as never,
        initial: {
          blocks: [
            {
              id: "held",
              type: "held",
              payload: { dataset, heading: "Held" },
            } as never,
          ],
        },
      });

    it("makes the block's service and loads it as the blocks are fetched", async () => {
      const page = make()();
      await page.init();
      const [block] = page.resolved;
      expect(block).toMatchObject({ status: "ready" });
      expect(blockServiceOf(page, block!)?.initialized).toBe(true);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("is drawn whole on a server once the blocks were awaited", async () => {
      const page = make()();
      await page.init();
      const html = await renderToString(
        createSSRApp({ render: () => h(Blocks, { service: page }) }),
      );
      expect(html).toContain(shown);
      expect(html).toMatch(
        new RegExp(`f-block-${kind}[^>]*data-status="ready"`),
      );
    });

    it("reads nothing where a server left what it loaded in the store", async () => {
      const use = make();
      await use().init();
      fetch.mockClear();
      const page = use();
      await page.init();
      const html = await renderToString(
        createSSRApp({ render: () => h(Blocks, { service: page }) }),
      );
      expect(html).toContain(shown);
      expect(fetch).not.toHaveBeenCalled();
    });
  },
);
