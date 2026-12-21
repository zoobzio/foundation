// The vue browser block over the app's datasets: a block opens the
// dataset it names from the file the app was built with, and draws it
// through the layer's Browser, so its search, its cells, and its icons
// read in the visitor's locale. A `load` the consumer names stands over
// the layer's.
import type { BlockBrowserPassthrough } from "@zoobzio/vue/types/components/block-browser";

import Core from "@zoobzio/vue/components/block-browser.vue";

import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Browser from "./browser";
import { loadBrowserDataset } from "../utils/datasets";

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? loadBrowserDataset,
  }),
  pt: (pt) =>
    layer<BlockBrowserPassthrough>(pt, {
      browser: { as: Browser },
    }),
});
