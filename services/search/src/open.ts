import type { Index, Search } from "./types";

import { SearchService } from "./service";
import { createSearchState } from "./state";

/**
 * Opens an index that was built ahead: a search service, with a plain
 * container, restored from it. It reads no record, and is asked as any
 * search is.
 *
 * Throws for an index of another version.
 */
export const openIndex = (index: Index, id = "search"): Search => {
  const search = new SearchService(id, {}, createSearchState());
  search.restore(index);
  return search;
};
