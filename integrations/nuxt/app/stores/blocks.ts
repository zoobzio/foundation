import type { BlocksInitial } from "../types/blocks";
import type { State } from "@zoobzio/blocks";

import { useState } from "#app";
import { createBlocksState } from "@zoobzio/blocks";
import { seed } from "../utils/state";

/**
 * The Nuxt backing for a blocks state container: one `useState` record
 * keyed `blocks-<id>`. Its value is a reactive proxy, so the service's
 * field writes are tracked; instances sharing an id share the container
 * across the app, and it survives SSR hydration, what the server fetched
 * for each block included, so a page built ahead draws what it was built
 * with and fetches nothing again. `initial` shapes the record once, when
 * it is first created; later calls under the same id get the record as it
 * stands.
 */
export const accessBlocks = (id: string, initial?: BlocksInitial): State =>
  useState<State>(`blocks-${id}`, () => seed(createBlocksState(), initial))
    .value;
