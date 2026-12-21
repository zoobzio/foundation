import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetDefinition,
  DatasetOptions,
  OpenDataset,
} from "./types";
import type { Service as DatasetService } from "@zoobzio/dataset";

import {
  buildDataset,
  columnsOf,
  foldersAt,
  openDataset,
  treeOf,
} from "@zoobzio/dataset";
import {
  EXPLORER_DATASET_KIND,
  EXPLORER_DATASET_VERSION,
  EXPLORER_DEFAULT_LOCALE,
  EXPLORER_DEFAULT_TIME_ZONE,
} from "./constants";

/**
 * Defines an explorer dataset: how an app builds the tree an explorer
 * reads with no backend behind it.
 *
 * ```ts
 * export default defineExplorerDataset<Asset>({
 *   load: () => api.assets(),
 *   path: (asset) => asset.folder, // "media/logos"
 *   fileKey: "id",
 *   columns: [
 *     { key: "name", label: "Name", sortable: true },
 *     { key: "size", label: "Size", type: "filesize", sortable: true },
 *   ],
 *   folders: { media: { label: "Media" } },
 * });
 * ```
 */
export const defineExplorerDataset = <T>(
  definition: DatasetDefinition<T>,
): Dataset<T> => ({ ...definition, kind: EXPLORER_DATASET_KIND });

/**
 * Builds a dataset: loads its files, and indexes them for the search, as
 * `@zoobzio/search` indexes records, each by the folder it is in, the
 * dataset's path. Each column that is filtered on or sorted by is a
 * field of the index, matched as its type is. The bundle is plain JSON,
 * and holds nothing of the definition's functions: what they gave is in
 * it.
 *
 * The files are kept as they were loaded: the order a branch with no
 * sort shows them in. A file with no path is in the root.
 *
 * Rejects where the load does, and where a column names an operator its
 * matcher has none of.
 */
export const buildExplorerDataset = async <T>(
  dataset: Dataset<T>,
  options: DatasetOptions = {},
): Promise<DatasetBundle<T>> => {
  const { fileKey, fileLabel, columns, folders, locale, currency, timeZone } =
    dataset;
  const context = {
    timeZone: timeZone ?? EXPLORER_DEFAULT_TIME_ZONE,
    locale: locale ?? EXPLORER_DEFAULT_LOCALE,
  };

  const records = await dataset.load(context);

  const { fields, words } = columnsOf<T>(
    columns.map(({ filterable, sortable, ...column }) => ({
      ...column,
      indexed: !(filterable === false && !sortable),
    })),
  );

  const { search, stopWords, path } = dataset;
  return buildDataset(
    records,
    {
      ...(search !== undefined && { search }),
      ...(stopWords !== undefined && { stopWords }),
      fields,
      path: (file) => path(file) ?? [],
    },
    {
      kind: EXPLORER_DATASET_KIND,
      version: EXPLORER_DATASET_VERSION,
      words,
      ...context,
      config: {
        fileKey,
        ...(fileLabel !== undefined && { fileLabel }),
        columns: columns.map(({ read: _r, ...column }) => column),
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
 * Opens a built dataset: the config and the actions of an explorer that
 * reads it, with nothing asked of a server. The fetch answers a branch
 * of the tree from the dataset's index: the files in the folder that the
 * free text and the filters leave, in the order the sort gives, and the
 * folders right under it that lead to one, in or under them. With no
 * sort the files are in the order they were loaded.
 *
 * A folder is known by its key and labelled as the dataset's `folders`
 * say, by its key where they say nothing; its `count` is the files
 * found in it and under it, all of them where nothing is searched for.
 * The folders are in the order of their labels, whatever the sort. A
 * search does not look in a folder's name.
 *
 * What a search found is kept by the dataset until another is asked, so
 * every branch of one search is cut from one answer: an explorer that
 * asks each branch in view again searches once.
 *
 * Each column is the explorer's own, with the operators and the values
 * its search has. Where there is nothing to search by, no words and no
 * column to filter on, the config is not `searchable`.
 *
 * It is handed the bundle, or the dataset service an app loaded it into.
 * Open a dataset once and hand it to each explorer over it. The files
 * are the bundle's own, shared by all of them.
 */
export const openExplorerDataset = <T>(
  source: DatasetBundle<T> | DatasetService<DatasetBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const opened = openDataset(
    source,
    { kind: EXPLORER_DATASET_KIND, version: EXPLORER_DATASET_VERSION },
    options,
  );
  const { dataset, bundle, query } = opened;
  const { fileKey, columns: defined, folders, ...settings } = bundle.config;
  const { search, columns, searchable } = treeOf(opened, {
    columns: defined,
    ...(folders !== undefined && { folders }),
    locale: settings.locale ?? EXPLORER_DEFAULT_LOCALE,
  });

  const config: Config<T> = {
    ...settings,
    columns,
    fileKey,
    ...(query.literals && { literals: query.literals }),
    ...(!searchable && { searchable: false }),
  };

  return {
    dataset,
    bundle,
    config,
    actions: { fetch: async (params) => search(params) },
    search,
  };
};
