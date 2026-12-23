// The vue calendar block over the app's datasets, drawn through the layer's
// Calendar, so what it draws reads in the visitor's locale. Among the
// layer's Blocks it is handed the calendar that `createBlocks` made and
// loaded as the block was fetched, and opens nothing. Drawn on its own,
// with no service, it opens the dataset it names from the file the app
// was built with, once it is mounted. A `load` the consumer names stands
// over the layer's.
import type { BlockCalendarPassthrough } from "@zoobzio/vue/types/components/block-calendar";

import Core from "@zoobzio/vue/components/block-calendar.vue";

import { openCalendarDataset } from "@zoobzio/calendar";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Calendar from "./calendar";
import { loadSeriesDataset, openOnce } from "../utils/datasets";

/** Opens a dataset of the app as a calendar reads it, once for each. */
const load = openOnce(
  (name: string) => loadSeriesDataset(name),
  (dataset) => openCalendarDataset(dataset),
);

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? load,
  }),
  pt: (pt) =>
    layer<BlockCalendarPassthrough>(pt, {
      calendar: { as: Calendar },
    }),
});
