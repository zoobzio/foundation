import type {
  Config,
  DatasetOptions,
  FetchParams,
  FetchResult,
  OpenDataset,
  RowData,
  TableColumnDef,
} from "./types";
import type {
  RecordsBundle,
  Service as DatasetService,
} from "@zoobzio/dataset";

import { RECORDS_DATASET, openDataset, valueOf } from "@zoobzio/dataset";

/**
 * Opens a records dataset, as `@zoobzio/dataset` builds one: the config
 * and the actions of a table that reads it, with nothing asked of a
 * server. The fetch answers a page of the rows the free text and the
 * filters leave, as the dataset's index finds them, in the order the
 * sorts give, and the count of all of them. With no sort they are in the
 * order they were loaded.
 *
 * Each column of the dataset is a column of the table over the property
 * it names: its `key` the column's id, and the rest what the table
 * reads of a column, with the operators and the values its search has.
 * A column sorts where the dataset says it is `sortable`. A row is told
 * by the dataset's `key`. Where there is nothing to search by, no words
 * and no column to filter on, the config grants no `search`.
 *
 * What a search found is kept by the dataset until another is asked, so
 * the pages of one search are cut from one answer.
 *
 * It is handed the bundle, or the dataset service an app loaded it into.
 * Open a dataset once and hand it to each table over it. The rows are
 * the bundle's own, shared by all of them.
 */
export const openTableDataset = <T extends RowData>(
  source: RecordsBundle<T> | DatasetService<RecordsBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const { dataset, bundle, index, query } = openDataset(
    source,
    RECORDS_DATASET,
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

  const columns = defined.map(
    ({
      key: accessorKey,
      sortable,
      sortKey: _s,
      values: _v,
      ...meta
    }): TableColumnDef<T> => {
      const indexed = index.fields[accessorKey] !== undefined;
      const { operators, defaultOperator, values } =
        query.fields?.[accessorKey] ?? {};
      return {
        accessorKey,
        enableSorting: indexed && sortable === true,
        meta: {
          ...meta,
          ...(operators && { operators }),
          ...(defaultOperator !== undefined && { defaultOperator }),
          ...(values && { values }),
        },
      };
    },
  );

  const searchable =
    index.text ||
    defined.some(
      ({ key: column, filterable }) =>
        index.fields[column] !== undefined && filterable !== false,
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
