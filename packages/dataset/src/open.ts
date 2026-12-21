import type { Bundle, OpenOptions, Opened } from "./types";
import type { Field } from "@zoobzio/query";

import { dateValues } from "@zoobzio/query";
import { openIndex } from "@zoobzio/search";

/**
 * Opens what every dataset holds: its index, and the query's config
 * over it. Each field the bundle labels is a field of the query, with
 * the operators the index holds for it and the values its value stage
 * suggests: what the definition said, or what the matcher has, the
 * values the records hold for `text` and `path`, and days for `date`
 * and `datetime`. A path with no label is in the index and not in the
 * query. With no words in the index the query takes no literal,
 * and with no field either there is nothing to search by.
 *
 * Throws for a bundle of another kind, or of another version of its
 * kind's form.
 */
export const openDataset = <K extends string>(
  bundle: Bundle,
  { kind, version, timeZone, now }: OpenOptions<K>,
): Opened => {
  if (bundle.kind !== kind)
    throw new Error(`Not a ${kind} dataset: ${String(bundle.kind)}`);
  if (bundle.version !== version)
    throw new Error(
      `A ${kind} dataset of version ${String(bundle.version)} is not read: rebuild it for version ${version}`,
    );

  const index = openIndex(bundle.index);

  const fields = Object.entries(bundle.fields).map(
    ([key, { label, values, free }]): [string, Field] => {
      const { match, operators, defaultOperator } = index.fields[key] ?? {};
      const suggested =
        values ??
        (free
          ? undefined
          : match === "date" || match === "datetime"
            ? dateValues(timeZone, now)
            : match === "text" || match === "path"
              ? index.values(key).map(String)
              : undefined);
      return [
        key,
        {
          label,
          ...(operators && { operators }),
          ...(defaultOperator !== undefined && { defaultOperator }),
          ...(suggested && { values: suggested }),
        },
      ];
    },
  );

  return {
    index,
    query: {
      ...(fields.length > 0 && { fields: Object.fromEntries(fields) }),
      ...(!index.text && { literals: {} }),
      searchable: index.text || fields.length > 0,
    },
  };
};
