import type { ExplorerOptions, UseExplorer } from "../types/explorer";
import type { Actions, Config, Service } from "@zoobzio/explorer";

import { useNuxtApp } from "#app";
import { ExplorerService } from "@zoobzio/explorer";
import { QUERY_TEXT_KEY, QUERY_TEXT_LITERAL } from "@zoobzio/query";
import { accessExplorer } from "../stores/explorer";
import { split } from "../utils/actions";
import { resolveTexts } from "../utils/text";

/**
 * Builds the id-scoped composable of an explorer. Call it at module
 * scope: the options split once into the headless config (the
 * descriptors) and the wiring (the fetch and the handlers), and `id` keys
 * everything that follows. Each call of the composable, in setup, builds
 * a service over the id's shared store and relays its domain events onto
 * the app logger and the Nuxt hook bus as `explorer:updated`,
 * `explorer:toggled`, `explorer:filtered`, and `explorer:restored`.
 * Every text of the config — the columns' and the actions' labels, the
 * literals' — resolves through the app's prosary service as the service
 * is built. A config that names no `literals` takes the query's text
 * literal under `explorer.text`, so the search's leading option reads in
 * the visitor's locale. With a `refresh` among the options the explorer
 * has a sync, whose failed polls are logged as warnings. The machine
 * itself is `@zoobzio/explorer`; the Vue explorer renders it through its
 * `service` prop.
 */
export const createExplorer = <T>(
  id: string,
  options: ExplorerOptions<T>,
): UseExplorer<T> => {
  const {
    fetch,
    refresh,
    actions,
    folderActions,
    bulkActions,
    initial,
    ...rest
  } = options;
  const files = split(actions);
  const folders = split(folderActions);
  const bulk = split(bulkActions);
  const config: Config<T> = {
    ...rest,
    literals: rest.literals ?? {
      [QUERY_TEXT_KEY]: { ...QUERY_TEXT_LITERAL, label: "explorer.text" },
    },
    actions: files.descriptors,
    folderActions: folders.descriptors,
    bulkActions: bulk.descriptors,
  };
  const wiring: Actions<T> = {
    fetch,
    ...(refresh && { refresh }),
    actions: files.handlers,
    folderActions: folders.handlers,
    bulkActions: bulk.handlers,
  };
  return (): Service<T> => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const resolved = resolveTexts(nuxt.$prosary, config);
    const state = accessExplorer<T>(id, initial, config);
    const service = new ExplorerService(id, resolved, state, wiring);
    service.on("updated", (event) => {
      log.debug("Explorer updated", event);
      nuxt.callHook("explorer:updated", event);
    });
    service.on("toggled", (event) => {
      log.debug("Explorer toggled", event);
      nuxt.callHook("explorer:toggled", event);
    });
    service.on("filtered", (event) => {
      log.debug("Explorer filtered", event);
      nuxt.callHook("explorer:filtered", event);
    });
    service.on("restored", (event) => {
      log.debug("Explorer restored", event);
      nuxt.callHook("explorer:restored", event);
    });
    // A poll that fails is no one's to catch: it is logged, and the sync
    // keeps its pace.
    service.sync?.on("failed", ({ error }) => {
      log.warn("Explorer sync failed", { error });
    });
    return service;
  };
};
