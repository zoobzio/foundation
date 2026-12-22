import type { DeepPartial } from "@zoobzio/blocks";
import type {
  BlockMediaInputEmits,
  BlockMediaInputProps,
} from "./block-media-input";
import type { BlockMedia, BlockProseDocument } from "./blocks";
import type { EditorEmits, EditorProps } from "./editor";
import type { PopoverEmits, PopoverProps } from "./popover";
import type { Link, LinkProps } from "../common";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  Rendered,
  RenderedIter,
} from "../passthrough";
import type { Service as EditorService } from "@zoobzio/editor";
import type { Root } from "hast";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ImgHTMLAttributes,
  VNode,
} from "vue";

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
 * What an edit of the hero block changed of what it draws: its `body`,
 * as it was written, or its `media`, where `undefined` is a picture
 * that was taken away. The members that were edited alone.
 */
export type BlockHeroEdit = Partial<Pick<BlockHeroContent, "body" | "media">>;

/** The editor of the hero block's body: its service, over the tree. */
export type BlockHeroEditor = EditorService<Root, Root>;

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
 *
 * The rest are drawn only while the block is edited. `editor` is the
 * editor the body is written in, built for the service of the tree.
 * `mediaTrigger` is the button the picture stands in, built for the
 * picture, or for none where the block has none, `mediaPopover`
 * the popover it opens, and `mediaInput` what the popover holds: the
 * package's media input, or through `as` any component that takes a
 * `modelValue` of a picture and emits `update:modelValue`, an app's
 * own that uploads one, say.
 */
export type BlockHeroPassthrough = {
  root: Passthrough<HTMLAttributes>;
  body: Rendered<BlockProseDocument>;
  actions: Passthrough<HTMLAttributes>;
  link: PassthroughIter<Link, LinkProps>;
  media: Passthrough<ImgHTMLAttributes>;
  editor: RenderedIter<BlockHeroEditor, EditorProps<Root, Root>, EditorEmits>;
  mediaTrigger: PassthroughIter<BlockMedia | undefined, ButtonHTMLAttributes>;
  mediaPopover: Rendered<PopoverProps, PopoverEmits>;
  mediaInput: Rendered<BlockMediaInputProps, BlockMediaInputEmits>;
};

/**
 * Props of the hero block: what it draws, its settings over the
 * defaults, whether it is being edited, and passthrough.
 */
export type BlockHeroProps = BlockHeroContent & {
  draw?: DeepPartial<BlockHeroDraw>;
  /**
   * Whether the block is edited where it is drawn: a click on its body
   * opens the editor over the text, and its picture opens a popover that
   * names another. The block holds nothing of what is edited: it emits
   * `edit`, and draws what it is handed back.
   */
  editing?: boolean;
  pt?: PT<BlockHeroPassthrough>;
};

/**
 * Emits of the hero block. `edit` is what an edit changed of what the
 * block draws, as it is made: the body with each change of the text, and
 * the picture once it is applied.
 */
export type BlockHeroEmits = {
  edit: [content: BlockHeroEdit];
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
  /** Whether the block is edited where it is drawn. */
  editing: boolean;
  /** The editor of the body, while it is being written. */
  editor: BlockHeroEditor | null;
  /** Whether the popover of the picture is open. */
  picking: boolean;
  /** Opens the editor over the body. Nothing unless the block is edited. */
  write: () => void;
  /** Closes the editor of the body. */
  done: () => void;
  el: HTMLElement | null;
  settings: BlockHeroPassthrough;
};

/** The context of a slot of one call to action. */
export type BlockHeroActionContext = BlockHeroContext & { action: Link };

/**
 * Slots of the hero block, one to a section: `body` replaces what renders
 * the tree, `actions` the calls to action, and `media` the picture.
 * `actionLabel` replaces the text of one call to action. `mediaEmpty`
 * is what stands where the picture would, while a block with none is
 * edited, and `mediaInput` replaces what the picture's popover holds.
 */
export type BlockHeroSlots = {
  body?: (props: BlockHeroContext) => VNode[];
  actions?: (props: BlockHeroContext) => VNode[];
  actionLabel?: (props: BlockHeroActionContext) => VNode[];
  media?: (props: BlockHeroContext) => VNode[];
  mediaEmpty?: (props: BlockHeroContext) => VNode[];
  mediaInput?: (props: BlockHeroContext) => VNode[];
};
