import type { CalendarProps } from "./calendar";
import type { BlockSearchDraw } from "./blocks";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { DeepPartial } from "@zoobzio/blocks";
import type { Doc, OpenDataset, Service, View } from "@zoobzio/calendar";
import type { Clause } from "@zoobzio/query";
import type { HTMLAttributes, VNode } from "vue";

/**
 * What the calendar block draws: a calendar over a dataset, by the
 * dataset's name, under a heading. `clauses` are what its search starts
 * from: a visitor sees them, and may take them out. What an adapter's
 * fetch answers with: a name and no entries, so a page carries none.
 */
export type BlockCalendarContent = {
  dataset: string;
  heading?: string;
  clauses?: Clause[];
};

/**
 * Every setting of the calendar block. `view` is the view the calendar
 * opens in, `default` the calendar's own; `search` is whether the search is drawn, where
 * the dataset has one, and what as; `refresh` is whether the refresh is
 * drawn, which a dataset built ahead has no use for.
 */
export type BlockCalendarDraw = {
  view: "default" | View;
  search: BlockSearchDraw;
  refresh: boolean;
};

/**
 * Opens a dataset by its name. The block asks once it is on a visitor's
 * screen, and every block over one dataset is handed the same one.
 */
export type BlockCalendarLoad = (dataset: string) => Promise<OpenDataset>;

/**
 * Where the block stands: `pending` until its dataset is open and its
 * first range read, `ready` once the calendar is drawn, and `failed`
 * where the dataset could not be opened.
 */
export type BlockCalendarStatus = "pending" | "ready" | "failed";

/**
 * The parts of the calendar block that accept passthrough. `root` is the
 * block's element, `heading` its heading, and `calendar` the calendar,
 * which the block hands its service.
 */
export type BlockCalendarPassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  calendar: Rendered<Partial<CalendarProps<Doc, Doc>>>;
};

/**
 * Props of the calendar block: what it draws, the service it draws it from
 * or how a dataset is opened, its settings over the defaults, and
 * passthrough. With neither a `service` nor a `load` the block has
 * nothing to draw and stands as failed.
 */
export type BlockCalendarProps = BlockCalendarContent & {
  /**
   * The calendar's service, made and loaded by whoever draws the block:
   * the block draws it as it stands, on a server as in a browser, and
   * opens nothing itself.
   */
  service?: Service<Doc, Doc>;
  load?: BlockCalendarLoad;
  draw?: DeepPartial<BlockCalendarDraw>;
  pt?: PT<BlockCalendarPassthrough>;
};

/**
 * The calendar block view model, served to `defineExpose` and the slots.
 * `calendar` is the service over the dataset, once it is open; `error` is
 * why it is not, where the block failed.
 */
export type BlockCalendarContext = {
  dataset: string;
  heading?: string;
  status: BlockCalendarStatus;
  calendar: Service<Doc, Doc> | null;
  error: string | null;
  draw: BlockCalendarDraw;
  el: HTMLElement | null;
  settings: BlockCalendarPassthrough;
};

/**
 * Slots of the calendar block. `heading` replaces the heading, `pending`
 * is what shows until the calendar is drawn, and `failed` what shows
 * where its dataset could not be opened; both are empty by default.
 */
export type BlockCalendarSlots = {
  heading?: (props: BlockCalendarContext) => VNode[];
  pending?: (props: BlockCalendarContext) => VNode[];
  failed?: (props: BlockCalendarContext) => VNode[];
};
