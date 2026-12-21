import type { BuildOptions, Bundle, Field, Searching } from "./types";

import { buildIndex } from "@zoobzio/search";
import { DATASET_PATH } from "./constants";

/** A field as it is indexed, which the query may have no name for. */
type Indexed<R> = Omit<Field<R>, "label"> & Partial<Pick<Field<R>, "label">>;

/**
 * Builds a dataset: indexes the records for the search, as
 * `@zoobzio/search` indexes records, keeps what the query calls each
 * field, and holds the records and the service's config beside them. A
 * dataset with a `path` is indexed by it too, under `DATASET_PATH`, and
 * the query is told of it where it has a label. The records are indexed
 * in the order they are given, so a search answers with their places in
 * it. The result is plain JSON, and holds nothing of the definition's
 * functions: what they gave is in it.
 *
 * Throws where a field names an operator its matcher has none of, and
 * where a dataset with a path has a field of the path's key.
 */
export const buildDataset = <R, K extends string, C>(
  records: R[],
  { search, stopWords, fields = {}, path }: Searching<R>,
  {
    kind,
    version,
    words,
    timeZone,
    locale,
    config,
    now,
  }: BuildOptions<R, K, C>,
): Bundle<K, R, C> => {
  const built = (now ?? (() => new Date()))();
  if (path !== undefined && fields[DATASET_PATH] !== undefined)
    throw new Error(
      `A dataset with a path has no field "${DATASET_PATH}" of its own: the path is indexed under it`,
    );
  const defined: [string, Indexed<R>][] = [
    ...Object.entries(fields),
    ...(path === undefined
      ? []
      : [
          [
            DATASET_PATH,
            {
              ...(typeof path === "function" ? { read: path } : path),
              match: "path",
            },
          ] satisfies [string, Indexed<R>],
        ]),
  ];
  return {
    kind,
    version,
    built: `${built.toISOString().slice(0, 19)}Z`,
    fields: Object.fromEntries(
      defined.flatMap(([key, { label, values }]) =>
        label === undefined
          ? []
          : [
              [
                key,
                {
                  label,
                  ...(Array.isArray(values) && { values: [...values] }),
                  ...(values === false && { free: true }),
                },
              ],
            ],
      ),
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
    config,
    records,
  };
};
