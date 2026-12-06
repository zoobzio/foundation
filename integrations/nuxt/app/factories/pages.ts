import type { PagesOptions, UsePages } from "../types/pages";
import type { Actions, Config, Kind, Registry, Service } from "@zoobzio/pages";

import { useNuxtApp } from "#app";
import { PagesService } from "@zoobzio/pages";
import { accessPages } from "../stores/pages";
import { resolveText } from "../utils/text";

/**
 * Kinds copied one by one, as the registry they were copied from: a copy
 * is of the type its kind was, which the checker cannot follow through
 * the copying.
 */
function registry(kinds: Record<string, Kind>): Registry;
function registry(kinds: unknown): unknown {
  return kinds;
}

/**
 * Builds the id-scoped composable of a site's pages. Call it at module
 * scope: the options split once into the headless config (the kind of a
 * new page) and the actions (the kinds, and each read and write of the
 * pages), and `id` keys everything that follows. Each call of the
 * composable, in setup, builds a service over the id's shared store and
 * relays its domain events onto the app logger and the Nuxt hook bus
 * under the `pages:` prefix. A failure is logged as a warning, and a save
 * that found the page written since as one too. Each kind's `label` and
 * `description` resolve through the app's prosary service as the service
 * is built, so the roster reads in the visitor's locale. The machine
 * itself is `@zoobzio/pages`; the Vue page renders it through its
 * `service` prop.
 *
 * The store holds the tree and the open page, so `init` and `open` in a
 * page's `useAsyncData` read as the page is built, and nothing again once
 * the visitor has it.
 */
export const createPages = (id: string, options: PagesOptions): UsePages => {
  const { kind, initial, kinds, ...actions } = options;
  const settings: Config = { ...(kind !== undefined && { kind }) };
  return (): Service => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const state = accessPages(id, initial);
    // A kind is copied with its own text resolved: its schema and its
    // regions are kept as they are.
    const named = Object.fromEntries(
      Object.entries<Kind>(kinds).map(([key, held]) => [
        key,
        {
          ...held,
          ...(held.label !== undefined && {
            label: resolveText(nuxt.$prosary, held.label),
          }),
          ...(held.description !== undefined && {
            description: resolveText(nuxt.$prosary, held.description),
          }),
        },
      ]),
    );
    const wiring: Actions = { ...actions, kinds: registry(named) };
    const service = new PagesService(id, settings, state, wiring);
    service.on("initialized", (event) => {
      log.debug("Pages initialized", event);
      nuxt.callHook("pages:initialized", event);
    });
    service.on("loaded", (event) => {
      log.debug("Pages loaded", event);
      nuxt.callHook("pages:loaded", event);
    });
    service.on("opened", (event) => {
      log.debug("Pages opened", event);
      nuxt.callHook("pages:opened", event);
    });
    service.on("closed", (event) => {
      log.debug("Pages closed", event);
      nuxt.callHook("pages:closed", event);
    });
    service.on("edited", (event) => {
      log.debug("Pages edited", event);
      nuxt.callHook("pages:edited", event);
    });
    service.on("reverted", (event) => {
      log.debug("Pages reverted", event);
      nuxt.callHook("pages:reverted", event);
    });
    service.on("saved", (event) => {
      log.debug("Pages saved", event);
      nuxt.callHook("pages:saved", event);
    });
    // Nothing was stored, and the draft is kept: the app settles it.
    service.on("stale", (event) => {
      log.warn("Pages stale", event);
      nuxt.callHook("pages:stale", event);
    });
    service.on("created", (event) => {
      log.debug("Pages created", event);
      nuxt.callHook("pages:created", event);
    });
    service.on("updated", (event) => {
      log.debug("Pages updated", event);
      nuxt.callHook("pages:updated", event);
    });
    service.on("moved", (event) => {
      log.debug("Pages moved", event);
      nuxt.callHook("pages:moved", event);
    });
    service.on("removed", (event) => {
      log.debug("Pages removed", event);
      nuxt.callHook("pages:removed", event);
    });
    service.on("published", (event) => {
      log.debug("Pages published", event);
      nuxt.callHook("pages:published", event);
    });
    service.on("unpublished", (event) => {
      log.debug("Pages unpublished", event);
      nuxt.callHook("pages:unpublished", event);
    });
    // An action that threw is rethrown to its caller, and a page that
    // cannot be read still opens: the log is where either is seen.
    service.on("failed", (event) => {
      log.warn("Pages failed", event);
      nuxt.callHook("pages:failed", event);
    });
    return service;
  };
};
