import type { PageRegion, PageRegionSeed } from "../types/components/page";
import type { Service as BlocksService } from "@zoobzio/blocks";
import type { Reading, Service } from "@zoobzio/pages";
import type { ComputedRef, ShallowRef } from "vue";

import {
  computed,
  getCurrentInstance,
  onServerPrefetch,
  shallowRef,
  watch,
} from "vue";
import { pageRegionFetch, pageRegionSeed, pageRegionSync } from "../utils/page";

/**
 * The page's view model over a service: the draft of the open page read
 * through its kind, and a blocks service for each region the kind draws,
 * kept with the list the draft holds under that region's name. `page.vue`
 * is one rendering of it; a consumer's own component is another.
 *
 * A region's service is made once, by `blocks`, and held while the kind
 * draws the region and the same page is open. As the draft changes, each
 * service is brought to its list, and what nothing is held for yet is
 * fetched: a block new to the list, and one whose payload changed. A
 * block's failure is in its entry and its event.
 *
 * Called in a component's setup, the blocks are fetched as the page is
 * rendered on a server too, before it is sent.
 *
 * @param service - The pages service. Its state container must be
 * reactive for the view model to follow it.
 * @param blocks - Makes the blocks service of a region.
 */
export const usePage = (
  service: Service,
  blocks: (seed: PageRegionSeed) => BlocksService,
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

  const fetch = (region: BlocksService, changed?: string[]): Promise<void> => {
    const flight = (flights.get(region) ?? Promise.resolve()).then(() =>
      pageRegionFetch(region, changed),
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
        const seed = pageRegionSeed(at, name, list);
        const region = held.get(seed.id) ?? blocks(seed);
        next.set(seed.id, region);
        const changed = pageRegionSync(region, list);
        // A fetch no one awaits: `init` is what a caller awaits.
        fetch(region, changed).catch(() => {});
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
