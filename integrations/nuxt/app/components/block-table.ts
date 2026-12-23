// The vue table block over the app's datasets, drawn through the layer's
// Table, so its search, its cells, and its pagination read in the
// visitor's locale. Among the layer's Blocks it is handed the table that
// `createBlocks` made and loaded as the block was fetched, and opens
// nothing. Drawn on its own, with no service, it opens the dataset it
// names from the file the app was built with, once it is mounted. A
// `load` the consumer names stands over the layer's.
import type { BlockTablePassthrough } from "@zoobzio/vue/types/components/block-table";
import type { RowData } from "@zoobzio/table";

import Core from "@zoobzio/vue/components/block-table.vue";

import { openTableDataset } from "@zoobzio/table";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Table from "./table";
import { loadRecordsDataset, openOnce } from "../utils/datasets";

/** Opens a dataset of the app as a table reads it, once for each. */
const load = openOnce(
  (name: string) => loadRecordsDataset<RowData>(name),
  (dataset) => openTableDataset(dataset),
);

export default wrap(Core, {
  props: (props) => ({
    ...props,
    load: props.load ?? load,
  }),
  pt: (pt) =>
    layer<BlockTablePassthrough>(pt, {
      table: { as: Table },
    }),
});
