// The vue explorer block over the app's datasets: a block opens the
// dataset it names from the file the app was built with, and draws it
// through the layer's Explorer, so its search, its cells, and its icons
// read in the visitor's locale. A `load` the consumer names stands over
// the layer's.
import type { BlockExplorerPassthrough } from "@zoobzio/vue/types/components/block-explorer";

import Core from "@zoobzio/vue/components/block-explorer.vue";

import { openExplorerDataset } from "@zoobzio/explorer";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Explorer from "./explorer";
import { loadDirectoryDataset, openOnce } from "../utils/datasets";

/** Opens a dataset of the app as a explorer reads it, once for each. */
const load = openOnce(
  (name: string) => loadDirectoryDataset(name),
  (dataset) => openExplorerDataset(dataset),
);

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? load,
  }),
  pt: (pt) =>
    layer<BlockExplorerPassthrough>(pt, {
      explorer: { as: Explorer },
    }),
});
