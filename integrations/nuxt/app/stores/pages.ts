import type { PagesInitial } from "../types/pages";
import type { State } from "@zoobzio/pages";

import { useState } from "#app";
import { createPagesState } from "@zoobzio/pages";
import { seed } from "../utils/state";

/**
 * The Nuxt backing for a pages state container: one `useState` record
 * keyed `pages-<id>`. Its value is a reactive proxy, so the service's
 * field writes are tracked; instances sharing an id share the container
 * across the app, and it survives SSR hydration, the tree and the open
 * page with its draft included, so a page a server opened is open for the
 * visitor and nothing is read again. `initial` shapes the record once,
 * when it is first created; later calls under the same id get the record
 * as it stands.
 */
export const accessPages = (id: string, initial?: PagesInitial): State =>
  useState<State>(`pages-${id}`, () => seed(createPagesState(), initial)).value;
