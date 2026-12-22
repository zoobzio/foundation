import type { BlockBrowserDraw } from "../types/components/block-browser";
import type { BlockCalendarDraw } from "../types/components/block-calendar";
import type { BlockCardsDraw } from "../types/components/block-cards";
import type { BlockEmbedDraw } from "../types/components/block-embed";
import type { BlockExplorerDraw } from "../types/components/block-explorer";
import type { BlockGalleryDraw } from "../types/components/block-gallery";
import type { BlockHeroDraw } from "../types/components/block-hero";
import type { BlockListDraw } from "../types/components/block-list";
import type { BlockProseDraw } from "../types/components/block-prose";
import type {
  BlockRenderers,
  BlockSearchDraw,
} from "../types/components/blocks";
import type { BlockTableDraw } from "../types/components/block-table";
import type { BlockTimelineDraw } from "../types/components/block-timeline";
import type { BlockEditorEmits } from "../types/components/block-editor";
import type { BlocksEmits } from "../types/components/blocks";
import type { DeepPartial } from "@zoobzio/blocks";
import type { ZodType } from "zod";

import { z } from "zod";

/** The service events the blocks relay as emits. Each is a declared emit. */
export const BLOCKS_EVENTS = [
  "initialized",
  "loaded",
  "inserted",
  "moved",
  "removed",
  "updated",
  "fetched",
  "failed",
] as const satisfies readonly (keyof BlocksEmits)[];

/** The service events the block editor relays as emits. */
export const BLOCK_EDITOR_EVENTS = [
  "inserted",
  "moved",
  "removed",
  "updated",
  "fetched",
  "failed",
] as const satisfies readonly (keyof BlockEditorEmits)[];

export const BLOCK_EDITOR_ADD_LABEL = "Add block";
export const BLOCK_EDITOR_EDIT_LABEL = "Edit";
export const BLOCK_EDITOR_REMOVE_LABEL = "Remove";
export const BLOCK_EDITOR_EMPTY_LABEL = "No blocks yet.";
export const BLOCK_EDITOR_CANCEL_LABEL = "Cancel";
export const BLOCK_EDITOR_SAVE_LABEL = "Save";
export const BLOCK_EDITOR_SAVING_LABEL = "Saving...";
export const BLOCK_EDITOR_PICKER_TITLE = "Add a block";
export const BLOCK_EDITOR_PICKER_DESCRIPTION =
  "Choose the kind of block to add.";

/** What a block's dialog says where its adapter has no description. */
export const BLOCK_EDITOR_DESCRIPTIONS = {
  add: "Fill in the new block.",
  edit: "Change what this block holds and how it is drawn.",
} as const;

/**
 * What the two groups of a block's form are called: the block's payload,
 * and its draw.
 */
export const BLOCK_EDITOR_GROUP_LABELS = {
  payload: "Content",
  draw: "Appearance",
} as const;

/** What a block's picture is named by, while the block is edited. */
export const BLOCK_MEDIA_LABELS = {
  add: "Add image",
  edit: "Change image",
} as const;

/** What the hero block's picture is named by, while the block is edited. */
export const BLOCK_HERO_MEDIA_LABELS = BLOCK_MEDIA_LABELS;

/**
 * What the lines an embed block is edited by are named by: its title,
 * and the address its frame loads.
 */
export const BLOCK_EMBED_LABELS = {
  title: "Embed title",
  src: "Embed address",
} as const;

export const BLOCK_MEDIA_INPUT_SRC_LABEL = "Image address";
export const BLOCK_MEDIA_INPUT_ALT_LABEL = "Description";
export const BLOCK_MEDIA_INPUT_SUBMIT_LABEL = "Apply";
export const BLOCK_MEDIA_INPUT_REMOVE_LABEL = "Remove";

/** The prose block's settings where neither an adapter nor a block names one. */
export const BLOCK_PROSE_DRAW: BlockProseDraw = {
  width: "normal",
  toc: false,
};

/** The hero block's settings where neither an adapter nor a block names one. */
export const BLOCK_HERO_DRAW: BlockHeroDraw = {
  align: "start",
  media: "end",
};

/** The cards block's settings where neither an adapter nor a block names one. */
export const BLOCK_CARDS_DRAW: BlockCardsDraw = {
  columns: "auto",
  media: "top",
};

