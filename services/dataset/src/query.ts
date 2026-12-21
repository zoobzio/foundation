import type { Bundle, Query } from "./types";
import type { Field } from "@zoobzio/query";
import type { Search } from "@zoobzio/search";

import { dateValues } from "@zoobzio/query";

/**
 * The query's config over an open index: each field the bundle labels is
 * a field of the query, with the operators the index holds for it and
 * the values its value stage suggests: what the definition said, or what
 * the matcher has, the values the records hold for `text` and `path`,
 * and days for `date` and `datetime`, in the zone the records were read
 * in. A path with no label is in the index and not in the query. With no
 * words in the index the query takes no literal, and with no field
 * either there is nothing to search by.
 */
export const queryOf = (
  bundle: Pick<Bundle, "fields">,
  index: Search,
  now?: () => Date,
): Query => {
  const fields = Object.entries(bundle.fields).map(
    ([key, { label, values, free }]): [string, Field] => {
      const { match, operators, defaultOperator } = index.fields[key] ?? {};
      const suggested =
        values ??
        (free
          ? undefined
          : match === "date" || match === "datetime"
            ? dateValues(index.timeZone, now)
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
    ...(fields.length > 0 && { fields: Object.fromEntries(fields) }),
    ...(!index.text && { literals: {} }),
    searchable: index.text || fields.length > 0,
  };
};
