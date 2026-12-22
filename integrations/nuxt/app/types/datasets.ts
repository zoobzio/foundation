import type { Datasets } from "#datasets";
import type { AdapterMeta, DeepPartial, DrawOf } from "@zoobzio/blocks";
import type { BlockGalleryCard } from "@zoobzio/vue/types/components/block-gallery";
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
 * The name of a series dataset of the app, which a calendar and a
 * timeline read. Any name where the app defines none, as in the layer
 * itself.
 */
export type SeriesDatasetName = NameOf<"series">;

/**
 * The name of a records dataset of the app, which a table and a gallery
 * read. Any name where the app defines none, as in the layer itself.
 */
export type RecordsDatasetName = NameOf<"records">;

/**
 * The name of a directory dataset of the app, which an explorer and a
 * browser read. Any name where the app defines none, as in the layer
 * itself.
 */
export type DirectoryDatasetName = NameOf<"directory">;

/**
 * What `defineCalendarBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's series without them,
 * and the clauses every such block's search starts from.
 */
export type CalendarBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"calendar">>;
  datasets?: readonly SeriesDatasetName[];
  clauses?: Clause[];
};

/**
 * What `defineTimelineBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's series without them,
 * and the clauses every such block's search starts from.
 */
export type TimelineBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"timeline">>;
  datasets?: readonly SeriesDatasetName[];
  clauses?: Clause[];
};

/**
 * What `defineTableBlock` takes, each optional: what a builder lists the
 * block by, the adapter's settings over the renderer's, the datasets a
 * block of the type may name, all of the app's records datasets without them, and
 * the clauses every such block's search starts from.
 */
export type TableBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"table">>;
  datasets?: readonly RecordsDatasetName[];
  clauses?: Clause[];
};

/**
 * What `defineGalleryBlock` takes, each optional: what a builder lists the
 * block by, the adapter's settings over the renderer's, the datasets a
 * block of the type may name, all of the app's records datasets without
 * them, what stands where on a card of every such block, each region
 * under the name of the property it reads, and the clauses every such
 * block's search starts from. Without a `card` a gallery reads one off
 * its dataset's columns.
 */
export type GalleryBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"gallery">>;
  datasets?: readonly RecordsDatasetName[];
  card?: BlockGalleryCard;
  clauses?: Clause[];
};

/**
 * What `defineExplorerBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's directories without them,
 * and the clauses every such block's search starts from.
 */
export type ExplorerBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"explorer">>;
  datasets?: readonly DirectoryDatasetName[];
  clauses?: Clause[];
};

/**
 * What `defineBrowserBlock` takes, each optional: what a builder lists
 * the block by, the adapter's settings over the renderer's, the datasets
 * a block of the type may name, all of the app's directories without them,
 * and the clauses every such block's search starts from.
 */
export type BrowserBlockOptions = AdapterMeta & {
  draw?: DeepPartial<DrawOf<"browser">>;
  datasets?: readonly DirectoryDatasetName[];
  clauses?: Clause[];
};
