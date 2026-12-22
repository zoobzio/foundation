import type { Hooks } from "./hooks";
import type { Actions, Config, Events, Service, State } from "@zoobzio/blocks";

/**
 * The slice of the state container blocks may start from: the list, never
 * what a fetch fills in. It seeds the `useState` record.
 */
export type BlocksInitial = Partial<Pick<State, "blocks">>;

/**
 * What `createBlocks` takes: the headless config, the actions (the
 * adapters, the key of a new block, and a context laid over what the
 * layer captures of the route), and the initial state. Config and
 * actions share no key, so they sit side by side.
 */
export type BlocksOptions = Config &
  Actions & {
    initial?: BlocksInitial;
  };

/**
 * The Nuxt hooks blocks relay: `blocks:initialized`, `blocks:loaded`,
 * `blocks:inserted`, `blocks:moved`, `blocks:removed`, `blocks:updated`,
 * `blocks:fetched`, and `blocks:failed`, each carrying the service's
 * payload with its scoping `id`.
 */
export type BlocksHooks = Hooks<"blocks", Events>;

/**
 * The id-scoped composable `createBlocks` returns. Call it in setup;
 * every call yields a service over the same shared container.
 */
export type UseBlocks = () => Service;
