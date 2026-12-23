import type { PageFramePassthrough } from "./page-frame";
import type { Passthrough, PT } from "../passthrough";
import type { Block } from "@zoobzio/blocks";
import type { SplitRegion, SplitSettings } from "@zoobzio/pages";
import type { HTMLAttributes, VNode } from "vue";

/**
 * The parts of the split layout that accept passthrough: those of the
 * frame it stands in, `body`, the element its two columns stand in, and
 * `main` and `aside`, the columns.
 */
export type PageSplitPassthrough = PageFramePassthrough & {
  body: Passthrough<HTMLAttributes>;
  main: Passthrough<HTMLAttributes>;
  aside: Passthrough<HTMLAttributes>;
};

/**
 * Props of the split layout, the layout of `splitKind`: the page's
 * config, through the kind's schema, and the list of each region the
 * kind draws.
 */
export type PageSplitProps = {
  config: SplitSettings;
  regions: Record<SplitRegion, Block[]>;
  pt?: PT<PageSplitPassthrough>;
};

/** Slots of the split layout: one for each region it places. */
export type PageSplitSlots = Partial<Record<SplitRegion, () => VNode[]>>;
