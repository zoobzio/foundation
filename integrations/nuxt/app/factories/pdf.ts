import type { PdfOptions, UsePdf } from "../types/pdf";
import type { Actions, Config, Service } from "@zoobzio/pdf";

import { useNuxtApp } from "#app";
import { getCurrentScope, onScopeDispose } from "vue";
import { PdfService } from "@zoobzio/pdf";
import { pdfHost } from "@zoobzio/vue/utils/pdf";
import { accessPdf } from "../stores/pdf";

/**
 * Builds the id-scoped composable of a viewer. Call it at module scope:
 * the options split once into the headless config (the feature set) and
 * the actions (the reader, the writer, the engine, the host, the stage's
 * settings, the plugins), and `id` keys everything that follows. Each
 * call of the composable, in setup, builds a service over the id's shared
 * store and relays its domain events onto the app logger and the Nuxt
 * hook bus under the `pdf:` prefix. The machine itself is
 * `@zoobzio/pdf`; the Vue viewer renders it through its `service` prop.
 *
 * With no `host` of its own the service is lent the browser's: frames,
 * the print dialog, the measuring of text. On the server that is nothing,
 * and nothing is asked of it there. The service's kernel is taken down
 * with the scope the composable was called in; the engine is the app's,
 * and stays up.
 */
export const createPdf = <I, O>(
  id: string,
  options: PdfOptions<I, O>,
): UsePdf<I, O> => {
  const { read, write, engine, host, stage, plugins, ...config } = options;
  const features: Config = config;
  return (): Service<I, O> => {
    const nuxt = useNuxtApp();
    const log = nuxt.$logger(id);
    const state = accessPdf(id);
    const wiring: Actions<I, O> = {
      read,
      write,
      engine,
      host: host ?? pdfHost(),
      stage,
      plugins,
    };
    const service = new PdfService<I, O>(id, features, state, wiring);
    service.on("loaded", (event) => {
      log.debug("Pdf loaded", event);
      nuxt.callHook("pdf:loaded", event);
    });
    service.on("failed", (event) => {
      log.debug("Pdf failed", event);
      nuxt.callHook("pdf:failed", event);
    });
    service.on("closed", (event) => {
      log.debug("Pdf closed", event);
      nuxt.callHook("pdf:closed", event);
    });
    if (getCurrentScope()) {
      onScopeDispose(() => {
        void service.destroy();
      });
    }
    return service;
  };
};
