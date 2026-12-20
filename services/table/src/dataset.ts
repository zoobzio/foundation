import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetColumn,
  DatasetDefinition,
  DatasetOptions,
  FetchParams,
  FetchResult,
  OpenDataset,
  RowData,
  TableColumnDef,
} from "./types";
import type { Field } from "@zoobzio/dataset";

import { buildDataset, openDataset } from "@zoobzio/dataset";
import {
  TABLE_DATASET_KIND,
  TABLE_DATASET_MATCHES,
  TABLE_DATASET_VERSION,
  TABLE_DEFAULT_LOCALE,
  TABLE_DEFAULT_TIME_ZONE,
} from "./constants";

/** One value of a column, as a search holds it. */
type Held = string | number;

/** The value of a property of a row, by the property's name. */
const valueOf = (row: object, property: string): unknown =>
  Object.entries(row).find(([name]) => name === property)?.[1];

/**
 * A value of a row as a search holds it: text and a number as they are,
 * a boolean and a `Date` as the text of one, and nothing for the rest.
 */
const held = (value: unknown): Held | null =>
  typeof value === "string" || typeof value === "number"
    ? value
    : typeof value === "boolean"
      ? String(value)
      : value instanceof Date
        ? value.toISOString()
        : null;

/** What a column holds of a row where it names no `read`: the property. */
const propertyOf =
  (property: string) =>
  (row: object): Held | Held[] | null => {
    const value = valueOf(row, property);
    return Array.isArray(value)
      ? value.map(held).filter((one): one is Held => one !== null)
      : held(value);
  };

/**
 * The matcher a column is searched by: its type's, `text` for a column
 * of no type, and none for a type with none, or for a column that is
 * neither filtered on nor sorted by.
 */
const matchOf = <T extends RowData>({
  enableSorting,
  meta,
}: Pick<DatasetColumn<T>, "enableSorting" | "meta">) =>
  meta?.filterable === false && enableSorting === false
    ? null
    : TABLE_DATASET_MATCHES[meta?.type ?? "text"];

/**
 * Defines a table dataset: how an app builds the rows a table reads
 * with no backend behind it.
 *
 * ```ts
 * export default defineTableDataset<Order>({
 *   load: () => api.orders(),
 *   key: "id",
 *   columns: [
 *     { accessorKey: "id", meta: { label: "Order" } },
 *     { accessorKey: "total", meta: { label: "Total", type: "currency" } },
 *     { accessorKey: "placed", meta: { label: "Placed", type: "datetime" } },
 *   ],
 *   initialState: { sorting: [{ id: "placed", desc: true }] },
 * });
 * ```
 */
export const defineTableDataset = <T extends RowData>(
  definition: DatasetDefinition<T>,
): Dataset<T> => ({ ...definition, kind: TABLE_DATASET_KIND });

/**
 * Builds a dataset: loads its rows, and indexes them for the search, as
 * `@zoobzio/search` indexes records. Each column that is filtered on or
 * sorted by is a field of the index, matched as its type is. The bundle
 * is plain JSON, and holds nothing of the definition's functions: what
 * they gave is in it.
 *
 * The rows are kept as they were loaded: the order a table with no sort
 * shows them in.
 *
 * Rejects where the load does, and where a column names an operator its
 * matcher has none of.
 */
