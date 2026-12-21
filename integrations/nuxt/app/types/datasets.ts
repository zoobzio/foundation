import type { Datasets } from "#datasets";
import type { AdapterMeta, DeepPartial, DrawOf } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";

/** The name of a dataset of the app: the name of the file that defines it. */
export type DatasetName = keyof Datasets & string;

/** The names of the app's datasets of one kind. */
type DatasetsOf<Kind extends string> = {
  [K in DatasetName]: Datasets[K] extends { kind: Kind } ? K : never;
}[DatasetName];

/** The names of one kind, or any name where the app defines none of it. */
type NameOf<Kind extends string> = [DatasetsOf<Kind>] extends [never]
  ? string
  : DatasetsOf<Kind>;

/**
 * The name of a calendar dataset of the app. Any name where the app
 * defines none, as in the layer itself.
 */
export type CalendarDatasetName = NameOf<"calendar">;

/**
 * The name of a timeline dataset of the app. Any name where the app
 * defines none, as in the layer itself.
 */
export type TimelineDatasetName = NameOf<"timeline">;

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

/**
 * What `defineTimelineBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's timelines without them,
 * and the clauses every such block's search starts from.
 */
export type TimelineBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"timeline">>;
  datasets?: readonly TimelineDatasetName[];
  clauses?: Clause[];
};

/**
 * The name of a table dataset of the app. Any name where the app defines
 * none, as in the layer itself.
 */
export type TableDatasetName = NameOf<"table">;

/**
 * What `defineTableBlock` takes, each optional: what a builder lists the
 * block by, the adapter's settings over the renderer's, the datasets a
 * block of the type may name, all of the app's tables without them, and
 * the clauses every such block's search starts from.
 */
export type TableBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"table">>;
  datasets?: readonly TableDatasetName[];
  clauses?: Clause[];
};

/**
 * The name of an explorer dataset of the app. Any name where the app
 * defines none, as in the layer itself.
 */
export type ExplorerDatasetName = NameOf<"explorer">;

/**
 * What `defineExplorerBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's explorers without them,
 * and the clauses every such block's search starts from.
 */
export type ExplorerBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"explorer">>;
  datasets?: readonly ExplorerDatasetName[];
  clauses?: Clause[];
};

/**
 * The name of a browser dataset of the app. Any name where the app
 * defines none, as in the layer itself.
 */
export type BrowserDatasetName = NameOf<"browser">;

/**
 * What `defineBrowserBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's browsers without them,
 * and the clauses every such block's search starts from.
 */
export type BrowserBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"browser">>;
  datasets?: readonly BrowserDatasetName[];
  clauses?: Clause[];
};
