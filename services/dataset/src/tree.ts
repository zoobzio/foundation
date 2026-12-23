import type { Bundle, Head, Opened, OpenedHead, Query, Service } from "./types";
import type { Field as QueryField } from "@zoobzio/query";
import type { Filter } from "@zoobzio/search";

import { pathOf, trailOf } from "@zoobzio/search";

/** Where a folder lives as a URL. */
export type TreeLink = {
  to: string;
  target?: "_blank" | "_self";
};

/**
 * What a dataset of records in folders says of a folder beyond its key:
 * the label it is shown by, its key without one, and where it lives as a
 * URL.
 */
export type TreeFolder = {
  label?: string;
  link?: TreeLink;
};

/**
 * What a branch of a tree is asked by: the folder-key trail of the
 * branch from the root, the column the files sort by, the free text, and
 * the filters. The fetch of a service that shows records in folders is
 * handed this.
 */
export type TreeParams = {
  path: readonly string[];
  sortField: string | null;
  sortDirection: "asc" | "desc";
  query: string;
  filters: readonly Filter[];
};

/** A folder of a branch, as it is listed: its key, its label, and what was found in it and under it. */
export type TreeListed = {
  key: string;
  label: string;
  count: number;
  link?: TreeLink;
};

/** One branch of a tree: the folders right under it, and the files in it. */
export type TreeBranch<R> = {
  folders: TreeListed[];
  files: R[];
};

/** A column of a tree, as it is defined: what a sort and a filter read of it. */
type Defined = {
  key: string;
  sortKey?: string;
  filterable?: boolean;
  values?: unknown;
};

/** A column as it is searched: the defined one, with what the query's field has. */
export type Searched<C> = Omit<C, "values"> &
  Pick<QueryField, "operators" | "defaultOperator" | "values">;

/**
 * The folders of a dataset, each under its path as the index holds it:
 * a path written with a slash at its end, say, is the same folder.
 */
export const foldersAt = (
  folders: Record<string, TreeFolder>,
): Record<string, TreeFolder> =>
  Object.fromEntries(
    Object.entries(folders).map(([at, folder]) => [
      pathOf(trailOf(at)),
      folder,
    ]),
  );

/** What a tree is told of its columns and its folders. */
type TreeOptions<C> = {
  columns: readonly C[];
  folders?: Record<string, TreeFolder>;
  locale: string;
};

/** A tree as a service that shows records in folders reads one. */
type Tree<B extends Bundle, C> = {
  search(params: TreeParams): TreeBranch<B["records"][number]>;
  columns: Searched<C>[];
  searchable: boolean;
};

/**
 * A tree over a dataset service, read off what its index tells of
 * itself: whether it holds words, and each field it holds. The search
 * asks the dataset as it is called, so one that has loaded nothing finds
 * nothing.
 */
const tree = <B extends Bundle, C extends Defined>(
  dataset: Service<B>,
  query: Query,
  { text, described }: Pick<Head, "text" | "described">,
  { columns: defined, folders = {}, locale }: TreeOptions<C>,
): Tree<B, C> => {
  const collator = new Intl.Collator(locale, { numeric: true });

  /** The field a sort names: the column's whose sort key it is. */
  const sorted = (field: string): string =>
    defined.find(({ key, sortKey }) => (sortKey ?? key) === field)?.key ??
    field;

  return {
    search: ({ path, sortField, sortDirection, query: words, filters }) => {
      const found = dataset.search(
        { text: words, filters },
        sortField === null
          ? "position"
          : { key: sorted(sortField), direction: sortDirection },
      );
      const branch = dataset.branch(path, found);
      return {
        folders: branch.folders
          .map(({ key, path: place, count }): TreeListed => {
            const { label, link } = folders[place] ?? {};
            return { key, label: label ?? key, count, ...(link && { link }) };
          })
          .sort((a, b) => collator.compare(a.label, b.label)),
        files: dataset.read(branch.records),
      };
    },
    columns: defined.map(({ values: _v, ...column }) => {
      const { operators, defaultOperator, values } =
        query.fields?.[column.key] ?? {};
      return {
        ...column,
        ...(operators && { operators }),
        ...(defaultOperator !== undefined && { defaultOperator }),
        ...(values && { values }),
      };
    }),
    searchable:
      text ||
      defined.some(
        ({ key, filterable }) =>
          described[key] !== undefined && filterable !== false,
      ),
  };
};

/**
 * What a service that shows records in folders reads of an open dataset:
 * a file tree, a branch at a time.
 *
 * - `search(params)`: one branch. The files in the folder that the free
 *   text and the filters leave, in the order the sort gives, as they
 *   were loaded with none, and the folders right under it that lead to
 *   one, in or under them. A folder is labelled as `folders` say, by its
 *   key where they say nothing, and its `count` is the files found in it
 *   and under it. The folders are in the order of their labels, whatever
 *   the sort, and a search does not look in a folder's name. Every
 *   branch of one search is cut from one answer of the dataset's.
 * - `columns`: each column with the operators and the values its search
 *   has.
 * - `searchable`: whether there is anything to search by: words, or a
 *   column to filter on.
 */
export const treeOf = <B extends Bundle, C extends Defined>(
  { dataset, index, query }: Opened<B>,
  options: TreeOptions<C>,
): Tree<B, C> =>
  tree(dataset, query, { text: index.text, described: index.fields }, options);

/**
 * The tree of a dataset opened by its head, as `treeOf` reads one of an
 * open dataset: the same columns, and whether there is anything to
 * search by, with nothing loaded. Its `search` asks the dataset as it
 * is called: load the dataset first.
 */
export const headTreeOf = <B extends Bundle, C extends Defined>(
  { dataset, head, query }: OpenedHead<B>,
  options: TreeOptions<C>,
): Tree<B, C> => tree(dataset, query, head, options);
