import type { ExplorerInitial } from "../types/explorer";
import type { Config, State } from "@zoobzio/explorer";

import { useState } from "#app";
import { createExplorerState } from "@zoobzio/explorer";
import { seed } from "../utils/state";

/**
 * The Nuxt backing for an explorer's state container: one `useState`
 * record keyed `explorer-<id>`. Its value is a reactive proxy, so the
 * service's field writes are tracked; instances sharing an id share the
 * container across the app, and it survives SSR hydration, the branches
 * a server fetched with it. Every folder starts closed and sorting starts
 * unset, unless `initial` says otherwise, and the sync starts on the
 * interval the `config`'s `sync` names. Both shape the record once, when
 * it is first created; later calls under the same id get the record as it
 * stands.
 */
export const accessExplorer = <T>(
  id: string,
  initial?: ExplorerInitial<T>,
  config?: Pick<Config<T>, "sync">,
): State<T> =>
  useState<State<T>>(`explorer-${id}`, () =>
    seed(createExplorerState<T>(config), initial),
  ).value;
