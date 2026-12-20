// The vue timeline block over the app's datasets: a block opens the
// dataset it names from the file the app was built with, and draws it
// through the layer's Timeline, so its search and its button read in the
// visitor's locale. A `load` the consumer names stands over the layer's.
import type { BlockTimelinePassthrough } from "@zoobzio/vue/types/components/block-timeline";

import Core from "@zoobzio/vue/components/block-timeline.vue";

import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Timeline from "./timeline";
import { loadTimelineDataset } from "../utils/datasets";

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? loadTimelineDataset,
  }),
  pt: (pt) =>
    layer<BlockTimelinePassthrough>(pt, {
      timeline: { as: Timeline },
    }),
});
