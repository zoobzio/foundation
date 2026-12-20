// The vue calendar block over the app's datasets: a block opens the
// dataset it names from the file the app was built with, and draws it
// through the layer's Calendar, so its toolbar and its search read in the
// visitor's locale. A `load` the consumer names stands over the layer's.
import type { BlockCalendarPassthrough } from "@zoobzio/vue/types/components/block-calendar";

import Core from "@zoobzio/vue/components/block-calendar.vue";

import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Calendar from "./calendar";
import { loadCalendarDataset } from "../utils/datasets";

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? loadCalendarDataset,
  }),
  pt: (pt) =>
    layer<BlockCalendarPassthrough>(pt, {
      calendar: { as: Calendar },
    }),
});
