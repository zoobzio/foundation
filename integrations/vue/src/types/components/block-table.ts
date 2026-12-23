import type { TableProps } from "./table";
import type { BlockSearchDraw } from "./blocks";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { DeepPartial } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";
import type { OpenDataset, RowData, Service } from "@zoobzio/table";
import type { HTMLAttributes, VNode } from "vue";

/**
 * What the table block draws: a table over a dataset, by the dataset's
 * name, under a heading. `clauses` are what its search starts from: a
 * visitor sees them, and may take them out. What an adapter's fetch
 * answers with: a name and no rows, so a page carries none.
 */
export type BlockTableContent = {
  dataset: string;
  heading?: string;
  clauses?: Clause[];
};

/**
 * Every setting of the table block. `pageSize` is how many rows a page
 * holds, `default` the table's own; `search` is whether the search is drawn, where
 * the dataset has one, and what as; `refresh` is whether the refresh is
 * drawn, which a dataset built ahead has no use for.
 */
export type BlockTableDraw = {
  pageSize: "default" | number;
  search: BlockSearchDraw;
  refresh: boolean;
};

/**
 * Opens a dataset by its name. The block asks once it is on a visitor's
 * screen, and every block over one dataset is handed the same one.
 */
export type BlockTableLoad = (dataset: string) => Promise<OpenDataset>;

/**
 * Where the block stands: `pending` until its dataset is open and its
 * first page read, `ready` once the table is drawn, and `failed` where
 * the dataset could not be opened.
 */
export type BlockTableStatus = "pending" | "ready" | "failed";

/**
 * The parts of the table block that accept passthrough. `root` is the
 * block's element, `heading` its heading, and `table` the table, which
 * the block hands its service.
 */
export type BlockTablePassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  table: Rendered<Partial<TableProps<RowData>>>;
};

/**
 * Props of the table block: what it draws, the service it draws it from
 * or how a dataset is opened, its settings over the defaults, and
 * passthrough. With neither a `service` nor a `load` the block has
 * nothing to draw and stands as failed.
 */
export type BlockTableProps = BlockTableContent & {
  /**
   * The table's service, made and loaded by whoever draws the block: the
   * block draws it as it stands, on a server as in a browser, and opens
   * nothing itself.
   */
  service?: Service<RowData>;
  load?: BlockTableLoad;
  draw?: DeepPartial<BlockTableDraw>;
  pt?: PT<BlockTablePassthrough>;
};

/**
 * The table block view model, served to `defineExpose` and the slots.
 * `table` is the service over the dataset, once it is open; `error` is
 * why it is not, where the block failed.
 */
export type BlockTableContext = {
  dataset: string;
  heading?: string;
  status: BlockTableStatus;
  table: Service<RowData> | null;
  error: string | null;
  draw: BlockTableDraw;
  el: HTMLElement | null;
  settings: BlockTablePassthrough;
};

/**
 * Slots of the table block. `heading` replaces the heading, `pending`
 * is what shows until the table is drawn, and `failed` what shows where
 * its dataset could not be opened; both are empty by default.
 */
export type BlockTableSlots = {
  heading?: (props: BlockTableContext) => VNode[];
  pending?: (props: BlockTableContext) => VNode[];
  failed?: (props: BlockTableContext) => VNode[];
};
