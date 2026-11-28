import type { BlocksOptions, UseBlocks } from "../types/blocks";
import type { Actions, Config, Service } from "@zoobzio/blocks";

import { useNuxtApp } from "#app";
import { BlocksService } from "@zoobzio/blocks";
import { accessBlocks } from "../stores/blocks";

/**
 * Builds the id-scoped composable of a list of blocks. Call it at module
 * scope: the options split once into the headless config and the actions
 * (the adapters, and the key of a new block), and `id` keys everything
 * that follows. Each call of the composable, in setup, builds a service
 * over the id's shared store and relays its domain events onto the app
 * logger and the Nuxt hook bus under the `blocks:` prefix. A block that
 * fails is logged as a warning. The machine itself is `@zoobzio/blocks`;
 * the Vue blocks render it through their `service` prop.
 *
 * The store holds what was fetched, so `init` in a page's
 * `useAsyncData` fetches as the page is built, and nothing again once
 * the visitor has it.
 */
export const createBlocks = (id: string, options: BlocksOptions): UseBlocks => {
  const { adapters, key, initial, ...config } = options;
  const wiring: Actions = { adapters, ...(key && { key }) };
  const settings: Config = config;
  return (): Service => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const state = accessBlocks(id, initial);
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
