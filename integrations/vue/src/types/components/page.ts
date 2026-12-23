import type { BlockRenderers, BlocksProps, BlocksSlots } from "./blocks";
import type { Definition } from "../definition";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  RenderedIter,
} from "../passthrough";
import type {
  AnyBlock,
  Block,
  Context,
  Registry,
  Service as BlocksService,
  Source,
} from "@zoobzio/blocks";
import type {
  Events,
  KindKey,
  Offer,
  Reading,
  RegionOf,
  Service,
  SettingsOf,
  Unread,
} from "@zoobzio/pages";
import type { Component, HTMLAttributes, VNode } from "vue";

/**
 * The layouts, by the key of the kind each draws: the component a page of
 * that kind is drawn by. A layout is handed the page's `config`, through
 * its kind's schema, and its `regions`, a list of blocks under each name
 * the kind draws, and it places each region where it renders the slot of
 * that name. It lays the page out and draws no block itself.
 */
export type PageLayouts = [KindKey] extends [never]
  ? Record<string, Component>
  : Partial<Record<KindKey, Component>>;

/**
 * Props of the layout of one kind: the config as the kind's schema reads
 * it, and the list of each region the kind draws. The lists are there to
 * be asked about, whether a region holds anything; what draws them is the
 * slot of the region's name.
 */
export type PageLayoutProps<K extends KindKey> = {
  config: SettingsOf<K>;
  regions: Record<RegionOf<K>, Block[]>;
};

/** Slots of the layout of one kind: one for each region it draws. */
export type PageLayoutSlots<K extends KindKey> = Record<
  RegionOf<K>,
  () => VNode[]
>;

/**
 * What a region's blocks service is made from: the `name` of the region,
 * the `scope` of the page it is of, which is the page's id, the `id` the
 * service goes by, which holds both, the `source` of its list, and the
 * `context` the page was given, as it stands when it is asked for: what
 * the service's own `context` is, or is laid under.
 *
 * The `source` is the region's list in the draft of the page: the
 * service is handed it as its own `source`, so the draft is the one
 * place the list is held. It reads as empty, and writes nothing, once
 * another page is open.
 */
export type PageRegionSeed = {
  id: string;
  name: string;
  scope: string | undefined;
  source: Source;
  context: () => Partial<Context>;
};

/**
 * One region as the page draws it: its name, the list the page holds
 * under it, and the blocks service that fetches and holds that list.
 */
export type PageRegion = {
  name: string;
  blocks: AnyBlock[];
  service: BlocksService;
};

/**
 * Why a page is not drawn: its `kind` names none there is, its `config`
 * did not pass the kind's schema, or no `layout` draws the kind.
 */
export type PageUnread = {
  stage: Unread["stage"] | "layout";
  /** What the failure says. */
  error: string;
};

/**
 * The parts of the page that accept passthrough. `root` is the element
 * the layout stands in. `layout` is handed to the component that draws
 * the kind, over the config and the regions. Per region: `region` is the
 * element its blocks stand in, and `blocks` the blocks component in it,
 * another through `as`.
 */
export type PagePassthrough = {
  root: Passthrough<HTMLAttributes>;
  layout: (kind: Offer) => Record<string, unknown>;
  region: PassthroughIter<PageRegion, HTMLAttributes>;
  blocks: RenderedIter<PageRegion, BlocksProps>;
};

/**
 * Props of the page: the headless pages service, the layouts that draw
 * its kinds, the adapters that answer the blocks of a region, and
 * passthrough. The page draws the draft of the page the service has
 * open, and owns no state. The service's state container must be
 * reactive for the page to update.
 *
 * Each region is a list the draft holds, and a blocks service fetches.
 * The page makes one service per region, over the draft as the source of
 * its list; `blocks` makes it where the app holds what was fetched, and
 * without one it stands over a container of the page's own.
 */
export type PageProps = {
  service: Service;
  layouts: PageLayouts;
  adapters: Registry;
  /** The renderers of the blocks, over the package's own. */
  renderers?: BlockRenderers;
  /**
   * The context the page's blocks are fetched in: what was captured of
   * where the page is drawn, the parameters of its address, say. Each
   * region's service reads it, and a block whose adapter reads what
   * changed of it is fetched again.
   */
  context?: Partial<Context>;
  /** Makes the blocks service of a region. */
  blocks?: (seed: PageRegionSeed) => BlocksService;
  pt?: PT<PagePassthrough>;
};

/**
 * Emits of the page: the service's domain events, relayed with the
 * service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc` must
 * fold the emit keys statically for `defineEmits`. `PAGE_EVENTS` names
 * the relayed subset and is checked against these keys.
 */
export type PageEmits = {
  initialized: Events["initialized"];
  loaded: Events["loaded"];
  opened: Events["opened"];
  closed: Events["closed"];
  edited: Events["edited"];
  reverted: Events["reverted"];
  saved: Events["saved"];
  stale: Events["stale"];
  created: Events["created"];
  updated: Events["updated"];
  moved: Events["moved"];
  removed: Events["removed"];
  published: Events["published"];
  unpublished: Events["unpublished"];
  failed: Events["failed"];
};

/**
 * The page view model, served to `defineExpose` and the slots.
 */
export type PageContext = {
  pages: Service;
  /** The draft read through its kind, or nothing with no page open. */
  reading: Reading | null;
  /** The kind the page is of, where there is one. */
  kind: Offer | null;
  /** The component that draws the kind, where there is one. */
  layout: Component | null;
  /** The regions the kind draws, in its order, each with its service. */
  regions: PageRegion[];
  /** Why the page is not drawn, where it is not. */
  unread: PageUnread | null;
  /** Fetches every block that nothing is held for yet. */
  init: () => Promise<void>;
  el: HTMLDivElement | null;
  settings: PagePassthrough;
};

/** The context of a slot of one region. */
export type PageRegionContext = PageContext & { region: PageRegion };

/**
 * Slots of the page. `region` replaces what a region is drawn with, the
 * blocks by default; `pending` and `failed` are those blocks' own.
 * `unread` is what shows for a page that cannot be drawn, and `empty`
 * what shows with no page open; both are empty by default.
 */
export type PageSlots = {
  region?: (props: PageRegionContext) => VNode[];
  pending?: BlocksSlots["pending"];
  failed?: BlocksSlots["failed"];
  unread?: (props: PageContext) => VNode[];
  empty?: (props: PageContext) => VNode[];
};

/**
 * A page instance as data: props plus emit listeners.
 */
export type PageDefinition = Definition<PageProps, PageEmits>;
