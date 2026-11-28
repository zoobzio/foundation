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
 * block's element and `frame` the frame.
 */
export type BlockEmbedPassthrough = {
  root: Passthrough<HTMLAttributes>;
  frame: Passthrough<IframeHTMLAttributes>;
};

/**
 * Props of the embed block: what it draws, its settings over the
 * defaults, and passthrough.
 */
export type BlockEmbedProps = BlockEmbedContent & {
  draw?: DeepPartial<BlockEmbedDraw>;
  pt?: PT<BlockEmbedPassthrough>;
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
  el: HTMLElement | null;
  settings: BlockEmbedPassthrough;
};

/**
 * Slots of the embed block. `frame` replaces the frame.
 */
export type BlockEmbedSlots = {
  frame?: (props: BlockEmbedContext) => VNode[];
};
