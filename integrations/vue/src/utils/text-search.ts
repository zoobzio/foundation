import type { SearchMode } from "../types/components/text-search";
import type { Service as Query } from "@zoobzio/query";

import { QUERY_TEXT_KEY } from "@zoobzio/query";

/**
 * Whether a query takes free text: whether its literals hold the text
 * literal. A dataset with no words indexed takes none.
 */
export const takesText = (query: Query): boolean =>
  QUERY_TEXT_KEY in query.literals;

/**
 * Whether a view draws its search: where its service says it is
 * searchable, and, for a search drawn as plain text, where the query
 * takes free text at all.
 */
export const isSearchShown = (
  query: Query,
  searchable: boolean,
  mode: SearchMode,
): boolean => searchable && (mode !== "text" || takesText(query));

/**
 * Commits a text as the query's free text, the space around it aside:
 * the text literal is written, or taken out for an empty text, and every
 * other clause is left as it is. A text the query already holds changes
 * nothing, so nothing is fetched again.
 */
export const writeText = (query: Query, value: string): void => {
  const text = value.trim();
  if (text === query.text) return;
  if (text) {
    query.add({ kind: "literal", key: QUERY_TEXT_KEY, value: text });
    return;
  }
  const index = query.clauses.findIndex(
    (clause) => clause.kind === "literal" && clause.key === QUERY_TEXT_KEY,
  );
  if (index >= 0) query.remove(index);
};
