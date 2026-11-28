import type { DeepPartial } from "@zoobzio/blocks";
import type { BlockMedia } from "./blocks";
import type { HeroProps } from "./hero";
import type { Link } from "../common";
import type { Passthrough, PT, Rendered } from "../passthrough";
import type { ImgHTMLAttributes, VNode } from "vue";

/**
 * What the hero block draws: the hero's own, a tagline with the part of
 * it that is highlighted, a description, and a call to action, beside a
 * picture. What an adapter's fetch answers with.
 */
export type BlockHeroContent = {
  tagline: string;
  taglineHighlight?: string;
  description?: string;
  action?: Link;
  media?: BlockMedia;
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
 * The parts of the hero block that accept passthrough. `hero` is the hero
 * the block renders, another component through `as`; `media` is the
 * picture.
 */
export type BlockHeroPassthrough = {
  hero: Rendered<HeroProps>;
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
 */
export type BlockHeroContext = BlockHeroContent & {
  draw: BlockHeroDraw;
  settings: BlockHeroPassthrough;
};

/**
 * Slots of the hero block. `media` replaces the picture.
 */
export type BlockHeroSlots = {
  media?: (props: BlockHeroContext) => VNode[];
};
