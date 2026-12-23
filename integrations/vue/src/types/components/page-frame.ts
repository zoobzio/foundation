import type { Passthrough, PT } from "../passthrough";
import type { HTMLAttributes, VNode } from "vue";

/**
 * The parts of the frame that accept passthrough. `root` is its element,
 * and `header` and `footer` the elements the two regions stand in.
 */
export type PageFramePassthrough = {
  root: Passthrough<HTMLAttributes>;
  header: Passthrough<HTMLAttributes>;
  footer: Passthrough<HTMLAttributes>;
};

/**
 * Props of the frame: the lists of the page's regions, by name, as a
 * layout is handed them. The frame reads the two it places, `header` and
 * `footer`, to tell whether each holds a block.
 */
export type PageFrameProps = {
  regions: Record<string, readonly unknown[] | undefined>;
  pt?: PT<PageFramePassthrough>;
};

/**
 * The frame view model, served to `defineExpose`. `header` and `footer`
 * are whether each region holds a block, and so is drawn.
 */
export type PageFrameContext = {
  header: boolean;
  footer: boolean;
  el: HTMLDivElement | null;
  settings: PageFramePassthrough;
};

/**
 * Slots of the frame. `header` and `footer` are where the two regions
 * are drawn: a layout of a page hands each the slot of the region's
 * name. The default slot is what stands between them, the layout's own.
 */
export type PageFrameSlots = {
  header?: () => VNode[];
  default?: () => VNode[];
  footer?: () => VNode[];
};
