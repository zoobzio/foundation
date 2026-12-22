import type {
  Context,
  DataColumn,
  DirectoryBundle,
  DirectoryDataset,
  DirectoryDefinition,
  KindOptions,
  RecordsBundle,
  RecordsDataset,
  RecordsDefinition,
  SeriesBundle,
  SeriesDataset,
  SeriesDefinition,
} from "./types";

import { buildDataset } from "./build";
import { columnsOf, valueOf } from "./columns";
import {
  DATASET_DEFAULT_LOCALE,
  DATASET_DEFAULT_TIME_ZONE,
  DIRECTORY_DATASET,
  RECORDS_DATASET,
  SERIES_DATASET,
  SERIES_DEFAULT_AT,
  SERIES_DEFAULT_KEY,
} from "./constants";
import { foldersAt } from "./tree";

/** The zone and the locale a definition is read in. */
const contextOf = ({
  timeZone,
  locale,
}: {
  timeZone?: string;
  locale?: string;
}): Context => ({
  timeZone: timeZone ?? DATASET_DEFAULT_TIME_ZONE,
  locale: locale ?? DATASET_DEFAULT_LOCALE,
});

/** The columns of a definition as a search reads them, and as a bundle holds them. */
const columned = <T>(columns: readonly DataColumn<T>[]) => ({
  ...columnsOf<T>(
    columns.map(({ filterable, sortable, ...column }) => ({
      ...column,
      indexed: !(filterable === false && !sortable),
    })),
  ),
  held: columns.map(({ read: _r, ...column }) => column),
});

/**
 * A value as a time: an ISO 8601 date-time, a count of milliseconds
 * since the epoch, or a `Date`. `null` for anything else.
 */
const timeOf = (value: unknown): number | null => {
  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    !(value instanceof Date)
  )
    return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

/**
 * Defines a records dataset: records shown in columns, which a table
 * reads.
 *
 * ```ts
 * export default defineRecordsDataset<Order>({
 *   load: () => api.orders(),
 *   key: "id",
 *   columns: [
 *     { key: "id", label: "Order" },
 *     { key: "total", label: "Total", type: "currency", sortable: true },
 *     { key: "placed", label: "Placed", type: "datetime", sortable: true },
 *   ],
 * });
 * ```
 */
export const defineRecordsDataset = <T>(
  definition: RecordsDefinition<T>,
): RecordsDataset<T> => ({ ...definition, kind: RECORDS_DATASET.kind });

/**
 * Builds a records dataset: loads its records, and indexes them for the
 * search, each column that is filtered on or sorted by a field of the
 * index, matched as its type is. The records are kept as they were
 * loaded. The bundle is plain JSON, and holds nothing of the
 * definition's functions.
 *
 * Rejects where the load does, and where a column names an operator its
 * matcher has none of.
 */
export const buildRecordsDataset = async <T>(
  dataset: RecordsDataset<T>,
  options: KindOptions = {},
): Promise<RecordsBundle<T>> => {
  const { key, columns, locale, currency, timeZone, search, stopWords } =
    dataset;
  const context = contextOf(dataset);
  const records = await dataset.load(context);
  const { fields, words, held } = columned(columns);
  return buildDataset(
    records,
    {
      ...(search !== undefined && { search }),
      ...(stopWords !== undefined && { stopWords }),
      fields,
    },
    {
      ...RECORDS_DATASET,
      words,
      ...context,
      config: {
        key,
        columns: held,
        ...(locale !== undefined && { locale }),
        ...(currency !== undefined && { currency }),
        ...(timeZone !== undefined && { timeZone }),
      },
      ...(options.now && { now: options.now }),
    },
  );
};

/**
 * Defines a directory dataset: records in folders, which an explorer
 * and a browser read.
 *
 * ```ts
 * export default defineDirectoryDataset<Asset>({
 *   load: () => api.assets(),
 *   path: (asset) => asset.folder, // "media/logos"
 *   key: "id",
 *   label: "name",
 *   columns: [
 *     { key: "name", label: "Name", sortable: true },
 *     { key: "size", label: "Size", type: "filesize", sortable: true },
 *   ],
 *   folders: { media: { label: "Media" } },
 * });
 * ```
 */
