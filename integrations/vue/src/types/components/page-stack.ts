import type { PageFramePassthrough } from "./page-frame";
import type { PT } from "../passthrough";
import type { Block } from "@zoobzio/blocks";
import type { StackRegion, StackSettings } from "@zoobzio/pages";
import type { VNode } from "vue";

/**
 * The parts of the stack layout that accept passthrough: those of the
 * frame it stands in.
 */
export type PageStackPassthrough = PageFramePassthrough;

/**
 * Props of the stack layout, the layout of `stackKind`: the page's
 * config, through the kind's schema, and the list of each region the
 * kind draws.
 */
export type PageStackProps = {
  config: StackSettings;
  regions: Record<StackRegion, Block[]>;
  pt?: PT<PageStackPassthrough>;
};

/** Slots of the stack layout: one for each region it places. */
export type PageStackSlots = Partial<Record<StackRegion, () => VNode[]>>;
