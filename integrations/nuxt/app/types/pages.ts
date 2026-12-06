import type { Hooks } from "./hooks";
import type { Actions, Config, Events, Service, State } from "@zoobzio/pages";

/**
 * The slice of the state container pages may start from: the tree, never
 * the open page, which an `open` reads. It seeds the `useState` record.
 */
export type PagesInitial = Partial<Pick<State, "tree">>;

/**
 * What `createPages` takes: the headless config, the actions (the kinds,
 * and each read and write of the pages), and the initial state. Config
 * and actions share no key, so they sit side by side.
 */
export type PagesOptions = Config &
  Actions & {
    initial?: PagesInitial;
  };

/**
 * The Nuxt hooks pages relay: `pages:initialized`, `pages:loaded`,
 * `pages:opened`, `pages:closed`, `pages:edited`, `pages:reverted`,
 * `pages:saved`, `pages:stale`, `pages:created`, `pages:updated`,
 * `pages:moved`, `pages:removed`, `pages:published`, `pages:unpublished`,
 * and `pages:failed`, each carrying the service's payload with its
 * scoping `id`.
 */
export type PagesHooks = Hooks<"pages", Events>;

/**
 * The id-scoped composable `createPages` returns. Call it in setup;
 * every call yields a service over the same shared container.
 */
export type UsePages = () => Service;