export const defineDirectoryDataset = <T>(
  definition: DirectoryDefinition<T>,
): DirectoryDataset<T> => ({ ...definition, kind: DIRECTORY_DATASET.kind });

/**
 * Builds a directory dataset: a records dataset, indexed by the folder
 * each record is in too, the dataset's path. A record with no path is in
 * the root. `treeOf` reads the tree of an open one.
 *
 * Rejects where the load does, and where a column names an operator its
 * matcher has none of.
 */
export const buildDirectoryDataset = async <T>(
  dataset: DirectoryDataset<T>,
  options: KindOptions = {},
): Promise<DirectoryBundle<T>> => {
  const { key, label, link, columns, folders } = dataset;
  const { locale, currency, timeZone } = dataset;
  const { search, stopWords, path } = dataset;
  const context = contextOf(dataset);
  const records = await dataset.load(context);
  const { fields, words, held } = columned(columns);
  return buildDataset(
    records,
    {
      ...(search !== undefined && { search }),
      ...(stopWords !== undefined && { stopWords }),
      fields,
      path: (record) => path(record) ?? [],
    },
    {
      ...DIRECTORY_DATASET,
      words,
      ...context,
      config: {
        key,
        ...(label !== undefined && { label }),
        ...(link !== undefined && { link }),
        columns: held,
        ...(folders !== undefined && { folders: foldersAt(folders) }),
        ...(locale !== undefined && { locale }),
        ...(currency !== undefined && { currency }),
        ...(timeZone !== undefined && { timeZone }),
      },
      ...(options.now && { now: options.now }),
    },
  );
};

/**
 * Defines a series dataset: records in time, which a timeline and a
 * calendar read.
 *
 * ```ts
 * export default defineSeriesDataset<Post>({
 *   load: () => api.posts(),
 *   key: "slug",
 *   at: "published",
 *   label: "title",
 *   fields: {
 *     author: { label: "Author", read: (post) => post.author },
 *   },
 * });
 * ```
 */
export const defineSeriesDataset = <T>(
  definition: SeriesDefinition<T>,
): SeriesDataset<T> => ({ ...definition, kind: SERIES_DATASET.kind });

/**
 * Builds a series dataset: loads its records, puts them in the order of
 * their times, and indexes them for the search. The earliest is first,
 * records of one time are as they were loaded, and a record whose time
 * does not read as one is after the rest: `timed` is how many have one.
 * The bundle is plain JSON, and holds nothing of the definition's
 * functions.
 *
 * Rejects where the load does, and where a field names an operator its
 * matcher has none of.
 */
export const buildSeriesDataset = async <T>(
  dataset: SeriesDataset<T>,
  options: KindOptions = {},
): Promise<SeriesBundle<T>> => {
  const { key, at, end, label, link, timeZone, locale } = dataset;
  const { search, stopWords, fields } = dataset;
  const context = contextOf(dataset);
  const loaded = await dataset.load(context);

  const property = at ?? SERIES_DEFAULT_AT;
  const placed = loaded.map((record, place) => ({
    record,
    place,
    time: timeOf(valueOf(record, property)),
  }));
  placed.sort((a, b) => {
    if (a.time === null || b.time === null)
      return a.time === b.time ? a.place - b.place : a.time === null ? 1 : -1;
    return a.time - b.time || a.place - b.place;
  });

  // What a record is called: the property the definition names, or its key.
  const named = label ?? key ?? SERIES_DEFAULT_KEY;
  const name = (record: T) => {
    const value = valueOf(record, named);
    return value == null ? null : String(value);
  };

  return {
    ...buildDataset(
      placed.map(({ record }) => record),
      {
        ...(search !== undefined && { search }),
        ...(stopWords !== undefined && { stopWords }),
        ...(fields !== undefined && { fields }),
      },
      {
        ...SERIES_DATASET,
        words: name,
        ...context,
        config: {
          ...(key !== undefined && { key }),
          ...(at !== undefined && { at }),
          ...(end !== undefined && { end }),
          ...(label !== undefined && { label }),
          ...(link !== undefined && { link }),
          ...(timeZone !== undefined && { timeZone }),
          ...(locale !== undefined && { locale }),
        },
        ...(options.now && { now: options.now }),
      },
    ),
    timed: placed.filter(({ time }) => time !== null).length,
  };
};
