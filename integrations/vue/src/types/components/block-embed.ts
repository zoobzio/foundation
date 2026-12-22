import type { DeepPartial } from "@zoobzio/blocks";
import type { Passthrough, PT } from "../passthrough";
import type { HTMLAttributes, IframeHTMLAttributes, VNode } from "vue";

/**
 * What the embed block draws: another page in a frame, a recording or a
 * map, by its address, with the title a screen reader names the frame
 * by. An address that is not `http`, `https`, or a path of the site's
 * own draws no frame. What an adapter's fetch answers with.
 */
export type BlockEmbedContent = {
  src: string;
  title: string;
};

/**
 * What an edit of the embed block changed of what it draws: its `title`
 * or its `src`, as it was written. The members that were edited alone.
 */
export type BlockEmbedEdit = Partial<BlockEmbedContent>;

/**
 * Every setting of the embed block. `ratio` is the frame's shape, as CSS
 * writes an aspect ratio; `loading` is when the frame loads; `fullscreen`
 * is whether what it holds may fill the screen.
 */
export type BlockEmbedDraw = {
  ratio: string;
  loading: "lazy" | "eager";
  fullscreen: boolean;
};

/**
 * The parts of the embed block that accept passthrough. `root` is the
 * block's element and `frame` the frame. `title` and `address` are
 * drawn only while the block is edited: the lines its title and the
 * address its frame loads are written in, each named for a screen
 * reader by its `aria-label`.
 */
export type BlockEmbedPassthrough = {
  root: Passthrough<HTMLAttributes>;
  frame: Passthrough<IframeHTMLAttributes>;
  title: Passthrough<HTMLAttributes>;
  address: Passthrough<HTMLAttributes>;
};

/**
 * Props of the embed block: what it draws, its settings over the
 * defaults, whether it is being edited, and passthrough.
 */
export type BlockEmbedProps = BlockEmbedContent & {
  draw?: DeepPartial<BlockEmbedDraw>;
  /**
   * Whether the block is edited where it is drawn: its title and the
   * address it was given are drawn before the frame, each a line that
   * is written in place. A frame takes every press in it, so nothing of
   * the frame itself is pressed. The block holds nothing of what is
   * edited: it emits `edit`, and draws what it is handed back.
   */
  editing?: boolean;
  pt?: PT<BlockEmbedPassthrough>;
};

/**
 * Emits of the embed block. `edit` is what an edit changed of what the
 * block draws, as its line is left. A line that was emptied changes
 * nothing: a frame is without neither.
 */
export type BlockEmbedEmits = {
  edit: [content: BlockEmbedEdit];
};

/**
 * The embed block view model, served to `defineExpose` and the slots.
 * `src` is the address the frame loads, or nothing where the block was
 * given one a frame must not load.
 */
export type BlockEmbedContext = {
  src: string | undefined;
  title: string;
  draw: BlockEmbedDraw;
  /** Whether the block is edited where it is drawn. */
  editing: boolean;
  el: HTMLElement | null;
  settings: BlockEmbedPassthrough;
};

/**
 * Slots of the embed block. `frame` replaces the frame.
 */
export type BlockEmbedSlots = {
  frame?: (props: BlockEmbedContext) => VNode[];
};
