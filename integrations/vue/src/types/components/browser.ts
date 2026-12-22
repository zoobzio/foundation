import type { AutocompleteEmits, AutocompleteProps } from "./autocomplete";
import type { SearchMode, TextSearchProps } from "./text-search";
import type { FabEmits, FabProps } from "./fab";
import type { MenuEmits, MenuItem, MenuProps } from "./menu";
import type { SyncItem } from "./sync";
import type { BrowserHeadPassthrough, BrowserHeadSlots } from "./browser-head";
import type {
  BrowserFoldersPassthrough,
  BrowserFoldersSlots,
} from "./browser-folders";
import type {
  BrowserFilesPassthrough,
  BrowserFilesSlots,
} from "./browser-files";
import type { BrowserBulkActionsSlots } from "./browser-bulk-actions";
import type { PT, Rendered } from "../passthrough";
import type { Definition } from "../definition";
import type { Events, Service } from "@zoobzio/browser";
import type { VNode } from "vue";

/**
 * A sortable column as an item of the sort menu: the column's sort field,
 * which `sortBy` takes when the item is selected, plus its label.
 */
export interface BrowserSortItem extends MenuItem {
  key: string;
}

/**
 * The parts of the browser that accept passthrough. `search` is the
 * autocomplete over the browser's search machine; `sortMenu` lists the
 * sortable columns behind `sortTrigger`; `refresh` refetches the current
 * folder, and where the browser has a sync is the trigger of `syncMenu`
 * instead, which refreshes at once or sets the interval the listing is
 * kept alive on.
 */
export type BrowserPassthrough = {
  search: Rendered<AutocompleteProps, AutocompleteEmits>;
  searchText: Rendered<TextSearchProps>;
  sortMenu: Rendered<MenuProps<BrowserSortItem>, MenuEmits<BrowserSortItem>>;
  sortTrigger: Rendered<FabProps>;
  refresh: Rendered<FabProps, FabEmits>;
  syncMenu: Rendered<MenuProps<SyncItem>, MenuEmits<SyncItem>>;
};

/**
 * Props of the browser: the headless service plus passthrough. The browser
 * owns no feature state. The service's state container must be reactive
 * for the browser to update.
 */
export type BrowserProps<T> = {
  service: Service<T>;
  /**
   * What the search is drawn as: `query`, the autocomplete over the
   * whole query, or `text`, a plain input that searches the free text as
   * it is typed. Defaults to `query`.
   */
  searchMode?: SearchMode;
  pt?: PT<BrowserPassthrough> & {
    head?: PT<BrowserHeadPassthrough>;
    folders?: PT<BrowserFoldersPassthrough>;
    files?: PT<BrowserFilesPassthrough<T>>;
  };
};

/**
 * Emits of the browser: the service's domain events, relayed with the
 * service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc` must
 * fold the emit keys statically for `defineEmits`. `BROWSER_EVENTS` names
 * the relayed subset and is checked against these keys.
 */
export type BrowserEmits<T> = {
  updated: Events<T>["updated"];
  navigated: Events<T>["navigated"];
  filtered: Events<T>["filtered"];
};

/**
 * The browser view model, served to `defineExpose` and the slots.
 */
export type BrowserContext<T> = {
  browser: Service<T>;
  el: HTMLDivElement | null;
  settings: BrowserPassthrough;
};

/**
 * Slots of the browser: its own regions plus every child slot, relayed.
 * `sort` replaces the sort menu's trigger; `sortPrepend` and `sortAppend`
 * sit around each of its items. `empty` fills the one row the body is
 * once a folder settles with neither folders nor files, under the head.
 * `refresh` replaces the refresh button, which is the sync menu's trigger
 * where the browser has a sync; `syncPrepend` and `syncAppend` sit around
 * each of that menu's items, and `syncLabel` replaces an item's label.
 */
export type BrowserSlots<T> = BrowserHeadSlots<T> &
  BrowserFoldersSlots<T> &
  BrowserFilesSlots<T> &
  BrowserBulkActionsSlots<T> & {
    toolbar?: (props: BrowserContext<T>) => VNode[];
    search?: (props: BrowserContext<T>) => VNode[];
    sort?: (props: BrowserContext<T>) => VNode[];
    sortPrepend?: (
      props: BrowserContext<T> & { item: BrowserSortItem },
    ) => VNode[];
    sortAppend?: (
      props: BrowserContext<T> & { item: BrowserSortItem },
    ) => VNode[];
    empty?: (props: BrowserContext<T>) => VNode[];
    refresh?: (props: BrowserContext<T>) => VNode[];
    syncPrepend?: (props: BrowserContext<T> & { item: SyncItem }) => VNode[];
    syncLabel?: (props: BrowserContext<T> & { item: SyncItem }) => VNode[];
    syncAppend?: (props: BrowserContext<T> & { item: SyncItem }) => VNode[];
  };

/**
 * A browser instance as data: props plus emit listeners.
 */
export type BrowserDefinition<T> = Definition<BrowserProps<T>, BrowserEmits<T>>;
