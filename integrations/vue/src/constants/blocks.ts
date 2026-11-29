import type { BlockCardsDraw } from "../types/components/block-cards";
import type { BlockEmbedDraw } from "../types/components/block-embed";
import type { BlockHeroDraw } from "../types/components/block-hero";
import type { BlockListDraw } from "../types/components/block-list";
import type { BlockProseDraw } from "../types/components/block-prose";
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

/** The prose block's settings where neither an adapter nor a block names one. */
export const BLOCK_PROSE_DRAW: BlockProseDraw = {
  width: "normal",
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

/** How much of a date or a time a list block writes. */
const TIME_STYLE = z.enum(["full", "long", "medium", "short", "none"]);

/**
 * The schema of a prose block's `draw` as a block stores it: every
 * setting optional, laid over the adapter's and the defaults. What a
 * builder makes the form of the block's settings from.
 */
export const BLOCK_PROSE_DRAW_SCHEMA = z.object({
  width: z.enum(["narrow", "normal", "wide"]).optional(),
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

/** The protocols a frame may load an address of. */
export const BLOCK_EMBED_PROTOCOLS: readonly string[] = ["http:", "https:"];
