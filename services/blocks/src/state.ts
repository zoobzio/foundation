import type { Block, State } from "./types";

/**
 * Builds the initial state container: the blocks given, none of them
 * fetched. The result is a plain object. Wrap it in a reactive proxy to
 * track reads and writes.
 */
export const createBlocksState = (blocks: Block[] = []): State => ({
  blocks,
  entries: {},
  loading: false,
  initialized: false,
});
