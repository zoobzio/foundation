import type { Config, RecordData, State } from "./types";

import { createSyncState } from "@zoobzio/sync";
import { GALLERY_DEFAULT_SORT_DIRECTION } from "./constants";

/**
 * Builds the initial state container from config defaults. The result is
 * a plain object. Wrap it in a reactive proxy to track reads and writes.
 * The gallery starts with no records and no page of them, on the
 * config's sort, with the config's initial clauses, and the sync on the
 * config's interval.
 */
export const createGalleryState = <T extends RecordData>(
  config: Pick<Config<T>, "sort" | "initialClauses" | "sync"> = {},
): State<T> => ({
  records: [],
  rowCount: 0,
  pages: 0,
  loading: false,
  appending: false,
  initialized: false,
  sortField: config.sort?.field ?? null,
  sortDirection: config.sort?.direction ?? GALLERY_DEFAULT_SORT_DIRECTION,
  clauses: config.initialClauses ?? [],
  draft: "",
  suggest: { options: [], status: "idle", more: false },
  ...createSyncState(config.sync),
});
