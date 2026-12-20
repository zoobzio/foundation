import type { DeepPartial } from "@zoobzio/blocks";
import type { BlockMedia, BlockProseDocument } from "./blocks";
import type { Link, LinkProps } from "../common";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  Rendered,
} from "../passthrough";
import type { Root } from "hast";
import type { HTMLAttributes, ImgHTMLAttributes, VNode } from "vue";

/**
 * What the hero block draws, as three sections and nothing of what is in
 * them: a `body` of rich text, an HTML tree as a prose block's is, a
 * picture beside it, and the calls to action under it. What the body says
 * and how, a heading, a line under it, a word set apart, is the text's
 * own. What an adapter's fetch answers with.
 */
export type BlockHeroContent = {
  body: Root;
  media?: BlockMedia;
  actions?: Link[];
};

/**
 * Every setting of the hero block, each carried as a `data-` attribute
 * for a stylesheet to read. `align` is how the words are set, and `media`
 * the side the picture stands on.
 */
export type BlockHeroDraw = {
  align: "start" | "center";
  media: "start" | "end";
};

/**
 * The parts of the hero block that accept passthrough. `root` is the
 * block's element. `body` renders the tree: prosary's document by
 * default, whose `components` a `pt` names, or another component through
 * `as`. `actions` is the element the calls to action stand in, and `link`
 * the anchor of each. `media` is the picture.
 */
export type BlockHeroPassthrough = {
  root: Passthrough<HTMLAttributes>;
  body: Rendered<BlockProseDocument>;
  actions: Passthrough<HTMLAttributes>;
  link: PassthroughIter<Link, LinkProps>;
  media: Passthrough<ImgHTMLAttributes>;
};

/**
 * Props of the hero block: what it draws, its settings over the
 * defaults, and passthrough.
 */
export type BlockHeroProps = BlockHeroContent & {
  draw?: DeepPartial<BlockHeroDraw>;
  pt?: PT<BlockHeroPassthrough>;
};

/**
 * The hero block view model, served to `defineExpose` and the slots.
 * `actions` is the calls to action, none where the block has none.
 */
export type BlockHeroContext = {
  body: Root;
  media?: BlockMedia;
  actions: Link[];
  draw: BlockHeroDraw;
  el: HTMLElement | null;
  settings: BlockHeroPassthrough;
};

/** The context of a slot of one call to action. */
export type BlockHeroActionContext = BlockHeroContext & { action: Link };

/**
 * Slots of the hero block, one to a section: `body` replaces what renders
 * the tree, `actions` the calls to action, and `media` the picture.
 * `actionLabel` replaces the text of one call to action.
 */
export type BlockHeroSlots = {
  body?: (props: BlockHeroContext) => VNode[];
  actions?: (props: BlockHeroContext) => VNode[];
  actionLabel?: (props: BlockHeroActionContext) => VNode[];
  media?: (props: BlockHeroContext) => VNode[];
};
