import type { AutocompleteEmits, AutocompleteProps } from "./autocomplete";
import type { SearchMode, TextSearchProps } from "./text-search";
import type { CheckboxEmits, CheckboxProps } from "./checkbox";
import type { FabEmits, FabProps } from "./fab";
import type { MenuEmits, MenuItem, MenuProps } from "./menu";
import type { SyncItem } from "./sync";
import type { TreeEmits, TreeProps } from "./tree";
import type { LinkProps } from "../common";
import type { PT, PassthroughIter, Rendered } from "../passthrough";
import type { Definition } from "../definition";
import type {
  BulkAction,
  Events,
  ExplorerColumn,
  ExplorerNode,
  Service,
} from "@zoobzio/explorer";
import type { VNode } from "vue";

/**
 * A sortable column as an item of the sort menu: the column's sort field,
 * which `sortBy` takes when the item is selected, plus its label.
 */
export interface ExplorerSortItem extends MenuItem {
  key: string;
}

/**
 * A file or folder action as a menu item: the config key the service
 * dispatches by, plus the label.
 */
export interface ExplorerActionItem extends MenuItem {
  key: string;
}

/**
 * One cell of a node: the node, the column, and the value the node
 * carries for it. A file's is its row's; a folder's is among its `values`.
 */
export type ExplorerCell<T> = {
  node: ExplorerNode<T>;
  column: ExplorerColumn<T>;
  value: unknown;
};

/**
 * The parts of the explorer that accept passthrough. `search` is the
 * autocomplete over the explorer's search machine; `sortMenu` lists the
 * sortable columns behind `sortTrigger`; `refresh` fetches the tree again,
 * and where the explorer has a sync is the trigger of `syncMenu` instead.
 * `tree` is the tree the nodes render in. `rowCheckbox` selects a node;
 * `actionsMenu` and `folderActionsMenu` list a file's and a folder's
 * actions behind `actionsTrigger`; `link` is the anchor of a `url` cell,
 * built per cell. The name of a file the config's `link` names a route
 * for, as that of a folder with a `link`, is the tree's own `link` part,
 * reached through `tree`'s `pt`.
 */
export type ExplorerPassthrough<T> = {
  search: Rendered<AutocompleteProps, AutocompleteEmits>;
  searchText: Rendered<TextSearchProps>;
  sortMenu: Rendered<MenuProps<ExplorerSortItem>, MenuEmits<ExplorerSortItem>>;
  sortTrigger: Rendered<FabProps>;
  refresh: Rendered<FabProps, FabEmits>;
  syncMenu: Rendered<MenuProps<SyncItem>, MenuEmits<SyncItem>>;
  tree: Rendered<TreeProps<ExplorerNode<T>>, TreeEmits<ExplorerNode<T>>>;
  rowCheckbox: Rendered<CheckboxProps, CheckboxEmits>;
  actionsMenu: Rendered<
    MenuProps<ExplorerActionItem>,
    MenuEmits<ExplorerActionItem>
  >;
  folderActionsMenu: Rendered<
    MenuProps<ExplorerActionItem>,
    MenuEmits<ExplorerActionItem>
  >;
  actionsTrigger: Rendered<FabProps>;
  link: PassthroughIter<ExplorerCell<T>, LinkProps>;
};

/**
 * Props of the explorer: the headless service plus passthrough. The
 * explorer owns no feature state. The service's state container must be
 * reactive for the explorer to update.
 */
export type ExplorerProps<T> = {
  service: Service<T>;
  /**
   * What the search is drawn as: `query`, the autocomplete over the
   * whole query, or `text`, a plain input that searches the free text as
   * it is typed. Defaults to `query`.
   */
  searchMode?: SearchMode;
  pt?: PT<ExplorerPassthrough<T>>;
};

/**
 * Emits of the explorer: the service's domain events, relayed with the
 * service's payloads, and `select`, a node a visitor activated: where a
 * consumer opens a file. Literal keys, not a `Pick`: `@vue/compiler-sfc`
 * must fold the emit keys statically for `defineEmits`. `EXPLORER_EVENTS`
 * names the relayed subset and is checked against these keys.
 */
