import type { AutocompleteEmits, AutocompleteProps } from "./autocomplete";
import type { SearchMode, TextSearchProps } from "./text-search";
import type { BlockMedia } from "./blocks";
import type { FabEmits, FabProps } from "./fab";
import type { MenuEmits, MenuItem, MenuProps } from "./menu";
import type { SyncItem } from "./sync";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  Rendered,
} from "../passthrough";
import type { Definition } from "../definition";
import type { LinkProps } from "../common";
import type { Events, Property, RecordData, Service } from "@zoobzio/gallery";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ImgHTMLAttributes,
  LiHTMLAttributes,
  VNode,
} from "vue";

/**
 * The regions of a card that hold text, in the order a card draws them.
 * The vocabulary is the cards block's: a sermon's date is an `eyebrow`,
 * its speaker a `subtitle`.
 */
export type GalleryRegion =
  | "eyebrow"
  | "title"
  | "subtitle"
  | "body"
  | "footer";

/**
 * What stands where on a card: each region under the property of a
 * record it reads. A region with no property is not drawn. What a
 * property holds is written as its column's `type` says, in the
 * gallery's locale, and as text where the gallery has no column of it.
 *
 * - `media`: the property that holds where a record's picture loads
 *   from. `mediaAlt` is the one that holds what it shows, in words; the
 *   title's without one.
 * - `link`: where a record leads: the property that holds it, or what
 *   answers it for a record. The title of a record that leads somewhere
 *   is an anchor to it.
 */
export type GalleryCard<T extends RecordData> = Partial<
  Record<GalleryRegion, Property<T>>
> & {
  media?: Property<T>;
  mediaAlt?: Property<T>;
  link?: Property<T> | ((record: T) => string | undefined);
};

/**
 * One record as a card reads it: its key, the record itself, and what
 * each region of its card holds, as text. A region the card names no
 * property for, or the record holds nothing under, is empty. `lead` says
 * the record is the first of the gallery, whose card leads the rest.
 */
export interface GalleryItem<T extends RecordData> {
  key: string;
  record: T;
  lead: boolean;
  media: BlockMedia | undefined;
  eyebrow: string;
  title: string;
  subtitle: string;
  body: string;
  footer: string;
  link: string | undefined;
}

/**
 * A sortable column as an item of the sort menu: the column's sort field,
 * which `sortBy` takes when the item is selected, plus its label.
 */
export interface GallerySortItem extends MenuItem {
  key: string;
}

/**
 * The parts of the gallery that accept passthrough. `search` is the
 * autocomplete over the gallery's search machine, where the service is
 * searchable; `sortMenu` lists the sortable columns behind `sortTrigger`;
 * `refresh` fetches the records anew, from the first page, or where the
 * gallery has a sync is the trigger of `syncMenu`: the controls, a row of
 * their own over the gallery. `items` is the list of the cards and `item`
 * each entry of it; `card` is the card of each record, `media` its
 * picture, and `link` the anchor its title is where the record leads
 * somewhere, which a consumer's `pt` swaps through `as`, for a router
 * link, say; `more` is the button that loads the page after the records
 * held.
 */
export type GalleryPassthrough<T extends RecordData> = {
  search: Rendered<AutocompleteProps, AutocompleteEmits>;
  searchText: Rendered<TextSearchProps>;
  sortMenu: Rendered<MenuProps<GallerySortItem>, MenuEmits<GallerySortItem>>;
  sortTrigger: Rendered<FabProps>;
  refresh: Rendered<FabProps, FabEmits>;
  syncMenu: Rendered<MenuProps<SyncItem>, MenuEmits<SyncItem>>;
  items: Passthrough<HTMLAttributes>;
  item: PassthroughIter<GalleryItem<T>, LiHTMLAttributes>;
  card: PassthroughIter<GalleryItem<T>, HTMLAttributes>;
  media: PassthroughIter<GalleryItem<T>, ImgHTMLAttributes>;
  link: PassthroughIter<GalleryItem<T>, LinkProps>;
  more: Rendered<FabProps & ButtonHTMLAttributes, FabEmits>;
};

