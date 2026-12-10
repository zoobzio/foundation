import type { Text } from "@zoobzio/kit";
import type { FabEmits, FabProps } from "./fab";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  RenderedIter,
} from "../passthrough";
import type { Definition } from "../definition";
import type { Entry, Events, Service } from "@zoobzio/pdf";
import type { ToolbarRootProps, ToolbarSeparatorProps } from "reka-ui";
import type {
  ButtonHTMLAttributes,
  FormHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  VNode,
} from "vue";

/**
 * What a tool does when pressed. A `toggle` is on or off and reports
 * `aria-pressed` (a fit mode, the pointer's tool, the outline's panel); an
 * `action` runs once (a page turn, a zoom step, a download) and is never
 * pressed.
 */
export type PdfToolKind = "toggle" | "action";

/**
 * The groups of the toolbar, in order: the outline's panel, the pages,
 * the zoom, the view's rotation, the pointer's tools, and the document
 * (download, print). A separator stands between one group and the next.
 */
export type PdfToolGroup =
  | "panels"
  | "pages"
  | "zoom"
  | "view"
  | "pointer"
  | "document";

/**
 * One tool of the toolbar: a button over one command of the service.
 * `key` names it (`previous`, `zoomIn`, `fit-width`, `pan`, `download`);
 * `active` follows the viewer; `disabled` says the command would not
 * apply (the next page on the last one, printing with no printer).
 */
export interface PdfTool {
  key: string;
  label: Text;
  kind: PdfToolKind;
  group: PdfToolGroup;
  active: boolean;
  disabled: boolean;
  run: () => void;
}

/**
 * One group of the toolbar as rendered: its name and its tools, in order.
 * Only groups that hold a tool are rendered.
 */
export interface PdfGroup {
  name: PdfToolGroup;
  tools: PdfTool[];
}

/**
 * The parts of the viewer that accept passthrough. `toolbar` is reka's
 * toolbar root, which gives the controls one tab stop and arrow-key
 * focus; `separator` is the divider between two groups; `tool` is each
 * button, built per tool, a Fab rendered through `Primitive` with the
 * tool's label as its accessible name; `pager` is the form around the
 * page's number and `page` its input; `zoom` is the zoom's readout;
 * `search` is the search's form, `query` its input, `count` its tally of
 * hits, and `hit` each of its two buttons, built per direction; `body`
 * holds the outline and the pages; `outline` is the outline's panel and
 * `entry` each of its rows, built per entry, with `twist` the button
 * that shows what is under one; `stage` is the element the pages are
 * drawn in, which the consumer's CSS gives a height; `notice` is what
 * stands in for the pages while there are none, by status; `unlock` is
 * the form a locked document asks its password with, and `password` its
 * input.
 */
export type PdfPassthrough = {
  toolbar: Passthrough<ToolbarRootProps & HTMLAttributes>;
  separator: PassthroughIter<PdfGroup, ToolbarSeparatorProps & HTMLAttributes>;
  tool: RenderedIter<PdfTool, FabProps & ButtonHTMLAttributes, FabEmits>;
  pager: Passthrough<FormHTMLAttributes>;
  page: Passthrough<InputHTMLAttributes>;
  zoom: Passthrough<HTMLAttributes>;
  search: Passthrough<FormHTMLAttributes>;
  query: Passthrough<InputHTMLAttributes>;
  count: Passthrough<HTMLAttributes>;
  hit: PassthroughIter<PdfDirection, ButtonHTMLAttributes>;
  body: Passthrough<HTMLAttributes>;
  outline: Passthrough<HTMLAttributes>;
  entry: PassthroughIter<Entry, ButtonHTMLAttributes>;
  twist: PassthroughIter<Entry, ButtonHTMLAttributes>;
  stage: Passthrough<HTMLAttributes>;
  notice: Passthrough<HTMLAttributes>;
  unlock: Passthrough<FormHTMLAttributes>;
  password: Passthrough<InputHTMLAttributes>;
};

/** Which way a search's button moves between hits. */
export type PdfDirection = "previous" | "next";

