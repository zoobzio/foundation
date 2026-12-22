// The vue gallery block over the app's datasets: a block opens the
// dataset it names from the file the app was built with, and draws it
// through the layer's Gallery, so its search and its buttons read in the
// visitor's locale and a card's title is a NuxtLink. A `load` the
// consumer names stands over the layer's.
import type {
  BlockGalleryPassthrough,
  BlockGalleryRecord,
} from "@zoobzio/vue/types/components/block-gallery";

import Core from "@zoobzio/vue/components/block-gallery.vue";

import { openGalleryDataset } from "@zoobzio/gallery";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Gallery from "./gallery";
import { loadRecordsDataset, openOnce } from "../utils/datasets";

/** Opens a dataset of the app as a gallery reads it, once for each. */
const load = openOnce(
  (name: string) => loadRecordsDataset<BlockGalleryRecord>(name),
  (dataset) => openGalleryDataset(dataset),
);

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? load,
  }),
  pt: (pt) =>
    layer<BlockGalleryPassthrough>(pt, {
      gallery: { as: Gallery },
    }),
});
