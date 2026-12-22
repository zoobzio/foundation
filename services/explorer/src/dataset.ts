import type { Config, DatasetOptions, OpenDataset } from "./types";
import type {
  DirectoryBundle,
  Service as DatasetService,
} from "@zoobzio/dataset";

import {
  DIRECTORY_DATASET,
  openDataset,
  treeOf,
  valueOf,
} from "@zoobzio/dataset";
import { EXPLORER_DEFAULT_LOCALE } from "./constants";

/**
 * Opens a directory dataset, as `@zoobzio/dataset` builds one: the
 * config and the actions of an explorer that reads it, with nothing asked
 * of a server. The fetch answers a branch from the dataset's index, as
 * `treeOf` reads a tree: the files in the folder that the free text and
 * the filters leave, in the order the sort gives, and the folders right
 * under it that lead to one, in or under them. With no sort the files
 * are in the order they were loaded.
 *
 * A folder is known by its key and labelled as the dataset's `folders`
 * say, by its key where they say nothing; its `count` is the files
 * found in it and under it, all of them where nothing is searched for.
 * The folders are in the order of their labels, whatever the sort. A
 * search does not look in a folder's name.
 *
 * What a search found is kept by the dataset until another is asked, so
 * every branch of one search is cut from one answer.
 *
 * Where the dataset names a `link`, the config's `link` answers what a
 * file holds under it.
 *
 * Each column is the explorer's own, with the operators and the values
 * its search has. Where there is nothing to search by, no words and no
 * column to filter on, the config is not `searchable`.
 *
 * It is handed the bundle, or the dataset service an app loaded it into:
 * an explorer and a browser read one directory, so hand both the one
 * service. The files are the bundle's own, shared by all of them.
 */
export const openExplorerDataset = <T>(
  source: DirectoryBundle<T> | DatasetService<DirectoryBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const opened = openDataset(source, DIRECTORY_DATASET, options);
  const { dataset, bundle, query } = opened;
  const {
    key,
    label,
    link,
    columns: defined,
    folders,
    ...settings
  } = bundle.config;
  const { search, columns, searchable } = treeOf(opened, {
    columns: defined,
    ...(folders !== undefined && { folders }),
    locale: settings.locale ?? EXPLORER_DEFAULT_LOCALE,
  });

  const config: Config<T> = {
    ...settings,
    columns,
    fileKey: key,
    ...(label !== undefined && { fileLabel: label }),
    ...(link !== undefined && {
      link: (row) => {
        const href = valueOf(row, link);
        return typeof href === "string" && href !== "" ? href : undefined;
      },
    }),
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
