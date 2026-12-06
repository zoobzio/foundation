import type { Node, State } from "./types";

/**
 * Builds the initial state container: the tree given, or none, and no
 * page open. The result is a plain object. Wrap it in a reactive proxy to
 * track reads and writes.
 */
export const createPagesState = (tree: Node | null = null): State => ({
  tree,
  page: null,
  draft: null,
  unread: null,
  conflict: null,
  loading: false,
  opening: false,
  saving: false,
  initialized: false,
});