/**
 * The list block's settings where neither an adapter nor a block names
 * one. A time reads in UTC and in English unless a draw says otherwise,
 * so a page built ahead reads as the visitor's browser then draws it.
 */
export const BLOCK_LIST_DRAW: BlockListDraw = {
  ordered: false,
  time: {
    locale: "en-US",
    zone: "UTC",
    date: "medium",
    time: "none",
  },
};

/** The embed block's settings where neither an adapter nor a block names one. */
export const BLOCK_EMBED_DRAW: BlockEmbedDraw = {
  ratio: "16 / 9",
  loading: "lazy",
  fullscreen: true,
};

/**
 * The calendar block's settings where neither an adapter nor a block
 * names one: the view its dataset opens in, with its search.
 */
export const BLOCK_CALENDAR_DRAW: BlockCalendarDraw = {
  view: "default",
  search: { show: true, mode: "query" },
  refresh: false,
};

/**
 * The timeline block's settings where neither an adapter nor a block
 * names one: the timeline's own grouping and batch, with its search.
 */
export const BLOCK_TIMELINE_DRAW: BlockTimelineDraw = {
  group: "default",
  limit: "default",
  search: { show: true, mode: "query" },
  refresh: false,
};

/**
 * The table block's settings where neither an adapter nor a block names
 * one: the table's own page size, with its search.
 */
export const BLOCK_TABLE_DRAW: BlockTableDraw = {
  pageSize: "default",
  search: { show: true, mode: "query" },
  refresh: false,
};

/**
 * The gallery block's settings where neither an adapter nor a block names
 * one: the gallery's own page size, as many cards to a row as fit, with
 * its search.
 */
export const BLOCK_GALLERY_DRAW: BlockGalleryDraw = {
  pageSize: "default",
  columns: "auto",
  search: { show: true, mode: "query" },
  refresh: false,
};

/**
 * The explorer block's settings where neither an adapter nor a block
 * names one: with its search.
 */
export const BLOCK_EXPLORER_DRAW: BlockExplorerDraw = {
  search: { show: true, mode: "query" },
  refresh: false,
};

/**
 * The browser block's settings where neither an adapter nor a block
 * names one: with its search.
 */
export const BLOCK_BROWSER_DRAW: BlockBrowserDraw = {
  search: { show: true, mode: "query" },
  refresh: false,
};

/**
 * The schema of the `search` of a dataset block's `draw` as a block
 * stores it: whether the search is drawn, and what as.
 */
export const BLOCK_SEARCH_DRAW_SCHEMA = z.object({
  show: z.boolean().optional(),
  mode: z.enum(["query", "text"]).optional(),
}) satisfies ZodType<DeepPartial<BlockSearchDraw>>;

/** How much of a date or a time a list block writes. */
const TIME_STYLE = z.enum(["full", "long", "medium", "short", "none"]);

/**
 * The schema of a prose block's `draw` as a block stores it: every
 * setting optional, laid over the adapter's and the defaults. What a
 * builder makes the form of the block's settings from.
 */
