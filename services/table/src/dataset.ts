import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetDefinition,
  DatasetOptions,
  FetchParams,
  FetchResult,
  OpenDataset,
  RowData,
  TableColumnDef,
} from "./types";
import type { Service as DatasetService } from "@zoobzio/dataset";

import {
  buildDataset,
  columnsOf,
  openDataset,
  valueOf,
} from "@zoobzio/dataset";
import {
  TABLE_DATASET_KIND,
  TABLE_DATASET_VERSION,
  TABLE_DEFAULT_LOCALE,
  TABLE_DEFAULT_TIME_ZONE,
} from "./constants";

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

  const { fields, words } = columnsOf<T>(
    columns.map(({ accessorKey, enableSorting, meta = {}, read }) => ({
      key: accessorKey,
      label: meta.label ?? accessorKey,
      type: meta.type,
      indexed: !(meta.filterable === false && enableSorting === false),
      read,
      operators: meta.operators,
      defaultOperator: meta.defaultOperator,
      values: meta.values,
    })),
  );

  const { search, stopWords } = dataset;
  return buildDataset(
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
      config: {
        key,
        columns: columns.map(({ read: _r, ...column }) => column),
        ...(initialState !== undefined && { initialState }),
        ...(locale !== undefined && { locale }),
        ...(currency !== undefined && { currency }),
        ...(timeZone !== undefined && { timeZone }),
      },
      ...(options.now && { now: options.now }),
    },
  );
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
 * What a search found is kept by the dataset until another is asked, so
 * the pages of one search are cut from one answer.
 *
 * It is handed the bundle, or the dataset service an app loaded it into.
 * Open a dataset once and hand it to each table over it. The rows are
 * the bundle's own, shared by all of them.
 */
export const openTableDataset = <T extends RowData>(
  source: DatasetBundle<T> | DatasetService<DatasetBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const { dataset, bundle, index, query } = openDataset(
    source,
    { kind: TABLE_DATASET_KIND, version: TABLE_DATASET_VERSION },
    options,
  );
  const { key, columns: defined, ...settings } = bundle.config;

  const search = ({
    pagination: { pageIndex, pageSize },
    sorting,
    query: text,
    filters,
  }: FetchParams): FetchResult<T> => {
    const found = dataset.search(
      { text, filters },
      sorting.map(({ id, desc }) => ({
        key: id,
        direction: desc ? "desc" : "asc",
      })),
    );
    const size = pageSize > 0 ? pageSize : found.length;
    const from = Math.max(0, pageIndex) * size;
    return {
      data: dataset.read(found.slice(from, from + size)),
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
    dataset,
    bundle,
    config,
    actions: { fetch: async (params) => search(params) },
    search,
  };
};
