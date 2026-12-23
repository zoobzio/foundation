import type { TimelineProps } from "./timeline";
import type { BlockSearchDraw } from "./blocks";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { DeepPartial } from "@zoobzio/blocks";
import type { Clause } from "@zoobzio/query";
import type {
  Grouping,
  OpenDataset,
  RecordData,
  Service,
} from "@zoobzio/timeline";
import type { HTMLAttributes, VNode } from "vue";

/**
 * What the timeline block draws: a timeline over a dataset, by the
 * dataset's name, under a heading. `clauses` are what its search starts
 * from: a visitor sees them, and may take them out. What an adapter's
 * fetch answers with: a name and no records, so a page carries none.
 */
export type BlockTimelineContent = {
  dataset: string;
  heading?: string;
  clauses?: Clause[];
};

/**
 * Every setting of the timeline block. `group` is what the records are
 * grouped under, and `limit` how many a batch reads, `default` the
 * timeline's own for either; `search` is whether the search is drawn, where
 * the dataset has one, and what as; `refresh` is whether the refresh is
 * drawn, which a dataset built ahead has no use for.
 */
export type BlockTimelineDraw = {
  group: "default" | Grouping;
  limit: "default" | number;
  search: BlockSearchDraw;
  refresh: boolean;
};

/**
 * Opens a dataset by its name. The block asks once it is on a visitor's
 * screen, and every block over one dataset is handed the same one.
 */
export type BlockTimelineLoad = (dataset: string) => Promise<OpenDataset>;

/**
 * Where the block stands: `pending` until its dataset is open and its
 * first batch read, `ready` once the timeline is drawn, and `failed`
 * where the dataset could not be opened.
 */
export type BlockTimelineStatus = "pending" | "ready" | "failed";

/**
 * The parts of the timeline block that accept passthrough. `root` is the
 * block's element, `heading` its heading, and `timeline` the timeline,
 * which the block hands its service.
 */
export type BlockTimelinePassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  timeline: Rendered<Partial<TimelineProps<RecordData>>>;
};

/**
 * Props of the timeline block: what it draws, the service it draws it from
 * or how a dataset is opened, its settings over the defaults, and
 * passthrough. With neither a `service` nor a `load` the block has
 * nothing to draw and stands as failed.
 */
export type BlockTimelineProps = BlockTimelineContent & {
  /**
   * The timeline's service, made and loaded by whoever draws the block:
   * the block draws it as it stands, on a server as in a browser, and
   * opens nothing itself.
   */
  service?: Service<RecordData>;
  load?: BlockTimelineLoad;
  draw?: DeepPartial<BlockTimelineDraw>;
  pt?: PT<BlockTimelinePassthrough>;
};

/**
 * The timeline block view model, served to `defineExpose` and the slots.
 * `timeline` is the service over the dataset, once it is open; `error` is
 * why it is not, where the block failed.
 */
export type BlockTimelineContext = {
  dataset: string;
  heading?: string;
  status: BlockTimelineStatus;
  timeline: Service<RecordData> | null;
  error: string | null;
  draw: BlockTimelineDraw;
  el: HTMLElement | null;
  settings: BlockTimelinePassthrough;
};

/**
 * Slots of the timeline block. `heading` replaces the heading, `pending`
 * is what shows until the timeline is drawn, and `failed` what shows
 * where its dataset could not be opened; both are empty by default.
 */
export type BlockTimelineSlots = {
  heading?: (props: BlockTimelineContext) => VNode[];
  pending?: (props: BlockTimelineContext) => VNode[];
  failed?: (props: BlockTimelineContext) => VNode[];
};
