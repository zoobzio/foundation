import type { GalleryCard, GalleryProps } from "./gallery";
import type { BlockSearchDraw } from "./blocks";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { DeepPartial } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";
import type { OpenDataset, Service } from "@zoobzio/gallery";
import type { HTMLAttributes, VNode } from "vue";

/**
 * A record of a gallery block: one of a dataset known by its name alone,
 * so by nothing but the names of its properties.
 */
export type BlockGalleryRecord = Record<string, unknown>;

/**
 * What stands where on a card of a gallery block, as a page carries it:
 * each region under the name of the property of a record it reads. The
 * gallery's own card, with every property a name and nothing else, so it
 * survives JSON: `link` is the property that holds where a record leads.
 */
export type BlockGalleryCard = Omit<GalleryCard<BlockGalleryRecord>, "link"> & {
  link?: string;
};

/**
 * What the gallery block draws: a gallery over a dataset, by the
 * dataset's name, under a heading. `card` is what stands where on a
 * card; without one the gallery reads it off the dataset's columns.
 * `clauses` are what its search starts from: a visitor sees them, and
 * may take them out. What an adapter's fetch answers with: a name and no
 * records, so a page carries none.
 */
export type BlockGalleryContent = {
  dataset: string;
  heading?: string;
  card?: BlockGalleryCard;
  clauses?: Clause[];
};

/**
 * Every setting of the gallery block. `pageSize` is how many records a
 * page holds, `default` the gallery's own; `columns` is how many cards
 * stand in a row under the leading one, or `auto` for as many as fit,
 * each a string, as a select writes one and the `data-` attribute that
 * carries it for a stylesheet does; `search` is whether the search is drawn, where
 * the dataset has one, and what as; `refresh` is whether the refresh is
 * drawn, which a dataset built ahead has no use for.
 */
export type BlockGalleryDraw = {
  pageSize: "default" | number;
  columns: "auto" | "1" | "2" | "3" | "4";
  search: BlockSearchDraw;
  refresh: boolean;
};

/**
 * Opens a dataset by its name. The block asks once it is on a visitor's
 * screen, and every block over one dataset is handed the same one.
 */
export type BlockGalleryLoad = (
  dataset: string,
) => Promise<OpenDataset<BlockGalleryRecord>>;

/**
 * Where the block stands: `pending` until its dataset is open and its
 * first page read, `ready` once the gallery is drawn, and `failed` where
 * the dataset could not be opened.
 */
export type BlockGalleryStatus = "pending" | "ready" | "failed";

/**
 * The parts of the gallery block that accept passthrough. `root` is the
 * block's element, `heading` its heading, and `gallery` the gallery,
 * which the block hands its service and its card.
 */
export type BlockGalleryPassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  gallery: Rendered<Partial<GalleryProps<BlockGalleryRecord>>>;
};

/**
 * Props of the gallery block: what it draws, the service it draws it from
 * or how a dataset is opened, its settings over the defaults, and
 * passthrough. With neither a `service` nor a `load` the block has
 * nothing to draw and stands as failed.
 */
export type BlockGalleryProps = BlockGalleryContent & {
  /**
   * The gallery's service, made and loaded by whoever draws the block:
   * the block draws it as it stands, on a server as in a browser, and
   * opens nothing itself.
   */
  service?: Service<BlockGalleryRecord>;
  load?: BlockGalleryLoad;
  draw?: DeepPartial<BlockGalleryDraw>;
  pt?: PT<BlockGalleryPassthrough>;
};

/**
 * The gallery block view model, served to `defineExpose` and the slots.
 * `gallery` is the service over the dataset, once it is open; `error` is
 * why it is not, where the block failed.
 */
export type BlockGalleryContext = {
  dataset: string;
  heading?: string;
  status: BlockGalleryStatus;
  gallery: Service<BlockGalleryRecord> | null;
  error: string | null;
  draw: BlockGalleryDraw;
  el: HTMLElement | null;
  settings: BlockGalleryPassthrough;
};

/**
 * Slots of the gallery block. `heading` replaces the heading, `pending`
 * is what shows until the gallery is drawn, and `failed` what shows
 * where its dataset could not be opened; both are empty by default.
 */
export type BlockGallerySlots = {
  heading?: (props: BlockGalleryContext) => VNode[];
  pending?: (props: BlockGalleryContext) => VNode[];
  failed?: (props: BlockGalleryContext) => VNode[];
};
