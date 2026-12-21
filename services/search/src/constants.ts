import type { Match, StateKey } from "./types";

/**
 * The fields of the container, for key-driven iteration independent of a
 * container's runtime keys.
 */
export const SEARCH_STATE_FIELDS: Record<StateKey, null> = {
  size: null,
  revision: null,
};

/** The version of a snapshot's form. A snapshot of another is not restored. */
export const SEARCH_VERSION = 2;

/**
 * The zone a `date` field's days, and a `datetime` field's times, are
 * read in, where a definition names none.
 */
export const SEARCH_DEFAULT_TIME_ZONE = "UTC";

/** The locale a `text` field's values are sorted in, where a definition names none. */
export const SEARCH_DEFAULT_LOCALE = "en-US";

/**
 * The operators of each matcher, by the name a filter carries and a
 * visitor types. `is not` keeps a record none of whose values match;
 * `in` keeps what is in a folder itself, and `under` what is in it or in
 * any folder below it.
 */
export const SEARCH_OPERATORS: Record<Match, readonly string[]> = {
  text: ["is", "is not", "contains"],
  number: ["is", "is not", "over", "under"],
  date: ["on", "before", "after"],
  datetime: ["on", "before", "after"],
  path: ["in", "under"],
};

/** The operator a filter with none is read as, by matcher. */
export const SEARCH_DEFAULT_OPERATORS: Record<Match, string> = {
  text: "is",
  number: "is",
  date: "on",
  datetime: "on",
  path: "under",
};

/**
 * The length a term of the free text has before a misspelling of it is
 * found, and how much of its length may differ: a short word misspelled
 * is too often another word.
 */
export const SEARCH_FUZZY_LENGTH = 5;
export const SEARCH_FUZZY = 0.2;

/** The most letters of a term that may differ. */
export const SEARCH_MAX_FUZZY = 2;

/**
 * The words of English too common to tell one record from another: left
 * out of an index, and of what is asked of it. The list Lucene ships.
 */
export const SEARCH_STOP_WORDS: readonly string[] = [
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "for",
  "if",
  "in",
  "into",
  "is",
  "it",
  "no",
  "not",
  "of",
  "on",
  "or",
  "such",
  "that",
  "the",
  "their",
  "then",
  "there",
  "these",
  "they",
  "this",
  "to",
  "was",
  "will",
  "with",
];

/** The language whose stop words an index leaves out where it names none. */
export const SEARCH_STOP_WORDS_LANGUAGE = "en";

/**
 * The share of an index's records a search finds past which they are put
 * in order by walking the whole index in the order it keeps, and under
 * which by sorting the ones found: one in this many.
 */
export const SEARCH_SORT_WALK = 8;