export type ExplorerEmits<T> = {
  updated: Events<T>["updated"];
  toggled: Events<T>["toggled"];
  filtered: Events<T>["filtered"];
  select: [node: ExplorerNode<T>];
};

/**
 * The explorer view model, served to `defineExpose` and the slots.
 */
export type ExplorerContext<T> = {
  explorer: Service<T>;
  el: HTMLDivElement | null;
  settings: ExplorerPassthrough<T>;
};

/**
 * What a node's slot receives beside the context: the node, how deep it
 * stands (the root's nodes at 1), and where it stands: open, with a fetch
 * out, selected.
 */
export type ExplorerNodeScope<T> = {
  node: ExplorerNode<T>;
  level: number;
  isExpanded: boolean;
  isPending: boolean;
  isSelected: boolean;
};

export type ExplorerNodeContext<T> = ExplorerContext<T> & ExplorerNodeScope<T>;

/**
 * The payload of a cell slot: the node's context plus the cell.
 */
export type ExplorerCellContext<T> = ExplorerNodeContext<T> & ExplorerCell<T>;

/**
 * Slots of the explorer. `sort` replaces the sort menu's trigger, and
 * `refresh` the refresh button, as the browser's do. `empty` fills the
 * explorer once the root settles with neither folders nor files.
 *
 * A node's row reads `nodeToggle`, `nodePrepend`, `nodeText`, the
 * folder's count, its cells, its actions, `nodeAppend`. Cell overrides
 * cascade: `cell:<key>` for one column, then `cell:<type>` for all columns
 * of a type, then `cell` for every cell.
 */
export type ExplorerSlots<T> = {
  toolbar?: (props: ExplorerContext<T>) => VNode[];
  search?: (props: ExplorerContext<T>) => VNode[];
  sort?: (props: ExplorerContext<T>) => VNode[];
  sortPrepend?: (
    props: ExplorerContext<T> & { item: ExplorerSortItem },
  ) => VNode[];
  sortAppend?: (
    props: ExplorerContext<T> & { item: ExplorerSortItem },
  ) => VNode[];
  refresh?: (props: ExplorerContext<T>) => VNode[];
  syncPrepend?: (props: ExplorerContext<T> & { item: SyncItem }) => VNode[];
  syncLabel?: (props: ExplorerContext<T> & { item: SyncItem }) => VNode[];
  syncAppend?: (props: ExplorerContext<T> & { item: SyncItem }) => VNode[];
  bulkActionPrepend?: (
    props: ExplorerContext<T> & { action: BulkAction },
  ) => VNode[];
  bulkActionAppend?: (
    props: ExplorerContext<T> & { action: BulkAction },
  ) => VNode[];
  bulkClear?: (props: ExplorerContext<T>) => VNode[];
  empty?: (props: ExplorerContext<T>) => VNode[];
  nodeToggle?: (props: ExplorerNodeContext<T>) => VNode[];
  nodePrepend?: (props: ExplorerNodeContext<T>) => VNode[];
  nodeText?: (props: ExplorerNodeContext<T>) => VNode[];
  nodeAppend?: (props: ExplorerNodeContext<T>) => VNode[];
  actions?: (props: ExplorerNodeContext<T>) => VNode[];
  actionPrepend?: (
    props: ExplorerNodeContext<T> & { item: ExplorerActionItem },
  ) => VNode[];
  actionAppend?: (
    props: ExplorerNodeContext<T> & { item: ExplorerActionItem },
  ) => VNode[];
  cell?: (props: ExplorerCellContext<T>) => VNode[];
} & {
  [name: `cell:${string}`]:
    | ((props: ExplorerCellContext<T>) => VNode[])
    | undefined;
};

/**
 * An explorer instance as data: props plus emit listeners.
 */
export type ExplorerDefinition<T> = Definition<
  ExplorerProps<T>,
  ExplorerEmits<T>
>;
