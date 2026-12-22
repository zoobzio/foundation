import type { DeepPartial } from "@zoobzio/blocks";
import type { Components } from "@prosary/vue";
import type { BlockWriter } from "./blocks";
import type { EditorEmits, EditorProps } from "./editor";
import type { TocProps } from "./toc";
import type { TocLink } from "../common";
import type { Root } from "hast";
import type { Passthrough, PT, Rendered, RenderedIter } from "../passthrough";
import type { HTMLAttributes, VNode } from "vue";

/**
 * What the prose block draws: rich text as an HTML tree, the form `hast`
 * names. What an adapter's fetch answers with.
 */
export type BlockProseContent = {
  tree: Root;
};

/**
 * What an edit of the prose block changed of what it draws: its `tree`,
 * as it was written.
 */
export type BlockProseEdit = Partial<BlockProseContent>;

/** The editor of the prose block's text: its service, over the tree. */
export type BlockProseEditor = BlockWriter;

/**
 * Every setting of the prose block. `width` is the measure the text runs
 * to, carried as `data-width` for a stylesheet to read. `toc` draws a
 * table of contents of the text's headings before it, for a stylesheet
 * to set beside it; the block carries `data-toc` while it draws one.
 */
export type BlockProseDraw = {
  width: "narrow" | "normal" | "wide";
  toc: boolean;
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
 * `as`. `toc` renders the table of contents: the package's by default,
 * over the entries of the tree's headings, or another component through
 * `as`. `editor` is drawn only while the block is edited: the editor the
 * text is written in, built for the service of the tree.
 */
export type BlockProsePassthrough = {
  root: Passthrough<HTMLAttributes>;
  document: Rendered<BlockProseDocumentProps>;
  toc: Rendered<TocProps>;
  editor: RenderedIter<BlockProseEditor, EditorProps<Root, Root>, EditorEmits>;
};

/**
 * Props of the prose block: what it draws, its settings over the
 * defaults, whether it is being edited, and passthrough.
 */
export type BlockProseProps = BlockProseContent & {
  draw?: DeepPartial<BlockProseDraw>;
  /**
   * Whether the block is edited where it is drawn: a click on its text
   * opens the editor over it. The block holds nothing of what is edited:
   * it emits `edit`, and draws what it is handed back. While it is, the
   * text stands in a `div` (`f-block-prose-body`) whether the block
   * draws its contents or not.
   */
  editing?: boolean;
  pt?: PT<BlockProsePassthrough>;
};

/**
 * Emits of the prose block. `edit` is what an edit changed of what the
 * block draws, as it is made: the tree with each change of the text.
 */
export type BlockProseEmits = {
  edit: [content: BlockProseEdit];
};

/**
 * The prose block view model, served to `defineExpose` and the slots.
 * `entries` is the table of contents the block draws: one entry per
 * heading of the tree, and none where the draw has no `toc`.
 */
export type BlockProseContext = {
  tree: Root;
  draw: BlockProseDraw;
  entries: TocLink[];
  /** Whether the block is edited where it is drawn. */
  editing: boolean;
  /** The editor of the text, while it is being written. */
  editor: BlockProseEditor | null;
  /** Opens the editor over the text. Nothing unless the block is edited. */
  write: () => void;
  /** Closes the editor of the text. */
  done: () => void;
  el: HTMLElement | null;
  settings: BlockProsePassthrough;
};

/**
 * Slots of the prose block. `document` replaces what renders the tree,
 * and `toc` what renders the table of contents.
 */
export type BlockProseSlots = {
  document?: (props: BlockProseContext) => VNode[];
  toc?: (props: BlockProseContext) => VNode[];
};
