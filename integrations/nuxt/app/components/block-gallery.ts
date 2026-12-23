// The vue gallery block over the app's datasets, drawn through the layer's
// Gallery, so what it draws reads in the visitor's locale. Among the
// layer's Blocks it is handed the gallery that `createBlocks` made and
// loaded as the block was fetched, and opens nothing. Drawn on its own,
// with no service, it opens the dataset it names from the file the app
// was built with, once it is mounted. A `load` the consumer names stands
// over the layer's.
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
