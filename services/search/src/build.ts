import type { Definition, Index, Service } from "./types";

import { SearchService } from "./service";
import { createSearchState } from "./state";

/**
 * A search service over a definition, with a plain container: the
 * definition's zone, locale, and stop words are its config, and the rest
 * its wiring.
 */
export const searchOf = <R>(
  definition: Definition<R> = {},
  id = "search",
): Service<R> => {
  const { timeZone, locale, stopWords, ...wiring } = definition;
  return new SearchService<R>(
    id,
    {
      ...(timeZone !== undefined && { timeZone }),
      ...(locale !== undefined && { locale }),
      ...(stopWords !== undefined && { stopWords }),
    },
    createSearchState(),
    wiring,
  );
};

/**
 * Indexes records ahead: loads them into a search, and answers with its
 * snapshot, plain JSON that holds nothing of the definition's functions.
 * What an app does as it is built, to serve the index as a file.
 *
 * Throws where a field names a matcher there is none of, an operator its
 * matcher has none of, or a default operator it does not offer.
 */
export const buildIndex = <R>(
  records: readonly R[],
  definition: Definition<R> = {},
): Index => {
  const search = searchOf(definition);
  search.load(records);
  return search.snapshot();
};
