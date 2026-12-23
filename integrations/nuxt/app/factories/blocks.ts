import type { BlocksOptions, UseBlocks } from "../types/blocks";
import type {
  Actions,
  Adapter,
  Config,
  Context,
  Registry,
  Service,
} from "@zoobzio/blocks";

import {
  isNuxtError,
  showError,
  useNuxtApp,
  useRequestURL,
  useRoute,
} from "#app";
import { BlocksService } from "@zoobzio/blocks";
import { accessBlocks } from "../stores/blocks";
import { blockServices } from "../utils/block-services";
import { BLOCK_SERVICES } from "./block-services";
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
 * where the composable is called: the `path`, the `params`, and the
 * `query` of the route, the `origin` and the `host` the app is asked
 * at, and the visitor's `locale`. Each reads the same where a server
 * builds the page and where a visitor has it, so a block is not fetched
 * twice. What the listeners of the `blocks:context` hook write is laid
 * over it: the app's own members, for every blocks service of the app.
 * A `context` of the options is laid over both, member by member, so
 * parameters read some other way, off the address of a stored page, say,
 * take the place of the route's. An adapter is handed what its `context`
 * schema reads of the whole, and its blocks are fetched again as that
 * changes.
 *
 * A block whose fetch throws a Nuxt error, `createError`'s, ends the
 * page: the error is shown, as `showError` shows one, so an adapter
 * that finds nothing at the address answers with a 404. Any other
 * failure marks the block, and the rest are drawn.
 *
 * The store holds what was fetched, so `init` in a page's
 * `useAsyncData` fetches as the page is built, and nothing again once
 * the visitor has it.
 *
 * A block whose renderer draws from a service of its own, a table over a
 * dataset, say, has that service made and its first page loaded as the
 * block is fetched: `init` waits on it, the page of rows is held in a
 * store of the layer's as what was fetched is, and the layer's Blocks
 * hands the service to the component that draws the block. So such a
 * block is drawn whole as the page is built, and loads nothing once it
 * is on a visitor's screen.
 */
export const createBlocks = (id: string, options: BlocksOptions): UseBlocks => {
  const { adapters, key, context, source, initial, ...config } = options;
  const settings: Config = config;
  return (): Service => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const state = accessBlocks(id, initial);
    const route = useRoute();
    // Where the app is asked: a server reads it off the request, and a
    // browser off its location.
    const url = useRequestURL();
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
    // The service of each block that draws from one. It is made after
    // the setup the composable is called in, as a block is fetched, so
    // the app is handed to it.
    const services: { of?: ReturnType<typeof blockServices> } = {};
    const wiring: Actions = {
      adapters: registry(named),
      // A block's service is made and its first page loaded as the block
      // is fetched, so whoever awaits the blocks, a page's
      // `useAsyncData`, awaits what each is drawn from.
      prepare: async (block) => {
        await services.of?.(block)?.init();
      },
      ...(key && { key }),
      // A list held somewhere else, a region of a page's draft, say: the
      // store then holds what was fetched alone.
      ...(source && { source }),
      // Copies, read as the context is asked for: the route is reactive,
      // and what is read of it is tracked. The app's listeners write
      // their own members over what was captured, at once: the context
      // is read as it is asked for, and nothing waits on it.
      context: () => {
        const captured: Partial<Context> = {
          path: route.path,
          params: { ...route.params },
          query: { ...route.query },
          origin: url.origin,
          host: url.host,
          locale: nuxt.$prosary.config.locale,
        };
        void nuxt.runWithContext(() => {
          nuxt.hooks.callHookWith(
            (listeners, args) => {
              for (const listener of listeners) listener(...args);
            },
            "blocks:context",
            [captured],
          );
        });
        return { ...captured, ...context?.() };
      },
    };
    const service = new BlocksService(id, settings, state, wiring);
    services.of = blockServices(service, BLOCK_SERVICES, (make) => {
      // The making is not asynchronous, so the app runs it as it is
      // called: what it made is held by the time the call is back.
      const held: { made?: { service: ReturnType<typeof make> } } = {};
      void nuxt.runWithContext(() => {
        held.made = { service: make() };
      });
      if (!held.made)
        throw new Error(`blocks "${id}": a block's service was not made`);
      return held.made.service;
    });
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
    // where it is seen. One that failed with a Nuxt error ends the page
    // with it: the adapter said what the address answers with.
    service.on("failed", (event) => {
      log.warn("Blocks failed", event);
      nuxt.callHook("blocks:failed", event);
      const { cause } = event;
      if (isNuxtError(cause)) {
        void nuxt.runWithContext(() => showError(cause));
      }
    });
    return service;
  };
};
