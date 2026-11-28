import type { Entry, Settings, StateKey } from "./types";

/**
 * The settings a block has where neither the config nor the block names
 * one: fetched when asked, and a failure its own.
 */
export const BLOCKS_DEFAULT_SETTINGS: Settings = {
  watch: false,
  failure: "isolate",
};

/** What a block that was never fetched stands as. */
export const BLOCKS_IDLE_ENTRY: Entry = {
  status: "idle",
  props: null,
  error: null,
};

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const BLOCKS_STATE_FIELDS: Record<StateKey, null> = {
  blocks: null,
  entries: null,
  loading: null,
  initialized: null,
};
