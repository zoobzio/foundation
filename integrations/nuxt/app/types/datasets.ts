import type { Datasets } from "#datasets";
import type { AdapterMeta, DeepPartial, DrawOf } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";

/** The name of a dataset of the app: the name of the file that defines it. */
export type DatasetName = keyof Datasets & string;

/** The names of the app's datasets that are calendars. */
type CalendarDatasets = {
  [K in DatasetName]: Datasets[K] extends { kind: "calendar" } ? K : never;
}[DatasetName];

/**
 * The name of a calendar dataset of the app. Any name where the app
 * defines none, as in the layer itself.
 */
export type CalendarDatasetName = [CalendarDatasets] extends [never]
  ? string
  : CalendarDatasets;

/**
 * What `defineCalendarBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's calendars without them,
 * and the clauses every such block's search starts from.
 */
export type CalendarBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"calendar">>;
  datasets?: readonly CalendarDatasetName[];
  clauses?: Clause[];
};