/**
 * Props of the gallery: the headless service, what stands where on a
 * card, and passthrough. The gallery owns no feature state. The service's
 * state container must be reactive for the gallery to update.
 *
 * Without a `card` the gallery reads one off the service's columns: the
 * first `image` column is the picture, and the first three of the rest
 * the title, the subtitle, and the footer.
 */
export type GalleryProps<T extends RecordData> = {
  service: Service<T>;
  /**
   * What the search is drawn as: `query`, the autocomplete over the
   * whole query, or `text`, a plain input that searches the free text as
   * it is typed. Defaults to `query`.
   */
  searchMode?: SearchMode;
  card?: GalleryCard<T>;
  pt?: PT<GalleryPassthrough<T>>;
};

/**
 * Emits of the gallery: the service's domain events, relayed with the
 * service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc` must
 * fold the emit keys statically for `defineEmits`. `GALLERY_EVENTS` names
 * the relayed subset and is checked against these keys.
 */
export type GalleryEmits<T extends RecordData> = {
  loaded: Events<T>["loaded"];
  appended: Events<T>["appended"];
  sorted: Events<T>["sorted"];
  filtered: Events<T>["filtered"];
  restored: Events<T>["restored"];
};

/**
 * The gallery view model, served to `defineExpose` and the slots.
 */
export type GalleryContext<T extends RecordData> = {
  gallery: Service<T>;
  /** The records as cards read them, the leading one first. */
  items: GalleryItem<T>[];
  el: HTMLDivElement | null;
  settings: GalleryPassthrough<T>;
};

/** The context of a slot of one card. */
export type GalleryCardContext<T extends RecordData> = GalleryContext<T> & {
  item: GalleryItem<T>;
};

/**
 * Slots of the gallery. `controls` replaces the row over the gallery,
 * `search` its search, where the service is searchable, `sort` the sort
 * menu's trigger, with `sortPrepend` and `sortAppend` around each of its
 * items, and `refresh` its refresh button, which is the sync menu's
 * trigger where the gallery has a sync; `syncPrepend` and `syncAppend`
 * sit around each of that menu's items, and `syncLabel` replaces an
 * item's label. `card` replaces a card whole: the slot a consumer draws
 * its own card in, the leading one told by `item.lead`. `cardPrepend` and
 * `cardAppend` add to the card before and after what it holds, and the
 * rest replace one region of a card each. `empty` is what the gallery
 * shows with no record, and `more` replaces the button that loads the
 * next page.
 */
export type GallerySlots<T extends RecordData> = {
  controls?: (props: GalleryContext<T>) => VNode[];
  search?: (props: GalleryContext<T>) => VNode[];
  sort?: (props: GalleryContext<T>) => VNode[];
  sortPrepend?: (
    props: GalleryContext<T> & { item: GallerySortItem },
  ) => VNode[];
  sortAppend?: (
    props: GalleryContext<T> & { item: GallerySortItem },
  ) => VNode[];
  refresh?: (props: GalleryContext<T>) => VNode[];
  syncPrepend?: (props: GalleryContext<T> & { item: SyncItem }) => VNode[];
  syncLabel?: (props: GalleryContext<T> & { item: SyncItem }) => VNode[];
  syncAppend?: (props: GalleryContext<T> & { item: SyncItem }) => VNode[];
  card?: (props: GalleryCardContext<T>) => VNode[];
  cardPrepend?: (props: GalleryCardContext<T>) => VNode[];
  media?: (props: GalleryCardContext<T>) => VNode[];
  eyebrow?: (props: GalleryCardContext<T>) => VNode[];
  title?: (props: GalleryCardContext<T>) => VNode[];
  subtitle?: (props: GalleryCardContext<T>) => VNode[];
  body?: (props: GalleryCardContext<T>) => VNode[];
  footer?: (props: GalleryCardContext<T>) => VNode[];
  cardAppend?: (props: GalleryCardContext<T>) => VNode[];
  empty?: (props: GalleryContext<T>) => VNode[];
  more?: (props: GalleryContext<T>) => VNode[];
};

/**
 * A gallery instance as data: props plus emit listeners.
 */
export type GalleryDefinition<T extends RecordData> = Definition<
  GalleryProps<T>,
  GalleryEmits<T>
>;
