import type { State } from "./types";

import { PDF_NO_SEARCH } from "./constants";

/**
 * Builds the initial state container. The result is a plain object. Wrap
 * it in a reactive proxy to track reads and writes. The viewer starts
 * idle, at revision zero, with no page, at actual size, and with nothing
 * searched, selected, or annotated.
 */
export const createPdfState = (): State => ({
  status: "idle",
  error: null,
  revision: 0,
  pages: 0,
  page: 0,
  zoom: 1,
  mode: "automatic",
  rotation: 0,
  tool: null,
  selected: false,
  search: { ...PDF_NO_SEARCH },
  outline: [],
  annotations: [],
});
