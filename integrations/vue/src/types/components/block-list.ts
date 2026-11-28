import type { DeepPartial } from "@zoobzio/blocks";
import type { BlockBody, BlockProseDocument } from "./blocks";
import type { Link, LinkProps, LinkTarget } from "../common";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  RenderedIter,
} from "../passthrough";
import type { HTMLAttributes, LiHTMLAttributes, VNode } from "vue";

/**
 * One entry of a list: named regions an adapter maps what it has onto,
 * as a card's are, with a time in place of a picture. `time` is an
 * ISO 8601 date or date-time, drawn as the block's settings read it. Only
 * the title is required. With a `link` the title is an anchor to it.
 * `key` tells the entries apart; without one an entry is told by its
 * place.
 */
export type BlockListEntry = {
  key?: string;
  time?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  body?: BlockBody;
  footer?: string;
  link?: LinkTarget;
};

/**
 * What the list block draws: entries, one to a row, under a heading and
 * over a call to action, each optional. What an adapter's fetch answers
 * with.
 */
export type BlockListContent = {
  heading?: string;
  items: BlockListEntry[];
  action?: Link;
};

/** How much of a date or a time is written, or none of it. */
export type BlockTimeStyle = "full" | "long" | "medium" | "short" | "none";

/**
 * Every setting of the list block. `ordered` makes the list a numbered
 * one. `time` is how an entry's time reads: the locale and the zone it is
 * read in, and how much of its date and of its time is written.
 */
export type BlockListDraw = {
  ordered: boolean;
  time: {
    locale: string;
    zone: string;
    date: BlockTimeStyle;
    time: BlockTimeStyle;
  };
};

/**
 * An entry as rendered: the entry, the key it is told by, and its time
 * as text and as the instant it is. An entry with no time, or one that
 * does not read as a time, has neither.
 */
export type BlockListItem = Omit<BlockListEntry, "time"> & {
  key: string;
  time: string;
  datetime: string | undefined;
};

/**
 * The parts of the list block that accept passthrough. `root` is the
 * block's element, `heading` its heading, `items` the list, and `action`
 * the anchor of its call to action. Per entry: `item` is its element,
 * `link` the anchor its title is with a link, and `body` what renders a
 * body that is a tree.
 */
export type BlockListPassthrough = {
  root: Passthrough<HTMLAttributes>;
  heading: Passthrough<HTMLAttributes>;
  items: Passthrough<HTMLAttributes>;
  item: PassthroughIter<BlockListItem, LiHTMLAttributes>;
  link: PassthroughIter<BlockListItem, LinkProps>;
  body: RenderedIter<BlockListItem, BlockProseDocument>;
  action: Passthrough<LinkProps>;
};

/**
 * Props of the list block: what it draws, its settings over the
 * defaults, and passthrough.
 */
export type BlockListProps = BlockListContent & {
  draw?: DeepPartial<BlockListDraw>;
  pt?: PT<BlockListPassthrough>;
};

/**
 * The list block view model, served to `defineExpose` and the slots.
 */
export type BlockListContext = {
  heading?: string;
  items: BlockListItem[];
  action?: Link;
  draw: BlockListDraw;
  el: HTMLElement | null;
  settings: BlockListPassthrough;
};

/** The context of a slot of one entry. */
export type BlockListItemContext = BlockListContext & { item: BlockListItem };

/**
 * Slots of the list block. `heading` and `action` replace the block's
 * own. `item` replaces an entry whole. The rest replace one region of an
 * entry each.
 */
export type BlockListSlots = {
  heading?: (props: BlockListContext) => VNode[];
  item?: (props: BlockListItemContext) => VNode[];
  time?: (props: BlockListItemContext) => VNode[];
  eyebrow?: (props: BlockListItemContext) => VNode[];
  title?: (props: BlockListItemContext) => VNode[];
  subtitle?: (props: BlockListItemContext) => VNode[];
  body?: (props: BlockListItemContext) => VNode[];
  footer?: (props: BlockListItemContext) => VNode[];
  action?: (props: BlockListContext) => VNode[];
  actionLabel?: (props: BlockListContext) => VNode[];
};
