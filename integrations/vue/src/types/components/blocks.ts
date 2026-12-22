import type { BlockCalendarContent, BlockCalendarDraw } from "./block-calendar";
import type { BlockCardsContent, BlockCardsDraw } from "./block-cards";
import type { BlockEmbedContent, BlockEmbedDraw } from "./block-embed";
import type { BlockHeroContent, BlockHeroDraw } from "./block-hero";
import type { BlockListContent, BlockListDraw } from "./block-list";
import type {
  BlockProseContent,
  BlockProseDocumentProps,
  BlockProseDraw,
} from "./block-prose";
import type { BlockBrowserContent, BlockBrowserDraw } from "./block-browser";
import type { BlockExplorerContent, BlockExplorerDraw } from "./block-explorer";
import type { BlockGalleryContent, BlockGalleryDraw } from "./block-gallery";
import type { BlockTableContent, BlockTableDraw } from "./block-table";
import type { BlockTimelineContent, BlockTimelineDraw } from "./block-timeline";
import type { SearchMode } from "./text-search";
import type { Definition } from "../definition";
import type { Passthrough, PassthroughIter, PT } from "../passthrough";
import type { Events, RendererKey, Resolved, Service } from "@zoobzio/blocks";
import type { Service as EditorService } from "@zoobzio/editor";
import type { Root } from "hast";
import type { Component, HTMLAttributes, VNode } from "vue";
import type { ZodObject } from "zod";

/**
 * The renderers the package ships, by key: what each draws and every
 * setting it has. An adapter names one of them, and its fetch is checked
 * against the `props`; a block's `draw` is checked against the `draw`.
 * An app adds its own renderers to the same interface.
 */
declare module "@zoobzio/blocks" {
  interface Renderers {
    prose: { props: BlockProseContent; draw: BlockProseDraw };
    hero: { props: BlockHeroContent; draw: BlockHeroDraw };
    cards: { props: BlockCardsContent; draw: BlockCardsDraw };
    list: { props: BlockListContent; draw: BlockListDraw };
    embed: { props: BlockEmbedContent; draw: BlockEmbedDraw };
    calendar: { props: BlockCalendarContent; draw: BlockCalendarDraw };
    timeline: { props: BlockTimelineContent; draw: BlockTimelineDraw };
    table: { props: BlockTableContent; draw: BlockTableDraw };
    gallery: { props: BlockGalleryContent; draw: BlockGalleryDraw };
    explorer: { props: BlockExplorerContent; draw: BlockExplorerDraw };
    browser: { props: BlockBrowserContent; draw: BlockBrowserDraw };
  }
}

/**
 * The search of a block over a dataset: `show` is whether it is drawn,
 * where the dataset has one, and `mode` what it is drawn as, `query` the
 * autocomplete over the dataset's fields and its free text, and `text` a
 * plain input that searches the free text as it is typed. Under `text`
 * the clauses a block starts from are not shown, and stand whatever is
 * typed.
 */
export type BlockSearchDraw = {
  show: boolean;
  mode: SearchMode;
};

/** A picture: where it loads from, and what it shows, in words. */
export type BlockMedia = {
  src: string;
  alt: string;
};

/**
 * The body of a card or an entry: plain text, or rich text as an HTML
 * tree.
 */
export type BlockBody = string | Root;

/**
 * The editor of a block's rich text, while it is written where it is
 * drawn: its service, over the tree the block draws.
 */
export type BlockWriter = EditorService<Root, Root>;

/**
 * What draws the editor of a block's rich text, as the block holds it:
 * a component that serves `activate` on its `ctx`, as the package's
 * editor does, is turned on as it is drawn.
 */
export type BlockWriterSurface = { ctx?: { activate?: () => void } };

/** Props of what renders a body that is a tree. */
export type BlockProseDocument = BlockProseDocumentProps;

/**
 * A renderer as the blocks hold it: the component that draws a block,
 * and the schema of the settings a block's `draw` may hold. The component
 * is handed what the block's adapter fetched as its props, and the
 * block's `draw`. The schema is of a `draw` as a block stores it, every
 * setting optional at every depth: what a builder makes the form of a
 * block's settings from.
 *
 * `editable` says the component is edited where it is drawn: it takes
 * an `editing` prop, and emits `edit` with what was changed of its
 * props, the members that were edited alone. The blocks hand it neither
 * unless they are being edited and the block's adapter has a `write`
 * to store the change with.
 */