export const buildTableDataset = async <T extends RowData>(
  dataset: Dataset<T>,
  options: DatasetOptions = {},
): Promise<DatasetBundle<T>> => {
  const { key, columns, initialState, locale, currency, timeZone } = dataset;
  const context = {
    timeZone: timeZone ?? TABLE_DEFAULT_TIME_ZONE,
    locale: locale ?? TABLE_DEFAULT_LOCALE,
  };

  const records = await dataset.load(context);

  const fields: Record<string, Field<T>> = {};
  for (const column of columns) {
    const match = matchOf(column);
    if (match === null) continue;
    const { accessorKey, meta = {}, read } = column;
    const { label, operators, defaultOperator, values } = meta;
    fields[accessorKey] = {
      label: label ?? accessorKey,
      match,
      read: read ?? propertyOf(accessorKey),
      ...(operators !== undefined && { operators }),
      ...(defaultOperator !== undefined && { defaultOperator }),
      ...(values !== undefined && { values }),
    };
  }

  // A row's words: what its columns of text hold.
  const worded = columns
    .filter(({ meta }) => (meta?.type ?? "text") === "text")
    .map(({ accessorKey, read }) => read ?? propertyOf(accessorKey));
  const words = (row: T) =>
    worded
      .flatMap((read) => [read(row)].flat())
      .filter((word) => word != null)
      .map((word) => String(word));

  const { search, stopWords } = dataset;
  return {
    ...buildDataset(
      records,
      {
        ...(search !== undefined && { search }),
        ...(stopWords !== undefined && { stopWords }),
        fields,
      },
      {
        kind: TABLE_DATASET_KIND,
        version: TABLE_DATASET_VERSION,
        words,
        ...context,
        ...(options.now && { now: options.now }),
      },
    ),
    config: {
      key,
      columns: columns.map(({ read: _r, ...column }) => column),
      ...(initialState !== undefined && { initialState }),
      ...(locale !== undefined && { locale }),
      ...(currency !== undefined && { currency }),
      ...(timeZone !== undefined && { timeZone }),
    },
    records,
  };
};

/**
 * Opens a built dataset: the config and the actions of a table that
 * reads it, with nothing asked of a server. The fetch answers a page of
 * the rows the free text and the filters leave, as the dataset's index
 * finds them, in the order the sorts give, and the count of all of them.
 * With no sort they are in the order they were loaded.
 *
 * Each column is the table's own, over the property it names, with the
 * operators and the values its search has; a column the index holds
 * nothing of does not sort. A row is told by the dataset's `key`.
 * Where there is nothing to search by, no words and no column to filter
 * on, the config grants no `search`.
 *
 * What a search found is kept until another is asked, so the pages of
 * one search are cut from one answer.
 *
 * Open a dataset once and hand it to each table over it. The rows are
 * the bundle's own, shared by all of them.
 */
export const openTableDataset = <T extends RowData>(
  bundle: DatasetBundle<T>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const { key, columns: defined, ...settings } = bundle.config;
  const { index, query } = openDataset(bundle, {
    kind: TABLE_DATASET_KIND,
    version: TABLE_DATASET_VERSION,
    timeZone: settings.timeZone ?? TABLE_DEFAULT_TIME_ZONE,
    ...(options.now && { now: options.now }),
  });

  let asked: string | null = null;
  let found: number[] = [];

  const search = ({
    pagination: { pageIndex, pageSize },
    sorting,
    query,
    filters,
  }: FetchParams): FetchResult<T> => {
    const asking = JSON.stringify([query, filters, sorting]);
    if (asking !== asked) {
      found = index.search(
        { text: query, filters },
        sorting.map(({ id, desc }) => ({
          key: id,
          direction: desc ? "desc" : "asc",
        })),
      );
      asked = asking;
    }
    const size = pageSize > 0 ? pageSize : found.length;
    const from = Math.max(0, pageIndex) * size;
    return {
      data: found.slice(from, from + size).flatMap((at) => {
        const row = bundle.records[at];
        return row === undefined ? [] : [row];
      }),
      rowCount: found.length,
    };
  };

  const columns = defined.map(({ meta, ...column }): TableColumnDef<T> => {
    const indexed = index.fields[column.accessorKey] !== undefined;
    const { operators, defaultOperator, values } =
      query.fields?.[column.accessorKey] ?? {};
    const { values: _v, ...rest } = meta ?? {};
    return {
      ...column,
      ...(!indexed && { enableSorting: false }),
      meta: {
        ...rest,
        ...(operators && { operators }),
        ...(defaultOperator !== undefined && { defaultOperator }),
        ...(values && { values }),
      },
    };
  });

  const searchable =
    index.text ||
    defined.some(
      ({ accessorKey, meta }) =>
        index.fields[accessorKey] !== undefined && meta?.filterable !== false,
    );

  const config: Config<T> = {
    ...settings,
    columns,
    getRowId: (row) => String(valueOf(row, key)),
    ...(query.literals && { literals: query.literals }),
    ...(!searchable && { permissions: { search: false } }),
  };

  return {
    bundle,
    config,
    actions: { fetch: async (params) => search(params) },
    search,
  };
};
