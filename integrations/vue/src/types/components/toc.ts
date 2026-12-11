import type { LinkProps, TocLink } from "../common";
import type { Passthrough, PassthroughIter, PT } from "../passthrough";
import type { Definition } from "../definition";
import type { HTMLAttributes, VNode } from "vue";

/**
 * The parts of the table of contents that accept passthrough. `root` is
 * its element. `link` is the anchor of an entry, built per entry: an
 * anchor to the entry's heading by default.
 */
export type TocPassthrough = {
  root: Passthrough<HTMLAttributes>;
  link: PassthroughIter<TocLink, LinkProps>;
};

/**
 * Props of the table of contents. `entries` are listed flat, in order,
 * each indented by its `depth`. `label` is its title and its accessible
 * name. `offset` is how many pixels of the top of the page are covered,
 * for telling which entries are on screen; the document's
 * `scroll-padding-top` where left out.
 */
export type TocProps = {
  entries: TocLink[];
  label?: string;
  offset?: number;
  pt?: PT<TocPassthrough>;
};

/**
 * The table of contents view model, served to `defineExpose` and the
 * slots. `active` is the ids of the entries on screen.
 */
export type TocContext = {
  entries: TocLink[];
  label: string;
  active: readonly string[];
  el: HTMLElement | null;
  settings: TocPassthrough;
};

/**
 * The context of a slot of one entry: the entry, and whether it is on
 * screen.
 */
export type TocEntryContext = TocContext & {
  entry: TocLink;
  current: boolean;
};

/**
 * Slots of the table of contents. `title` replaces its title, and
 * `entry` what an entry's anchor holds.
 */
export type TocSlots = {
  title?: (props: TocContext) => VNode[];
  entry?: (props: TocEntryContext) => VNode[];
};

/**
 * A table of contents instance as data: its props.
 */
export type TocDefinition = Definition<TocProps, {}>;