export const BLOCK_PROSE_DRAW_SCHEMA = z.object({
  width: z.enum(["narrow", "normal", "wide"]).optional(),
  toc: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockProseDraw>>;

/** The schema of a hero block's `draw` as a block stores it. */
export const BLOCK_HERO_DRAW_SCHEMA = z.object({
  align: z.enum(["start", "center"]).optional(),
  media: z.enum(["start", "end"]).optional(),
}) satisfies ZodType<DeepPartial<BlockHeroDraw>>;

/**
 * The schema of a cards block's `draw` as a block stores it. `columns`
 * is a literal of its values and not an enum, which would hold them as
 * the keys of an object and so list the numbers before `auto`.
 */
export const BLOCK_CARDS_DRAW_SCHEMA = z.object({
  columns: z.literal(["auto", "1", "2", "3", "4"]).optional(),
  media: z.enum(["top", "start"]).optional(),
}) satisfies ZodType<DeepPartial<BlockCardsDraw>>;

/** The schema of a list block's `draw` as a block stores it. */
export const BLOCK_LIST_DRAW_SCHEMA = z.object({
  ordered: z.boolean().optional(),
  time: z
    .object({
      locale: z.string().optional(),
      zone: z.string().optional(),
      date: TIME_STYLE.optional(),
      time: TIME_STYLE.optional(),
    })
    .optional(),
}) satisfies ZodType<DeepPartial<BlockListDraw>>;

/** The schema of an embed block's `draw` as a block stores it. */
export const BLOCK_EMBED_DRAW_SCHEMA = z.object({
  ratio: z.string().optional(),
  loading: z.enum(["lazy", "eager"]).optional(),
  fullscreen: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockEmbedDraw>>;

/** The schema of a calendar block's `draw` as a block stores it. */
export const BLOCK_CALENDAR_DRAW_SCHEMA = z.object({
  view: z.literal(["default", "month", "week", "day", "agenda"]).optional(),
  search: BLOCK_SEARCH_DRAW_SCHEMA.optional(),
  refresh: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockCalendarDraw>>;

/** The schema of a timeline block's `draw` as a block stores it. */
export const BLOCK_TIMELINE_DRAW_SCHEMA = z.object({
  group: z.literal(["default", "day", "month", "year", "none"]).optional(),
  limit: z.int().positive().optional(),
  search: BLOCK_SEARCH_DRAW_SCHEMA.optional(),
  refresh: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockTimelineDraw>>;

/**
 * The schema of a table block's `draw` as a block stores it. A block
 * names how many rows a page holds, or names nothing and has the
 * table's own: a count alone, so a form writes it with one control.
 */
export const BLOCK_TABLE_DRAW_SCHEMA = z.object({
  pageSize: z.int().positive().optional(),
  search: BLOCK_SEARCH_DRAW_SCHEMA.optional(),
  refresh: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockTableDraw>>;

/**
 * The schema of a gallery block's `draw` as a block stores it. A block
 * names how many records a page holds, or names nothing and has the
 * gallery's own.
 */
export const BLOCK_GALLERY_DRAW_SCHEMA = z.object({
  pageSize: z.int().positive().optional(),
  columns: z.literal(["auto", "1", "2", "3", "4"]).optional(),
  search: BLOCK_SEARCH_DRAW_SCHEMA.optional(),
  refresh: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockGalleryDraw>>;

/** The schema of an explorer block's `draw` as a block stores it. */
export const BLOCK_EXPLORER_DRAW_SCHEMA = z.object({
  search: BLOCK_SEARCH_DRAW_SCHEMA.optional(),
  refresh: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockExplorerDraw>>;

/** The schema of a browser block's `draw` as a block stores it. */
export const BLOCK_BROWSER_DRAW_SCHEMA = z.object({
  search: BLOCK_SEARCH_DRAW_SCHEMA.optional(),
  refresh: z.boolean().optional(),
}) satisfies ZodType<DeepPartial<BlockBrowserDraw>>;

/**
 * The schema of each of the package's renderers' `draw`, under the key
 * its adapters name it by. The blocks draw by them and the editor makes
 * a block's form of them, so a renderer listed here is both.
 */
export const BLOCK_DRAW_SCHEMAS = {
  prose: { draw: BLOCK_PROSE_DRAW_SCHEMA },
  hero: { draw: BLOCK_HERO_DRAW_SCHEMA },
  cards: { draw: BLOCK_CARDS_DRAW_SCHEMA },
  list: { draw: BLOCK_LIST_DRAW_SCHEMA },
  embed: { draw: BLOCK_EMBED_DRAW_SCHEMA },
  calendar: { draw: BLOCK_CALENDAR_DRAW_SCHEMA },
  timeline: { draw: BLOCK_TIMELINE_DRAW_SCHEMA },
  table: { draw: BLOCK_TABLE_DRAW_SCHEMA },
  gallery: { draw: BLOCK_GALLERY_DRAW_SCHEMA },
  explorer: { draw: BLOCK_EXPLORER_DRAW_SCHEMA },
  browser: { draw: BLOCK_BROWSER_DRAW_SCHEMA },
} satisfies BlockRenderers;

/** The protocols a frame may load an address of. */
export const BLOCK_EMBED_PROTOCOLS: readonly string[] = ["http:", "https:"];
