// The vue page with the layer's parts behind its own: each region draws
// through the layer's Blocks, so a block's links are NuxtLinks and its
// rich text is the app's prose, and each region's blocks service stands
// over the layer's blocks store, built as `createBlocks` builds one. What
// a server fetched for a region comes to the visitor with the page, a
// block's events are on the hook bus under the region's id, and an
// adapter's text reads in the visitor's locale. Its blocks are fetched in
// what the layer captures of the route, with the page's `context` laid
// over it. A `blocks` the consumer names stands over the layer's.
import type { PageRegionSeed } from "@zoobzio/vue/types/components/page";
import type { Registry, Service } from "@zoobzio/blocks";

import Core from "@zoobzio/vue/components/page.vue";

import { toRaw } from "vue";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { createBlocks } from "../factories/blocks";
import Blocks from "./blocks";

/**
 * Makes the blocks service of a region over the store of the region's
 * id. Its list is the draft's, through the seed's source, so the store
 * holds what was fetched alone. The adapters are handed on as they were
 * defined, so no reactive proxy wraps a schema, and the page's context
 * is laid over the route's.
 */
const region =
  (adapters: Registry) =>
  (seed: PageRegionSeed): Service =>
    createBlocks(seed.id, {
      adapters: toRaw(adapters),
      source: seed.source,
      context: seed.context,
    })();

export default wrap(Core, {
  props: (props) => ({
    ...props,
    blocks: props.blocks ?? region(props.adapters),
  }),
  pt: {
    blocks: () => ({ as: Blocks }),
  },
});