export type BlockRenderer = {
  component: Component;
  draw?: ZodObject;
  editable?: boolean;
};

/**
 * The renderers, by key. The package's own are under their keys already.
 * An entry here adds a renderer, or is laid over one of the package's,
 * member by member: a `component` alone takes the place of the package's
 * and keeps its `draw` schema.
 */
export type BlockRenderers = Partial<
  Record<RendererKey, Partial<BlockRenderer>>
>;

/**
 * One block as the blocks render it: the block as the service resolves
 * it, the component that draws it, where there is one, and whether it is
 * drawn: it has a component, and props are held for it. `editable` is
 * whether it can be edited where it is drawn: its renderer is, and its
 * adapter has a `write`.
 */
export type BlockView = Resolved & {
  component: Component | null;
  drawn: boolean;
  editable: boolean;
};

/**
 * The parts of the blocks that accept passthrough. `root` is the element
 * the rows stand in, and `block` the row of each block. `renderer` is
 * handed to the component that draws a block, over what was fetched for
 * it: a `pt` of the component's own, or a prop no payload can carry.
 */
export type BlocksPassthrough = {
  root: Passthrough<HTMLAttributes>;
  block: PassthroughIter<BlockView, HTMLAttributes>;
  renderer: (block: BlockView) => Record<string, unknown>;
};

/**
 * Props of the blocks: the headless service, the renderers over the
 * package's own, whether the blocks are being edited, and passthrough.
 * The blocks own no state. The service's state container must be reactive
 * for the blocks to update.
 */
export type BlocksProps = {
  service: Service;
  renderers?: BlockRenderers;
  /**
   * Whether the blocks are drawn to be edited: the root carries
   * `data-editing`, for a stylesheet to make room for a builder's chrome,
   * and a block that is `editable` is handed `editing`, and what it
   * emits as `edit` is written to its payload through the service's
   * `write`. Every other block draws as it does otherwise.
   */
  editing?: boolean;
  pt?: PT<BlocksPassthrough>;
};

/**
 * Emits of the blocks: the service's domain events, relayed with the
 * service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc` must
 * fold the emit keys statically for `defineEmits`. `BLOCKS_EVENTS` names
 * the relayed subset and is checked against these keys.
 */
export type BlocksEmits = {
  initialized: Events["initialized"];
  loaded: Events["loaded"];
  inserted: Events["inserted"];
  moved: Events["moved"];
  removed: Events["removed"];
  updated: Events["updated"];
  fetched: Events["fetched"];
  failed: Events["failed"];
};

/**
 * The blocks view model, served to `defineExpose` and the slots.
 */
export type BlocksContext = {
  blocks: Service;
  /** The blocks in order, each with the component that draws it. */
  items: BlockView[];
  el: HTMLDivElement | null;
  settings: BlocksPassthrough;
};

/** The context of a slot of one block. */
export type BlockContext = BlocksContext & { block: BlockView };

/**
 * Slots of the blocks. `block` replaces what a row draws its block with,
 * whatever the block's standing. `blockPrepend` and `blockAppend` add to
 * a row before and after its block: the slots a builder draws its own
 * chrome in. `pending` is what a row shows while nothing is held for its
 * block yet, and `failed` what it shows for a block that failed or that
 * nothing draws; both are empty by default. `empty` is what shows with no
 * block.
 */
export type BlocksSlots = {
  block?: (props: BlockContext) => VNode[];
  blockPrepend?: (props: BlockContext) => VNode[];
  blockAppend?: (props: BlockContext) => VNode[];
  pending?: (props: BlockContext) => VNode[];
  failed?: (props: BlockContext) => VNode[];
  empty?: (props: BlocksContext) => VNode[];
};

/**
 * A blocks instance as data: props plus emit listeners.
 */
export type BlocksDefinition = Definition<BlocksProps, BlocksEmits>;
