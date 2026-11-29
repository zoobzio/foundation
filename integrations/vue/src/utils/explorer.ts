import type { ExplorerSortItem } from "../types/components/explorer";
import type { ExplorerColumn, ExplorerNode, Service } from "@zoobzio/explorer";

/**
 * A sortable column as an item of the sort menu. Its key is the column's
 * sort field, which `sortBy` takes when the item is selected. The column's
 * properties beyond the ones the explorer and its views read (what a layer
 * widens it with, such as an icon) are carried onto the item, so the menu
 * draws the column as the search does.
 */
export const explorerSortItem = <T>(
  explorer: Service<T>,
  column: ExplorerColumn<T>,
): ExplorerSortItem => {
  const {
    key: _key,
    label,
    type: _t,
    align: _a,
    sortable: _s,
    sortKey: _k,
    filterable: _f,
    operators: _o,
    defaultOperator: _d,
    values: _v,
    ...rest
  } = column;
  return { ...rest, key: explorer.sortFieldFor(column), label };
};

/**
 * The explorer's sortable columns as the items of its sort menu.
 */
export const explorerSortItems = <T>(
  explorer: Service<T>,
): ExplorerSortItem[] =>
  explorer.sortableColumns.map((column) => explorerSortItem(explorer, column));

/**
 * The columns a node shows as cells beside its label: every column but
 * the one a file is labelled by, which the label already reads.
 */
export const cellColumns = <T>(explorer: Service<T>): ExplorerColumn<T>[] =>
  explorer.columns.filter((column) => column.key !== explorer.fileLabel);

/**
 * What a node carries for a column: a file's own property, or the value
 * a folder names for it, if it names one.
 */
export const nodeValue = <T>(
  node: ExplorerNode<T>,
  column: ExplorerColumn<T>,
): unknown =>
  node.kind === "file"
    ? node.row[column.key]
    : node.folder.values?.[column.key];

/**
 * Whether a node is selected: a file by its key, a folder by its id.
 */
export const isNodeSelected = <T>(
  explorer: Service<T>,
  node: ExplorerNode<T>,
): boolean =>
  node.kind === "file"
    ? explorer.isRowSelected(node.row)
    : explorer.isFolderSelected(node.key);

/**
 * Selects a node that is not selected, and the reverse.
 */
export const toggleNode = <T>(
  explorer: Service<T>,
  node: ExplorerNode<T>,
): void => {
  if (node.kind === "file") explorer.toggleRow(explorer.keyOf(node.row));
  else explorer.toggleFolder(node.key);
};

/**
 * Runs one of a node's actions by key: a file's over its row, a folder's
 * over the folder, each handed where the node stands.
 */
export const runNodeAction = <T>(
  explorer: Service<T>,
  node: ExplorerNode<T>,
  key: string,
): void => {
  if (node.kind === "file") explorer.runAction(key, node.row, node.path);
  else explorer.runFolderAction(key, node.folder, node.path);
};
