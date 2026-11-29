import type { DeepPartial } from "@zoobzio/blocks";
import type { BlockBody, BlockMedia, BlockProseDocument } from "./blocks";
import type { Link, LinkProps, LinkTarget } from "../common";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  RenderedIter,
} from "../passthrough";
import type { HTMLAttributes, ImgHTMLAttributes, VNode } from "vue";

/**
 * One card: named regions an adapter maps what it has onto. A sermon's
 * date is an `eyebrow`, its speaker a `subtitle`; a person's role is a
 * `subtitle` and nothing is an `eyebrow`. Only the title is required.
 * With a `link` the title is an anchor to it. `key` tells the cards
 * apart; without one a card is told by its place.
 */
export type BlockCard = {
  key?: string;
  media?: BlockMedia;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  body?: BlockBody;
  footer?: string;
  link?: LinkTarget;
};

/**
 * What the cards block draws: cards, under a heading and over a call to
 * action, each optional. What an adapter's fetch answers with.
 */
export type BlockCardsContent = {
  heading?: string;
  items: BlockCard[];
  action?: Link;
};

/**
 * Every setting of the cards block, each carried as a `data-` attribute
 * for a stylesheet to read. `columns` is how many cards stand in a row,
 * or `auto` for as many as fit, each a string, as a select writes one and
 * the attribute carries one; `media` is where a card's picture stands.
 */
export type BlockCardsDraw = {
  columns: "auto" | "1" | "2" | "3" | "4";
  media: "top" | "start";
};

/** A card as rendered: the card, and the key it is told by. */
export type BlockCardItem = BlockCard & { key: string };

/**
 * The parts of the cards block that accept passthrough. `root` is the
 * block's element, `heading` its heading, `items` the list of the cards,
 * and `action` the anchor of its call to action. Per card: `card` is its
 * element, `media` its picture, `link` the anchor its title is with a
 * link, and `body` what renders a body that is a tree.
 */
export type BlockCardsPassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  items: Passthrough<HTMLAttributes>;
  card: PassthroughIter<BlockCardItem, HTMLAttributes>;
  media: PassthroughIter<BlockCardItem, ImgHTMLAttributes>;
  link: PassthroughIter<BlockCardItem, LinkProps>;
  body: RenderedIter<BlockCardItem, BlockProseDocument>;
  action: Passthrough<LinkProps>;
};

/**
 * Props of the cards block: what it draws, its settings over the
 * defaults, and passthrough.
 */
export type BlockCardsProps = BlockCardsContent & {
  draw?: DeepPartial<BlockCardsDraw>;
  pt?: PT<BlockCardsPassthrough>;
};

/**
 * The cards block view model, served to `defineExpose` and the slots.
 */
export type BlockCardsContext = {
  heading?: string;
  items: BlockCardItem[];
  action?: Link;
  draw: BlockCardsDraw;
  el: HTMLElement | null;
  settings: BlockCardsPassthrough;
};

/** The context of a slot of one card. */
export type BlockCardContext = BlockCardsContext & { item: BlockCardItem };

/**
 * Slots of the cards block. `heading` and `action` replace the block's
 * own. `card` replaces a card whole: the slot a consumer draws its own
 * card in. The rest replace one region of a card each.
 */
export type BlockCardsSlots = {
  heading?: (props: BlockCardsContext) => VNode[];
  card?: (props: BlockCardContext) => VNode[];
  media?: (props: BlockCardContext) => VNode[];
  eyebrow?: (props: BlockCardContext) => VNode[];
  title?: (props: BlockCardContext) => VNode[];
  subtitle?: (props: BlockCardContext) => VNode[];
  body?: (props: BlockCardContext) => VNode[];
  footer?: (props: BlockCardContext) => VNode[];
  action?: (props: BlockCardsContext) => VNode[];
  actionLabel?: (props: BlockCardsContext) => VNode[];
};
