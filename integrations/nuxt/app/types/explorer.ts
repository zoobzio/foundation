import type { Bound } from "./actions";
import type { Hooks } from "./hooks";
import type {
  ActionDescriptor,
  Actions,
  BulkAction,
  Config,
  Events,
  FileAction,
  FolderAction,
  Service,
  State,
} from "@zoobzio/explorer";

/**
 * A file action: its descriptor and its handler, under the config key.
 */
export type ExplorerAction<T> = Bound<
  ActionDescriptor,
  FileAction<T>["action"]
>;

/**
 * A folder action: its descriptor and its handler, under the config key.
 */
export type ExplorerFolderAction<T = unknown> = Bound<
  ActionDescriptor,
  FolderAction<T>["action"]
>;

/**
 * A bulk action over the selected files and folders: its descriptor and
 * its handler, under the config key.
 */
export type ExplorerBulkAction = Bound<ActionDescriptor, BulkAction["action"]>;

/**
 * The slice of the state container an explorer may start from: the
 * folders that stand open, the file sort, the selection, and the search's
 * clauses the consumer chooses, never what a fetch fills in. It seeds the
 * `useState` record, so it must survive Nuxt's payload (devalue carries
 * the `Set`).
 */
export type ExplorerInitial<T> = Partial<
  Pick<
    State<T>,
    | "expanded"
    | "sortField"
    | "sortDirection"
    | "selected"
    | "selectedFolders"
    | "clauses"
  >
>;

/**
 * What `createExplorer` takes: the headless config with each action's
 * handler joined to its descriptor, the fetch mechanism, the `refresh`
 * that gives the explorer its sync where there is one, and the initial
 * state.
 */
export type ExplorerOptions<T> = Omit<
  Config<T>,
  "actions" | "folderActions" | "bulkActions"
> & {
  fetch: Actions<T>["fetch"];
  refresh?: Actions<T>["refresh"];
  actions?: Record<string, ExplorerAction<T>>;
  folderActions?: Record<string, ExplorerFolderAction<T>>;
  bulkActions?: Record<string, ExplorerBulkAction>;
  initial?: ExplorerInitial<T>;
};

/**
 * The Nuxt hooks an explorer relays: `explorer:updated`,
 * `explorer:toggled`, `explorer:filtered`, and `explorer:restored`, each
 * carrying the service's payload with its scoping `id`.
 */
export type ExplorerHooks = Hooks<"explorer", Events<unknown>>;

/**
 * The id-scoped composable `createExplorer` returns. Call it in setup;
 * every call yields a service over the same shared container.
 */
export type UseExplorer<T> = () => Service<T>;
