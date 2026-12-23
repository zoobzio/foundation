import type { ExplorerProps } from "./explorer";
import type { BlockSearchDraw } from "./blocks";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { DeepPartial } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";
import type { OpenDataset, Service } from "@zoobzio/explorer";
import type { HTMLAttributes, VNode } from "vue";

/** A file of a dataset, as a block knows one: typed by nothing but its form. */
export type BlockExplorerFile = Record<string, unknown>;

/**
 * What the explorer block draws: an explorer over a dataset, by the
 * dataset's name, under a heading. `clauses` are what its search starts
 * from: a visitor sees them, and may take them out. What an adapter's
 * fetch answers with: a name and no files, so a page carries none.
 */
export type BlockExplorerContent = {
  dataset: string;
  heading?: string;
  clauses?: Clause[];
};

/**
 * Every setting of the explorer block. `search` is whether the search is drawn, where
 * the dataset has one, and what as; `refresh` is whether the refresh is
 * drawn, which a dataset built ahead has no use for.
 */
export type BlockExplorerDraw = {
  search: BlockSearchDraw;
  refresh: boolean;
};

/**
 * Opens a dataset by its name. The block asks once it is on a visitor's
 * screen, and every block over one dataset is handed the same one.
 */
export type BlockExplorerLoad = (dataset: string) => Promise<OpenDataset>;

/**
 * Where the block stands: `pending` until its dataset is open and its
 * root read, `ready` once the explorer is drawn, and `failed` where the
 * dataset could not be opened.
 */
export type BlockExplorerStatus = "pending" | "ready" | "failed";

/**
 * The parts of the explorer block that accept passthrough. `root` is the
 * block's element, `heading` its heading, and `explorer` the explorer,
 * which the block hands its service.
 */
export type BlockExplorerPassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  explorer: Rendered<Partial<ExplorerProps<BlockExplorerFile>>>;
};

/**
 * Props of the explorer block: what it draws, the service it draws it from
 * or how a dataset is opened, its settings over the defaults, and
 * passthrough. With neither a `service` nor a `load` the block has
 * nothing to draw and stands as failed.
 */
export type BlockExplorerProps = BlockExplorerContent & {
  /**
   * The explorer's service, made and loaded by whoever draws the block:
   * the block draws it as it stands, on a server as in a browser, and
   * opens nothing itself.
   */
  service?: Service<BlockExplorerFile>;
  load?: BlockExplorerLoad;
  draw?: DeepPartial<BlockExplorerDraw>;
  pt?: PT<BlockExplorerPassthrough>;
};

/**
 * The explorer block view model, served to `defineExpose` and the slots.
 * `explorer` is the service over the dataset, once it is open; `error`
 * is why it is not, where the block failed.
 */
export type BlockExplorerContext = {
  dataset: string;
  heading?: string;
  status: BlockExplorerStatus;
  explorer: Service<BlockExplorerFile> | null;
  error: string | null;
  draw: BlockExplorerDraw;
  el: HTMLElement | null;
  settings: BlockExplorerPassthrough;
};

/**
 * Slots of the explorer block. `heading` replaces the heading, `pending`
 * is what shows until the explorer is drawn, and `failed` what shows
 * where its dataset could not be opened; both are empty by default.
 */
export type BlockExplorerSlots = {
  heading?: (props: BlockExplorerContext) => VNode[];
  pending?: (props: BlockExplorerContext) => VNode[];
  failed?: (props: BlockExplorerContext) => VNode[];
};
