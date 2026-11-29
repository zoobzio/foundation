import type { Field, Values } from "@zoobzio/query";
import type { ExplorerColumn } from "./types";

import { dateValues } from "@zoobzio/query";
import {
  EXPLORER_FILE_SEPARATOR,
  EXPLORER_PATH_SEPARATOR,
  EXPLORER_ROOT_ID,
} from "./constants";

/**
 * The id of a folder: its trail, each key encoded so one that holds the
 * separator cannot be read as two. Unique in the tree, where a folder key
 * alone is not. The root's trail, `[]`, is `EXPLORER_ROOT_ID`.
 */
export const explorerId = (path: readonly string[]): string =>
  path.map(encodeURIComponent).join(EXPLORER_PATH_SEPARATOR);

/**
 * The trail an id was made from: what a fetch is handed as `path`.
 */
export const explorerPath = (id: string): string[] =>
  id === EXPLORER_ROOT_ID
    ? []
    : id.split(EXPLORER_PATH_SEPARATOR).map(decodeURIComponent);

/**
 * The id of a folder under another: the parent's id and the folder's key.
 */
export const childId = (parent: string, key: string): string =>
  parent === EXPLORER_ROOT_ID
    ? encodeURIComponent(key)
    : `${parent}${EXPLORER_PATH_SEPARATOR}${encodeURIComponent(key)}`;

/**
 * The key of a file's node: the id of the folder it is in and its own
 * key. Unique in the tree, and never the id of a folder.
 */
export const fileId = (folder: string, key: string): string =>
  `${folder}${EXPLORER_FILE_SEPARATOR}${encodeURIComponent(key)}`;

/**
 * The ids above a folder, from the root down: the root's, then each
 * folder of its trail but itself. The root has none.
 */
export const ancestors = (id: string): string[] => {
  if (id === EXPLORER_ROOT_ID) return [];
  const keys = id.split(EXPLORER_PATH_SEPARATOR);
  return keys.map((_, index) =>
    keys.slice(0, index).join(EXPLORER_PATH_SEPARATOR),
  );
};

/**
 * Whether a folder is another or lies under it. Every folder lies under
 * the root.
 */
export const within = (id: string, ancestor: string): boolean =>
  id === ancestor ||
  ancestor === EXPLORER_ROOT_ID ||
  id.startsWith(`${ancestor}${EXPLORER_PATH_SEPARATOR}`);

/**
 * The selection a listing leaves: the keys still listed. The set itself
 * where every key is, so an unchanged selection is not written again.
 */
export const prune = (
  selected: Set<string>,
  listed: Iterable<string>,
): Set<string> => {
  const keys = new Set(listed);
  const kept = new Set([...selected].filter((key) => keys.has(key)));
  return kept.size === selected.size ? selected : kept;
};

/**
 * The query fields of the filterable columns: one per column, with the
 * operators, default operator, and values the column declares. The
 * explorer supplies no operators, and values for a `date` or `datetime`
 * column alone: the days the query's `dateValues` generates in `timeZone`,
 * where the column declares none of its own. A column's properties beyond
 * the ones the explorer and its views read (what a layer widens it with,
 * such as an icon) are carried onto its field, so the search draws the
 * field as the column does.
 */
export const fields = <T>(
  columns: ExplorerColumn<T>[],
  timeZone: string,
): Record<string, Field> => {
  let dates: Values | undefined;
  return Object.fromEntries(
    columns.map((c) => {
      const {
        key,
        label,
        type,
        align: _a,
        sortable: _s,
        sortKey: _k,
        filterable: _f,
        operators,
        defaultOperator,
        values: declared,
        ...rest
      } = c;
      const values =
        declared ??
        (type === "date" || type === "datetime"
          ? (dates ??= dateValues(timeZone))
          : undefined);
      return [
        String(key),
        {
          ...rest,
          label,
          ...(operators?.length && { operators }),
          ...(operators?.length && defaultOperator && { defaultOperator }),
          ...(values && { values }),
        },
      ];
    }),
  );
};
