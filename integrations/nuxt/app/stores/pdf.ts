import type { State } from "@zoobzio/pdf";

import { useState } from "#app";
import { createPdfState } from "@zoobzio/pdf";

/**
 * The Nuxt backing for a viewer's state container: one `useState` record
 * keyed `pdf-<id>`. Its value is a reactive proxy, so the service's field
 * writes are tracked; instances sharing an id share the container across
 * the app, and it survives SSR hydration. The document is not in the
 * container: each service holds its own kernel, and `load` must run where
 * the viewer runs, in the browser.
 */
export const accessPdf = (id: string): State =>
  useState<State>(`pdf-${id}`, () => createPdfState()).value;
