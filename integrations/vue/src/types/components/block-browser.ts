import type { BrowserProps } from "./browser";
import type { BlockSearchDraw } from "./blocks";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { DeepPartial } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";
import type { OpenDataset, Service } from "@zoobzio/browser";
import type { HTMLAttributes, VNode } from "vue";

/** A file of a dataset, as a block knows one: typed by nothing but its form. */
export type BlockBrowserFile = Record<string, unknown>;

/**
 * What the browser block draws: a browser over a dataset, by the
 * dataset's name, under a heading. `clauses` are what its search starts
 * from: a visitor sees them, and may take them out. What an adapter's
 * fetch answers with: a name and no files, so a page carries none.
 */
export type BlockBrowserContent = {
  dataset: string;
  heading?: string;
  clauses?: Clause[];
};

/**
 * Every setting of the browser block. `search` is whether the search is drawn, where
 * the dataset has one, and what as; `refresh` is whether the refresh is
 * drawn, which a dataset built ahead has no use for.
 */
export type BlockBrowserDraw = {
  search: BlockSearchDraw;
  refresh: boolean;
};

/**
 * Opens a dataset by its name. The block asks once it is on a visitor's
 * screen, and every block over one dataset is handed the same one.
 */
export type BlockBrowserLoad = (dataset: string) => Promise<OpenDataset>;

/**
 * Where the block stands: `pending` until its dataset is open and its
 * root read, `ready` once the browser is drawn, and `failed` where the
 * dataset could not be opened.
 */
export type BlockBrowserStatus = "pending" | "ready" | "failed";

/**
 * The parts of the browser block that accept passthrough. `root` is the
 * block's element, `heading` its heading, and `browser` the browser,
 * which the block hands its service.
 */
export type BlockBrowserPassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  browser: Rendered<Partial<BrowserProps<BlockBrowserFile>>>;
};

/**
 * Props of the browser block: what it draws, the service it draws it from
 * or how a dataset is opened, its settings over the defaults, and
 * passthrough. With neither a `service` nor a `load` the block has
 * nothing to draw and stands as failed.
 */
export type BlockBrowserProps = BlockBrowserContent & {
  /**
   * The browser's service, made and loaded by whoever draws the block:
   * the block draws it as it stands, on a server as in a browser, and
   * opens nothing itself.
   */
  service?: Service<BlockBrowserFile>;
  load?: BlockBrowserLoad;
  draw?: DeepPartial<BlockBrowserDraw>;
  pt?: PT<BlockBrowserPassthrough>;
};

/**
 * The browser block view model, served to `defineExpose` and the slots.
 * `browser` is the service over the dataset, once it is open; `error`
 * is why it is not, where the block failed.
 */
export type BlockBrowserContext = {
  dataset: string;
  heading?: string;
  status: BlockBrowserStatus;
  browser: Service<BlockBrowserFile> | null;
  error: string | null;
  draw: BlockBrowserDraw;
  el: HTMLElement | null;
  settings: BlockBrowserPassthrough;
};

/**
 * Slots of the browser block. `heading` replaces the heading, `pending`
 * is what shows until the browser is drawn, and `failed` what shows
 * where its dataset could not be opened; both are empty by default.
 */
export type BlockBrowserSlots = {
  heading?: (props: BlockBrowserContext) => VNode[];
  pending?: (props: BlockBrowserContext) => VNode[];
  failed?: (props: BlockBrowserContext) => VNode[];
};
