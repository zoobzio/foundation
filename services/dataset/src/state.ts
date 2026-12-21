import type { State } from "./types";

/**
 * Builds the initial state container: nothing asked for, and nothing
 * loaded. The result is a plain object. Wrap it in a reactive proxy to
 * track reads and writes.
 */
export const createDatasetState = (): State => ({
  loading: false,
  initialized: false,
  built: null,
  error: null,
});
