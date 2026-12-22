// The vue browser block over the app's datasets: a block opens the
// dataset it names from the file the app was built with, and draws it
// through the layer's Browser, so its search, its cells, and its icons
// read in the visitor's locale. A `load` the consumer names stands over
// the layer's.
import type { BlockBrowserPassthrough } from "@zoobzio/vue/types/components/block-browser";

import Core from "@zoobzio/vue/components/block-browser.vue";

import { openBrowserDataset } from "@zoobzio/browser";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Browser from "./browser";
import { loadDirectoryDataset, openOnce } from "../utils/datasets";

/** Opens a dataset of the app as a browser reads it, once for each. */
const load = openOnce(
  (name: string) => loadDirectoryDataset(name),
  (dataset) => openBrowserDataset(dataset),
);

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? load,
  }),
  pt: (pt) =>
    layer<BlockBrowserPassthrough>(pt, {
      browser: { as: Browser },
    }),
});
