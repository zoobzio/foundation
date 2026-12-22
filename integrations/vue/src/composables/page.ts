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
import { same } from "@zoobzio/pages";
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
 * It goes the other way too: a list edited through a region's service,
 * or through any other service over the same container, a builder's say,
 * is written to the draft under the region's name as it is made. So the
 * draft drifts with the edit, and a save stores it. The container of a
 * region's service must be reactive for the edit to be seen.
 *
 * Called in a component's setup, the blocks are fetched as the page is
 * rendered on a server too, before it is sent.
 *
 * @param service - The pages service. Its state container must be
 * reactive for the view model to follow it.
 * @param blocks - Makes the blocks service of a region.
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
        const seed = pageRegionSeed(at, name, list, context);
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

  // The other way: a region's list as its container holds it, written to
  // the draft where the two differ. A list the draft was just brought to
  // is the draft's own, and so is one another page over the same
  // container already wrote, so each edit is written once. As the edit is
  // made, so the draft has drifted by the time its caller reads it.
  watch(
    () => regions.value.map((region) => region.service.blocks),
    (lists) => {
      regions.value.forEach((region, at) => {
        const read = reading.value;
        const list = lists[at];
        if (!read?.ok || !list || !(region.name in read.regions)) return;
        if (same(read.regions[region.name], list)) return;
        service.fill(region.name, [...list]);
      });
    },
    { flush: "sync" },
  );

  const init = async (): Promise<void> => {
    await Promise.all(regions.value.map((region) => fetch(region.service)));
  };

  if (getCurrentInstance()) onServerPrefetch(init);

  return { reading, regions, init };
};
