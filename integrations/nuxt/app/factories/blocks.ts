import type { BlocksOptions, UseBlocks } from "../types/blocks";
import type {
  Actions,
  Adapter,
  Config,
  Registry,
  Service,
} from "@zoobzio/blocks";

import { useNuxtApp, useRoute } from "#app";
import { BlocksService } from "@zoobzio/blocks";
import { accessBlocks } from "../stores/blocks";
import { resolveText } from "../utils/text";

/**
 * Adapters copied one by one, as the registry they were copied from: a
 * copy is of the type its adapter was, which the checker cannot follow
 * through the copying.
 */
function registry(adapters: Record<string, Adapter>): Registry;
function registry(adapters: unknown): unknown {
  return adapters;
}

/**
 * Builds the id-scoped composable of a list of blocks. Call it at module
 * scope: the options split once into the headless config and the actions
 * (the adapters, and the key of a new block), and `id` keys everything
 * that follows. Each call of the composable, in setup, builds a service
 * over the id's shared store and relays its domain events onto the app
 * logger and the Nuxt hook bus under the `blocks:` prefix. A block that
 * fails is logged as a warning. Each adapter's `label` and `description`
 * resolve through the app's prosary service as the service is built, so
 * the roster reads in the visitor's locale. The machine itself is `@zoobzio/blocks`;
 * the Vue blocks render it through their `service` prop.
 *
 * The context the blocks are fetched in is what the layer captures of
 * the route the composable is called in: its `path`, its `params`, and
 * its `query`. A `context` of the options is laid over it, member by
 * member, so parameters read some other way, off the address of a stored
 * page, say, take the place of the route's. An adapter is handed what its
 * `context` schema reads of the whole, and its blocks are fetched again
 * as that changes.
 *
 * The store holds what was fetched, so `init` in a page's
 * `useAsyncData` fetches as the page is built, and nothing again once
 * the visitor has it.
 */
export const createBlocks = (id: string, options: BlocksOptions): UseBlocks => {
  const { adapters, key, context, initial, ...config } = options;
  const settings: Config = config;
  return (): Service => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const state = accessBlocks(id, initial);
    const route = useRoute();
    // An adapter is copied with its own text resolved: its schema and its
    // fetch are kept as they are.
    const named = Object.fromEntries(
      Object.entries<Adapter>(adapters).map(([type, adapter]) => [
        type,
        {
          ...adapter,
          ...(adapter.label !== undefined && {
            label: resolveText(nuxt.$prosary, adapter.label),
          }),
          ...(adapter.description !== undefined && {
            description: resolveText(nuxt.$prosary, adapter.description),
          }),
        },
      ]),
    );
    const wiring: Actions = {
      adapters: registry(named),
      ...(key && { key }),
      // Copies, read as the context is asked for: the route is reactive,
      // and what is read of it is tracked.
      context: () => ({
        path: route.path,
        params: { ...route.params },
        query: { ...route.query },
        ...context?.(),
      }),
    };
    const service = new BlocksService(id, settings, state, wiring);
    service.on("initialized", (event) => {
      log.debug("Blocks initialized", event);
      nuxt.callHook("blocks:initialized", event);
    });
    service.on("loaded", (event) => {
      log.debug("Blocks loaded", event);
      nuxt.callHook("blocks:loaded", event);
    });
    service.on("inserted", (event) => {
      log.debug("Blocks inserted", event);
      nuxt.callHook("blocks:inserted", event);
    });
    service.on("moved", (event) => {
      log.debug("Blocks moved", event);
      nuxt.callHook("blocks:moved", event);
    });
    service.on("removed", (event) => {
      log.debug("Blocks removed", event);
      nuxt.callHook("blocks:removed", event);
    });
    service.on("updated", (event) => {
      log.debug("Blocks updated", event);
      nuxt.callHook("blocks:updated", event);
    });
    service.on("fetched", (event) => {
      log.debug("Blocks fetched", event);
      nuxt.callHook("blocks:fetched", event);
    });
    // A block that fails is marked and the rest are drawn: the log is
    // where it is seen.
    service.on("failed", (event) => {
      log.warn("Blocks failed", event);
      nuxt.callHook("blocks:failed", event);
    });
    return service;
  };
};
