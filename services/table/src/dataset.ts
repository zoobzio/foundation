import type {
  Config,
  DatasetOptions,
  FetchParams,
  FetchResult,
  HeadDataset,
  OpenDataset,
  RowData,
  TableColumnDef,
} from "./types";
import type {
  Head,
  Query,
  RecordsBundle,
  RecordsConfig,
  Service as DatasetService,
} from "@zoobzio/dataset";

import {
  RECORDS_DATASET,
  openDataset,
  openHead,
  valueOf,
} from "@zoobzio/dataset";

/** What a table's config is read off: a dataset's own, and what its index tells. */
type Read<T> = {
  config: RecordsConfig<T>;
  query: Query;
  text: boolean;
  described: Head["described"];
};

/**
 * The page a fetch answers with, cut from what the dataset's search
 * finds: the rows the free text and the filters leave, in the order the
 * sorts give, and the count of all of them.
 */
const searchOf =
  <T extends RowData>(dataset: DatasetService<RecordsBundle<T>>) =>
  ({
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

/** A table's config over a records dataset, read off its bundle or its head. */
const configOf = <T extends RowData>({
  config: { key, columns: defined, ...settings },
  query,
  text,
  described,
}: Read<T>): Config<T> => {
  const columns = defined.map(
    ({
      key: accessorKey,
      sortable,
      sortKey: _s,
      values: _v,
      ...meta
    }): TableColumnDef<T> => {
      const indexed = described[accessorKey] !== undefined;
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
    text ||
    defined.some(
      ({ key: column, filterable }) =>
        described[column] !== undefined && filterable !== false,
    );

  return {
    ...settings,
    columns,
    getRowId: (row) => String(valueOf(row, key)),
    ...(query.literals && { literals: query.literals }),
    ...(!searchable && { permissions: { search: false } }),
  };
};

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
  const search = searchOf(dataset);
  return {
    dataset,
    bundle,
    config: configOf({
      config: bundle.config,
      query,
      text: index.text,
      described: index.fields,
    }),
    actions: { fetch: async (params) => search(params) },
    search,
  };
};

/**
 * Opens a records dataset by its head, before its bundle is loaded: the
 * config and the actions of a table that reads it, as `openTableDataset`
 * answers with them. The config is read off the head alone, so a table
 * is made, its columns and its search with it, with nothing fetched. The
 * fetch loads the dataset first, where it has not loaded, and answers as
 * an open dataset's does: a table whose page came with the page it is
 * drawn in asks for the bundle only once a visitor sorts, searches, or
 * turns the page. A column's values are asked of the dataset the same
 * way.
 *
 * It is handed the head, and the dataset service the bundle is loaded
 * into, which an app makes once for each dataset.
 */
export const openTableHead = <T extends RowData>(
  head: Head<RecordsBundle<T>>,
  source: DatasetService<RecordsBundle<T>>,
  options: DatasetOptions = {},
): HeadDataset<T> => {
  const { dataset, query } = openHead(head, source, RECORDS_DATASET, options);
  const search = searchOf(dataset);
  return {
    dataset,
    config: configOf({
      config: head.config,
      query,
      text: head.text,
      described: head.described,
    }),
    actions: {
      fetch: async (params) => {
        await dataset.init();
        return search(params);
      },
    },
  };
};
