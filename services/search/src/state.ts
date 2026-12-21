import type { State } from "./types";

/**
 * Builds the initial state container: no record held, and no change
 * counted. The result is a plain object. Wrap it in a reactive proxy to
 * track reads and writes.
 */
export const createSearchState = (): State => ({ size: 0, revision: 0 });
