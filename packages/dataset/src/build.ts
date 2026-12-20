import type { BuildOptions, Bundle, Searching } from "./types";

import { buildIndex } from "@zoobzio/search";

/**
 * Builds what every dataset holds: indexes the records for the search,
 * as `@zoobzio/search` indexes records, and keeps what the query calls
 * each field. The records are indexed in the order they are given, so a
 * search answers with their places in it. The result is plain JSON, and
 * holds nothing of the definition's functions: what they gave is in it.
 *
 * Throws where a field names an operator its matcher has none of.
 */
export const buildDataset = <R, K extends string>(
  records: readonly R[],
  { search, stopWords, fields = {} }: Searching<R>,
  { kind, version, words, timeZone, locale, now }: BuildOptions<R, K>,
): Bundle<K> => {
  const built = (now ?? (() => new Date()))();
  const defined = Object.entries(fields);
  return {
    kind,
    version,
    built: `${built.toISOString().slice(0, 19)}Z`,
    fields: Object.fromEntries(
      defined.map(([key, { label, values }]) => [
        key,
        {
          label,
          ...(Array.isArray(values) && { values: [...values] }),
          ...(values === false && { free: true }),
        },
      ]),
    ),
    index: buildIndex(records, {
      ...(search !== false && { text: search ?? words }),
      ...(stopWords !== undefined && { stopWords }),
      fields: Object.fromEntries(
        defined.map(([key, { read, match, operators, defaultOperator }]) => [
          key,
          {
            read,
            ...(match !== undefined && { match }),
            ...(operators !== undefined && { operators }),
            ...(defaultOperator !== undefined && { defaultOperator }),
          },
        ]),
      ),
      timeZone,
      locale,
    }),
  };
};
