import type { Config, RecordData, State } from "@zoobzio/gallery";

import { useState } from "#app";
import { createGalleryState } from "@zoobzio/gallery";

/**
 * The Nuxt backing for a gallery's state container: one `useState` record
 * keyed `gallery-<id>`. Its value is a reactive proxy, so the service's
 * field writes are tracked; instances sharing an id share the container
 * across the app, and it survives SSR hydration, the records the server
 * fetched and how many pages of them included. `config` shapes the
 * record once, when it is first created: its sort, its initial clauses,
 * and its sync's interval. Later calls under the same id get the record
 * as it stands.
 */
export const accessGallery = <T extends RecordData>(
  id: string,
  config: Pick<Config<T>, "sort" | "initialClauses" | "sync"> = {},
): State<T> =>
  useState<State<T>>(`gallery-${id}`, () => createGalleryState(config)).value;
