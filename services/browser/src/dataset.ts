import type {
  BrowserColumn,
  Config,
  DatasetOptions,
  HeadDataset,
  OpenDataset,
} from "./types";
import type {
  DirectoryBundle,
  DirectoryConfig,
  Head,
  Query,
  Service as DatasetService,
} from "@zoobzio/dataset";

import {
  DIRECTORY_DATASET,
  headTreeOf,
  openDataset,
  openHead,
  treeOf,
} from "@zoobzio/dataset";
import { BROWSER_DEFAULT_LOCALE } from "./constants";

/** What a tree is told of a directory: its columns, its folders, and its locale. */
const treeOptions = <T>({
  config: { columns, folders, locale },
}: {
  config: DirectoryConfig<T>;
}) => ({
  columns,
  ...(folders !== undefined && { folders }),
  locale: locale ?? BROWSER_DEFAULT_LOCALE,
});

/** A browser's config over a directory, read off its bundle's config or its head's. */
const configOf = <T>(
  {
    key,
    label: _l,
    link: _k,
    columns: _c,
    folders: _f,
    ...settings
  }: DirectoryConfig<T>,
  columns: BrowserColumn<T>[],
  searchable: boolean,
  query: Query,
): Config<T> => ({
  ...settings,
  columns,
  fileKey: key,
  ...(query.literals && { literals: query.literals }),
  ...(!searchable && { searchable: false }),
});

/**
 * Opens a directory dataset, as `@zoobzio/dataset` builds one: the
 * config and the actions of a browser that reads it, with nothing asked
 * of a server. The fetch answers the folder a browser stands in from the dataset's index, as
 * `treeOf` reads a tree: the files in the folder that the free text and
 * the filters leave, in the order the sort gives, and the folders right
 * under it that lead to one, in or under them. With no sort the files
 * are in the order they were loaded.
 *
 * A folder is known by its key and labelled as the dataset's `folders`
 * say, by its key where they say nothing; its `count` is the files
 * found in it and under it, all of them where nothing is searched for.
 * The folders are in the order of their labels, whatever the sort. A
 * search does not look in a folder's name. A browser's search goes with
 * it as a visitor opens a folder, so under one a visitor opens their way
 * down to what was found, and each folder on the way is cut from the one
 * answer the dataset keeps.
 *
 * Each column is the browser's own, with the operators and the values
 * its search has. Where there is nothing to search by, no words and no
 * column to filter on, the config is not `searchable`.
 *
 * It is handed the bundle, or the dataset service an app loaded it into:
 * an explorer and a browser read one directory, so hand both the one
 * service. The files are the bundle's own, shared by all of them.
 */
export const openBrowserDataset = <T>(
  source: DirectoryBundle<T> | DatasetService<DirectoryBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const opened = openDataset(source, DIRECTORY_DATASET, options);
  const { dataset, bundle, query } = opened;
  const { search, columns, searchable } = treeOf(opened, treeOptions(bundle));
  return {
    dataset,
    bundle,
    config: configOf(bundle.config, columns, searchable, query),
    actions: { fetch: async (params) => search(params) },
    search,
  };
};

/**
 * Opens a directory dataset by its head, before its bundle is loaded:
 * the config and the actions of a browser that reads it, as
 * `openBrowserDataset` answers with them. The config is read off the
 * head alone, so a browser is made with nothing fetched. The fetch loads
 * the dataset first, where it has not loaded: a browser whose root came
 * with the page it is drawn in asks for the bundle only once a visitor
 * opens a folder, sorts, or searches. A column's values are asked of the
 * dataset the same way.
 */
export const openBrowserHead = <T>(
  head: Head<DirectoryBundle<T>>,
  source: DatasetService<DirectoryBundle<T>>,
  options: DatasetOptions = {},
): HeadDataset<T> => {
  const opened = openHead(head, source, DIRECTORY_DATASET, options);
  const { dataset, query } = opened;
  const { search, columns, searchable } = headTreeOf(opened, treeOptions(head));
  return {
    dataset,
    config: configOf(head.config, columns, searchable, query),
    actions: {
      fetch: async (params) => {
        await dataset.init();
        return search(params);
      },
    },
  };
};
