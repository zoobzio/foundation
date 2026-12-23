import type {
  Bundle,
  Config,
  Head,
  OpenOptions,
  OpenedHead,
  Query,
  Service,
} from "./types";
import type { Field, Provider } from "@zoobzio/query";
import type { Described } from "@zoobzio/search";

import { dateValues } from "@zoobzio/query";

/**
 * The head of a bundle: all of it but the records and their index, and
 * what the index tells of itself. Plain JSON, as the bundle is.
 */
export const headOf = <B extends Bundle>(bundle: B): Head<B> => {
  const { records: _r, index, ...rest } = bundle;
  return {
    ...rest,
    text: index.engine !== null,
    timeZone: index.timeZone,
    described: Object.fromEntries(
      Object.entries(index.fields).map(
        ([key, { match, operators, defaultOperator }]): [string, Described] => [
          key,
          {
            match,
            ...(operators && { operators }),
            ...(defaultOperator !== undefined && { defaultOperator }),
          },
        ],
      ),
    ),
  };
};

/**
 * The values of a field, asked of a dataset that may not have loaded:
 * the dataset is loaded by the first ask, and the values the loaded
 * query holds for the field are narrowed by the term, as the query
 * narrows a list.
 */
const asked =
  (dataset: Service, key: string): Provider =>
  async (term) => {
    await dataset.init();
    const values = dataset.query.fields?.[key]?.values;
    if (!Array.isArray(values)) return [];
    const found = term.toLowerCase();
    return values.filter(
      (value: string) => !found || value.toLowerCase().includes(found),
    );
  };

/**
 * The query's config over a head, as `queryOf` reads one over an open
 * index: the same fields, operators, and literals. What a field's value
 * stage suggests is the one difference: a list the definition gave, and
 * the days of a date, are held as they are, and the values the records
 * hold are asked of the dataset as they are wanted.
 */
export const headQuery = (
  head: Pick<Head, "fields" | "text" | "timeZone" | "described">,
  dataset: Service,
  now?: () => Date,
): Query => {
  const fields = Object.entries(head.fields).map(
    ([key, { label, values, free }]): [string, Field] => {
      const { match, operators, defaultOperator } = head.described[key] ?? {};
      const suggested =
        values ??
        (free
          ? undefined
          : match === "date" || match === "datetime"
            ? dateValues(head.timeZone, now)
            : match === "text" || match === "path"
              ? asked(dataset, key)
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
    ...(!head.text && { literals: {} }),
    searchable: head.text || fields.length > 0,
  };
};

/**
 * Opens a dataset by its head, for a service that reads it: what the
 * service's own `open` starts from where the bundle is not at hand yet.
 * Nothing is loaded. Throws for a head of another kind or version than
 * `config` names, and for a dataset service of another kind.
 */
export const openHead = <B extends Bundle>(
  head: Head<B>,
  dataset: Service<B>,
  config: Config<B["kind"]>,
  options: OpenOptions = {},
): OpenedHead<B> => {
  if (head.kind !== config.kind || dataset.config.kind !== config.kind)
    throw new Error(
      `Not a ${config.kind} dataset: ${String(
        head.kind !== config.kind ? head.kind : dataset.config.kind,
      )}`,
    );
  if (head.version !== config.version)
    throw new Error(
      `A ${config.kind} dataset of version ${String(head.version)} is not read: rebuild it for version ${config.version}`,
    );
  return { dataset, head, query: headQuery(head, dataset, options.now) };
};
