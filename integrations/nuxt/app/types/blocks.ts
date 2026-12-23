import type { Hooks } from "./hooks";
import type {
  Actions,
  Config,
  Context,
  Events,
  Service,
  Snapshot,
  State,
} from "@zoobzio/blocks";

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
 *
 * `blocks:context` goes the other way: every blocks service of the app
 * calls it as its context is asked for, with what the layer captured, and
 * a listener writes the app's own members onto it. It is called at once
 * and not awaited, and where no setup is running, so a listener reads
 * what it took hold of as it was registered.
 */
export type BlocksHooks = Hooks<"blocks", Events> & {
  "blocks:context": (context: Partial<Context>) => void;
};

/**
 * What `useBlocksData` answers a page with: all that was fetched for its
 * blocks, as data that survives the page's payload. `blocks` is what the
 * blocks service holds of each block, and `services` the state of each
 * block's own service, a table block's page of rows, say, by the key of
 * its store.
 */
export type BlocksData = {
  blocks: Snapshot;
  services: Record<string, object>;
};

/**
 * The id-scoped composable `createBlocks` returns. Call it in setup;
 * every call yields a service over the same shared container.
 */
export type UseBlocks = () => Service;
