import type { GalleryOptions, UseGallery } from "../types/gallery";
import type { Actions, Config, RecordData, Service } from "@zoobzio/gallery";

import { useNuxtApp } from "#app";
import { GalleryService } from "@zoobzio/gallery";
import { QUERY_TEXT_KEY, QUERY_TEXT_LITERAL } from "@zoobzio/query";
import { accessGallery } from "../stores/gallery";
import { resolveTexts } from "../utils/text";

/**
 * Builds the id-scoped composable of a gallery. Call it at module scope:
 * the options split once into the headless config and the actions (the
 * fetch and the refresh), and `id` keys everything that follows. Each
 * call of the composable, in setup, builds a service over the id's shared
 * store and relays its domain events onto the app logger and the Nuxt
 * hook bus under the `gallery:` prefix. Every text of the config, the
 * labels of the columns and of the literals, resolves through the app's
 * prosary service as the service is built, so a label that is a key of
 * the app's contract reaches the machine, and the sort menu and the
 * search that read it, as the visitor reads it. A config that names no
 * literals takes the query's text literal under the contract's
 * `gallery.text`. With a `refresh` among the options the gallery has a
 * sync, whose failed polls are logged as warnings. The machine itself is
 * `@zoobzio/gallery`; the Vue gallery renders it through its `service`
 * prop, with the card a page hands it.
 */
export const createGallery = <T extends RecordData>(
  id: string,
  options: GalleryOptions<T>,
): UseGallery<T> => {
  const { fetch, refresh, ...config } = options;
  const wiring: Actions<T> = {
    fetch,
    ...(refresh && { refresh }),
  };
  const settings: Config<T> = {
    ...config,
    literals: config.literals ?? {
      [QUERY_TEXT_KEY]: { ...QUERY_TEXT_LITERAL, label: "gallery.text" },
    },
  };
  return (): Service<T> => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const resolved = resolveTexts(nuxt.$prosary, settings);
    const state = accessGallery<T>(id, resolved);
    const service = new GalleryService<T>(id, resolved, state, wiring);
    service.on("loaded", (event) => {
      log.debug("Gallery loaded", event);
      nuxt.callHook("gallery:loaded", event);
    });
    service.on("appended", (event) => {
      log.debug("Gallery appended", event);
      nuxt.callHook("gallery:appended", event);
    });
    service.on("sorted", (event) => {
      log.debug("Gallery sorted", event);
      nuxt.callHook("gallery:sorted", event);
    });
    service.on("filtered", (event) => {
      log.debug("Gallery filtered", event);
      nuxt.callHook("gallery:filtered", event);
    });
    service.on("restored", (event) => {
      log.debug("Gallery restored", event);
      nuxt.callHook("gallery:restored", event);
    });
    // A poll that fails is no one's to catch: it is logged, and the sync
    // keeps its pace.
    service.sync?.on("failed", ({ error }) => {
      log.warn("Gallery sync failed", { error });
    });
    return service;
  };
};
