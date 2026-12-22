import type { DeepPartial } from "@zoobzio/blocks";
import type {
  BlockMediaInputEmits,
  BlockMediaInputProps,
} from "./block-media-input";
import type {
  BlockBody,
  BlockMedia,
  BlockProseDocument,
  BlockWriter,
} from "./blocks";
import type { EditorEmits, EditorProps } from "./editor";
import type { PopoverEmits, PopoverProps } from "./popover";
import type { Link, LinkProps, LinkTarget } from "../common";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  RenderedIter,
} from "../passthrough";
import type { Root } from "hast";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ImgHTMLAttributes,
  VNode,
} from "vue";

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
 * What an edit of the cards block changed of what it draws: its
 * `heading`, where `undefined` is one that was emptied, or its `items`,
 * every card as the block was handed it with the one that was edited
 * changed. The members that were edited alone.
 */
export type BlockCardsEdit = Partial<
  Pick<BlockCardsContent, "heading" | "items">
>;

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
 *
 * The rest are drawn only while the block is edited. `editor` is the
 * editor a body that is a tree is written in, built for the service of
 * the tree. Per card: `mediaTrigger` is the button its picture stands
 * in, `mediaPopover` the popover it opens, and `mediaInput` what the
 * popover holds, the package's media input or through `as` any component
 * that takes a `modelValue` of a picture and emits `update:modelValue`.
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
  editor: RenderedIter<BlockWriter, EditorProps<Root, Root>, EditorEmits>;
  mediaTrigger: PassthroughIter<BlockCardItem, ButtonHTMLAttributes>;
  mediaPopover: RenderedIter<BlockCardItem, PopoverProps, PopoverEmits>;
  mediaInput: RenderedIter<
    BlockCardItem,
    BlockMediaInputProps,
    BlockMediaInputEmits
  >;
};

/**
 * Props of the cards block: what it draws, its settings over the
 * defaults, whether it is being edited, and passthrough.
 */
export type BlockCardsProps = BlockCardsContent & {
  draw?: DeepPartial<BlockCardsDraw>;
  /**
   * Whether the block is edited where it is drawn. Its heading and each
   * plain text of a card are written in place, a body that is a tree
   * opens the editor over it, and a card's picture opens a popover that
   * names another. A title is drawn as text and not as its link, which
   * is the form's, as the call to action is. The block holds nothing of
   * what is edited: it emits `edit`, and draws what it is handed back.
   */
  editing?: boolean;
  pt?: PT<BlockCardsPassthrough>;
};

/**
 * Emits of the cards block. `edit` is what an edit changed of what the
 * block draws: a plain text as its element is left, a body that is a
 * tree with each change of it, and a picture once it is applied.
 */
export type BlockCardsEmits = {
  edit: [content: BlockCardsEdit];
};

/**
 * The cards block view model, served to `defineExpose` and the slots.
 */
export type BlockCardsContext = {
  heading?: string;
  items: BlockCardItem[];
  action?: Link;
  draw: BlockCardsDraw;
  /** Whether the block is edited where it is drawn. */
  editing: boolean;
  /** The editor of a card's body, while one is being written. */
  editor: BlockWriter | null;
  /** The key of the card whose body is being written. */
  writing: string | null;
  /** The key of the card whose picture's popover is open. */
  picking: string | null;
  /** Closes the editor of a card's body. */
  done: () => void;
  el: HTMLElement | null;
  settings: BlockCardsPassthrough;
};

/** The context of a slot of one card. */
export type BlockCardContext = BlockCardsContext & { item: BlockCardItem };

/**
 * Slots of the cards block. `heading` and `action` replace the block's
 * own. `card` replaces a card whole: the slot a consumer draws its own
 * card in. The rest replace one region of a card each. `mediaEmpty` is
 * what stands where a card's picture would, while a card with none is
 * edited. A region that is replaced is not edited where it is drawn.
 */
export type BlockCardsSlots = {
  heading?: (props: BlockCardsContext) => VNode[];
  card?: (props: BlockCardContext) => VNode[];
  media?: (props: BlockCardContext) => VNode[];
  mediaEmpty?: (props: BlockCardContext) => VNode[];
  eyebrow?: (props: BlockCardContext) => VNode[];
  title?: (props: BlockCardContext) => VNode[];
  subtitle?: (props: BlockCardContext) => VNode[];
  body?: (props: BlockCardContext) => VNode[];
  footer?: (props: BlockCardContext) => VNode[];
  action?: (props: BlockCardsContext) => VNode[];
  actionLabel?: (props: BlockCardsContext) => VNode[];
};
