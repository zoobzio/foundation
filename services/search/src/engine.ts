import type { Key } from "./types";
import type { Options, SearchOptions } from "minisearch";

import MiniSearch from "minisearch";
import {
  SEARCH_FUZZY,
  SEARCH_FUZZY_LENGTH,
  SEARCH_MAX_FUZZY,
} from "./constants";
import { fold } from "./match";

/** A record as the engine indexes it: its place, and its words. */
export type Doc = { id: Key; text: string };

/** The one field the engine indexes: a record's words. */
export const ENGINE_FIELD = "text";

/** A word as a term: folded, and nothing where empty. */
const termOf = (word: string): string | null => fold(word) || null;

/**
 * The engine's options over the words an index leaves out. An index is
 * loaded with the ones it was built with, so a word is left out of what
 * is asked as it was left out of what is held.
 */
export const engineOptions = (stops: ReadonlySet<string>): Options<Doc> => ({
  idField: "id",
  fields: [ENGINE_FIELD],
  processTerm: (word) => {
    const held = termOf(word);
    return held !== null && !stops.has(held) ? held : null;
  },
});

/**
 * How the free text is asked: every term must be found, a term matches
 * the words it begins, as a visitor is still typing it, and a long one
 * the words it nearly spells.
 */
export const ENGINE_SEARCH: SearchOptions = {
  combineWith: "AND",
  prefix: true,
  fuzzy: (word) => (word.length >= SEARCH_FUZZY_LENGTH ? SEARCH_FUZZY : false),
  maxFuzzy: SEARCH_MAX_FUZZY,
};

/**
 * How a lone stop word is asked: as the beginning of a word alone. It is
 * a word a visitor may still be typing, `the` on the way to `theology`,
 * and never one to be found misspelled.
 */
export const ENGINE_SEARCH_BEGINNING: SearchOptions = {
  ...ENGINE_SEARCH,
  fuzzy: false,
};

/** The terms of a text as they are asked: none is left out here. */
export const ENGINE_ASKED: Pick<SearchOptions, "processTerm"> = {
  processTerm: termOf,
};

/** The terms of a text, as the engine reads them, stop words among them. */
export const termsOf = (text: string): string[] => {
  const tokenize: (text: string) => string[] =
    MiniSearch.getDefault("tokenize");
  return tokenize(text)
    .map((word) => termOf(word))
    .filter((word): word is string => word !== null);
};