/**
 * Props of the viewer: the headless service plus passthrough. `name` is
 * the file name a download is saved under. The viewer owns no feature
 * state but which panel is open. The service's state container must be
 * reactive for the toolbar to follow the document.
 */
export type PdfProps<I, O> = {
  service: Service<I, O>;
  name?: string;
  pt?: PT<PdfPassthrough>;
};

/**
 * Emits of the viewer: the service's domain events, relayed with the
 * service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc` must
 * fold the emit keys statically for `defineEmits`. `PDF_EVENTS` names the
 * relayed subset and is checked against these keys.
 */
export type PdfEmits = {
  loaded: Events["loaded"];
  failed: Events["failed"];
  closed: Events["closed"];
};

/**
 * The viewer's view model, served to `defineExpose` and the slots.
 */
export type PdfContext<I, O> = {
  pdf: Service<I, O>;
  tools: PdfTool[];
  groups: PdfGroup[];
  /** Whether the outline's panel is open. */
  outlined: boolean;
  /** Opens or shuts the outline's panel; with no `open`, the other of what it is. */
  outline: (open?: boolean) => void;
  el: HTMLDivElement | null;
  settings: PdfPassthrough;
};

/**
 * Slots of the viewer. `toolbar` replaces the whole toolbar; `separator`
 * replaces the divider before a group, given the group; `tool` replaces
 * one button, given the tool, roving focus included; `toolPrepend`,
 * `toolLabel`, and `toolAppend` fill the button, so a label slot that
 * draws an icon makes the button icon-only while the tool's label stays
 * its accessible name. `pager` replaces the page's number and count, and
 * `zoom` the zoom's readout; `search` replaces the search's form, and
 * `hitLabel` fills each of its two buttons, given the direction;
 * `outline` replaces the outline's panel, and `entry` fills a row of it,
 * given the entry, with `twistLabel` filling the button that shows what
 * is under one. `layers` adds to what is drawn on each page, above the
 * viewer's own layers, and `overlay` to what floats over the pages; both
 * render inside EmbedPDF's stage, so its composables work in them.
 * `idle`, `loading`, `error`, and `locked` each replace what stands in
 * for the pages in that status; `passwordLabel` and `unlockLabel` fill
 * the default form of a locked document.
 */
export type PdfSlots<I, O> = {
  toolbar?: (props: PdfContext<I, O>) => VNode[];
  separator?: (props: PdfContext<I, O> & { group: PdfGroup }) => VNode[];
  tool?: (props: PdfContext<I, O> & { tool: PdfTool }) => VNode[];
  toolPrepend?: (props: PdfContext<I, O> & { tool: PdfTool }) => VNode[];
  toolLabel?: (props: PdfContext<I, O> & { tool: PdfTool }) => VNode[];
  toolAppend?: (props: PdfContext<I, O> & { tool: PdfTool }) => VNode[];
  pager?: (props: PdfContext<I, O>) => VNode[];
  zoom?: (props: PdfContext<I, O>) => VNode[];
  search?: (props: PdfContext<I, O>) => VNode[];
  hitLabel?: (props: PdfContext<I, O> & { direction: PdfDirection }) => VNode[];
  outline?: (props: PdfContext<I, O>) => VNode[];
  entry?: (props: PdfContext<I, O> & { entry: Entry }) => VNode[];
  twistLabel?: (props: PdfContext<I, O> & { entry: Entry }) => VNode[];
  layers?: (props: PdfContext<I, O>) => VNode[];
  overlay?: (props: PdfContext<I, O>) => VNode[];
  idle?: (props: PdfContext<I, O>) => VNode[];
  loading?: (props: PdfContext<I, O>) => VNode[];
  error?: (props: PdfContext<I, O>) => VNode[];
  locked?: (props: PdfContext<I, O>) => VNode[];
  passwordLabel?: (props: PdfContext<I, O>) => VNode[];
  unlockLabel?: (props: PdfContext<I, O>) => VNode[];
};

/**
 * A viewer instance as data: props plus emit listeners.
 */
export type PdfDefinition<I, O> = Definition<PdfProps<I, O>, PdfEmits>;
