import type { DeepPartial } from "@zoobzio/blocks";
import type { Components } from "@prosary/vue";
import type { Root } from "hast";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { HTMLAttributes, VNode } from "vue";

/**
 * What the prose block draws: rich text as an HTML tree, the form `hast`
 * names. What an adapter's fetch answers with.
 */
export type BlockProseContent = {
  tree: Root;
};

/**
 * Every setting of the prose block. `width` is the measure the text runs
 * to, carried as `data-width` for a stylesheet to read.
 */
export type BlockProseDraw = {
  width: "narrow" | "normal" | "wide";
};

/**
 * Props of what renders the tree: the tree, and the components that
 * render in place of its elements, by tag or by directive.
 */
export type BlockProseDocumentProps = {
  tree: Root;
  components?: Components;
};

/**
 * The parts of the prose block that accept passthrough. `root` is the
 * block's element. `document` renders the tree: prosary's document by
 * default, whose `components` a `pt` names, or another component through
 * `as`.
 */
export type BlockProsePassthrough = {
  root: Passthrough<HTMLAttributes>;
  document: Rendered<BlockProseDocumentProps>;
};

/**
 * Props of the prose block: what it draws, its settings over the
 * defaults, and passthrough.
 */
export type BlockProseProps = BlockProseContent & {
  draw?: DeepPartial<BlockProseDraw>;
  pt?: PT<BlockProsePassthrough>;
};

/**
 * The prose block view model, served to `defineExpose` and the slots.
 */
export type BlockProseContext = {
  tree: Root;
  draw: BlockProseDraw;
  el: HTMLElement | null;
  settings: BlockProsePassthrough;
};

/**
 * Slots of the prose block. `document` replaces what renders the tree.
 */
export type BlockProseSlots = {
  document?: (props: BlockProseContext) => VNode[];
};
