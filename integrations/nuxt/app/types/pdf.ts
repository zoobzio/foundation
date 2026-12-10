import type { Hooks } from "./hooks";
import type { Actions, Config, Events, Service } from "@zoobzio/pdf";

/**
 * What `createPdf` takes: the headless config (the feature set) and the
 * actions (the reader, the writer, the engine, and the host, the stage's
 * settings, and any plugins). Config and actions share no key, so they
 * sit side by side. The container carries nothing a consumer would seed:
 * its fields follow the document, which the kernel holds and `load` sets.
 */
export type PdfOptions<I, O> = Config & Actions<I, O>;

/**
 * The Nuxt hooks a viewer relays: `pdf:loaded`, `pdf:failed`, and
 * `pdf:closed`, each carrying the service's payload with its scoping
 * `id`.
 */
export type PdfHooks = Hooks<"pdf", Events>;

/**
 * The id-scoped composable `createPdf` returns. Call it in setup; every
 * call yields a service over the same shared container, each with a
 * kernel of its own, taken down with the scope that asked for it.
 */
export type UsePdf<I, O> = () => Service<I, O>;
