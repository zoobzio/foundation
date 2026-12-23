import type { PageRegion, PageRegionSeed } from "../types/components/page";
import type { Context, Service as BlocksService } from "@zoobzio/blocks";
import type { Reading, Service } from "@zoobzio/pages";
import type { ComputedRef, ShallowRef } from "vue";

import {
  computed,
  getCurrentInstance,
  onServerPrefetch,
  shallowRef,
  watch,
} from "vue";
import { pageRegionFetch, pageRegionSeed } from "../utils/page";

/**
 * The page's view model over a service: the draft of the open page read
 * through its kind, and a blocks service for each region the kind draws.
 * `page.vue` is one rendering of it; a consumer's own component is
 * another.
 *
 * The draft is the one place a region's list is held. A region's service
 * is handed the list as its source: it reads it off the draft, holds
 * what was fetched for each block, and writes an edit made through it,
 * an `insert`, a `move`, a `remove`, or an `update`, straight to the
 * draft. So the draft drifts with the edit, and a save stores it.
 *
 * A region's service is made once, by `blocks`, and held while the kind
 * draws the region and the same page is open. As the draft changes, each
 * is asked for what it holds nothing for yet: a block new to the list,
 * and one whose payload changed. A block's failure is in its entry and
 * its event.
 *
 * Called in a component's setup, the blocks are fetched as the page is
 * rendered on a server too, before it is sent.
 *
 * @param service - The pages service. Its state container must be
 * reactive for the view model to follow it.
 * @param blocks - Makes the blocks service of a region, over the seed's
 * `source`.
 * @param context - The context the page's blocks are fetched in, as it
 * stands when it is asked for. Each region's seed carries it.
 */
export const usePage = (
  service: Service,
  blocks: (seed: PageRegionSeed) => BlocksService,
  context?: () => Partial<Context>,
): {
  reading: ComputedRef<Reading | null>;
  regions: Readonly<ShallowRef<PageRegion[]>>;
  /** Fetches every block that nothing is held for yet. */
  init: () => Promise<void>;
} => {
  const reading = computed(() => service.reading);
  /** What tells the open page from another: its id. */
  const scope = computed(() => service.page?.id);

  /** The services that are held, each by the id it goes by. */
  let held = new Map<string, BlocksService>();
  /** What each service is fetching, so one fetch follows another. */
  const flights = new WeakMap<BlocksService, Promise<void>>();
  const regions = shallowRef<PageRegion[]>([]);

  const fetch = (region: BlocksService): Promise<void> => {
    const flight = (flights.get(region) ?? Promise.resolve()).then(() =>
      pageRegionFetch(region),
    );
    // The next fetch follows this one however it ends.
    flights.set(
      region,
      flight.catch(() => {}),
    );
    return flight;
  };

  watch(
    [reading, scope],
    ([read, at]) => {
      const next = new Map<string, BlocksService>();
      const drawn: PageRegion[] = [];
      for (const [name, list] of Object.entries(read?.ok ? read.regions : {})) {
        const seed = pageRegionSeed(service, at, name, context);
        const region = held.get(seed.id) ?? blocks(seed);
        next.set(seed.id, region);
        // A fetch no one awaits: `init` is what a caller awaits.
        fetch(region).catch(() => {});
        drawn.push({ name, blocks: list, service: region });
      }
      held = next;
      regions.value = drawn;
    },
    { immediate: true },
  );

  const init = async (): Promise<void> => {
    await Promise.all(regions.value.map((region) => fetch(region.service)));
  };

  if (getCurrentInstance()) onServerPrefetch(init);

  return { reading, regions, init };
};
