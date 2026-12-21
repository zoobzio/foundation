import type { Config, State } from "./types";

import { createSyncState } from "@zoobzio/sync";
import { EXPLORER_DEFAULT_SORT_DIRECTION } from "./constants";

/**
 * Builds the initial state container. The result is a plain object. Wrap it
 * in a reactive proxy to track reads and writes. Nothing is held, every
 * folder is closed, and sorting starts unset, so no config is needed: its
 * `sync`, where given, sets the interval the sync starts on, and its
 * `initialClauses` are the clauses the query starts from.
 */
export const createExplorerState = <T>(
  config: Pick<Config<T>, "sync" | "initialClauses"> = {},
): State<T> => ({
  branches: {},
  loading: false,
  initialized: false,
  pending: [],
  expanded: [],
  sortField: null,
  sortDirection: EXPLORER_DEFAULT_SORT_DIRECTION,
  selected: new Set(),
  selectedFolders: new Set(),
  clauses: config.initialClauses ?? [],
  draft: "",
  suggest: { options: [], status: "idle", more: false },
  ...createSyncState(config.sync),
});
