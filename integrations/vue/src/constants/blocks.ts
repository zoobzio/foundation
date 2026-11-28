import type { BlockCardsDraw } from "../types/components/block-cards";
import type { BlockEmbedDraw } from "../types/components/block-embed";
import type { BlockHeroDraw } from "../types/components/block-hero";
import type { BlockListDraw } from "../types/components/block-list";
import type { BlockProseDraw } from "../types/components/block-prose";
import type { BlocksEmits } from "../types/components/blocks";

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

/** The protocols a frame may load an address of. */
export const BLOCK_EMBED_PROTOCOLS: readonly string[] = ["http:", "https:"];
