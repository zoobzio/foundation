// The vue timeline block over the app's datasets, drawn through the layer's
// Timeline, so what it draws reads in the visitor's locale. Among the
// layer's Blocks it is handed the timeline that `createBlocks` made and
// loaded as the block was fetched, and opens nothing. Drawn on its own,
// with no service, it opens the dataset it names from the file the app
// was built with, once it is mounted. A `load` the consumer names stands
// over the layer's.
import type { BlockTimelinePassthrough } from "@zoobzio/vue/types/components/block-timeline";
import type { RecordData } from "@zoobzio/timeline";

import Core from "@zoobzio/vue/components/block-timeline.vue";

import { openTimelineDataset } from "@zoobzio/timeline";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Timeline from "./timeline";
import { loadSeriesDataset, openOnce } from "../utils/datasets";

/** Opens a dataset of the app as a timeline reads it, once for each. */
const load = openOnce(
  (name: string) => loadSeriesDataset<RecordData>(name),
  (dataset) => openTimelineDataset(dataset),
);

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? load,
  }),
  pt: (pt) =>
    layer<BlockTimelinePassthrough>(pt, {
      timeline: { as: Timeline },
    }),
});
