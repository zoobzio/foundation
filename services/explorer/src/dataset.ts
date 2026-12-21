import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetColumn,
  DatasetDefinition,
  DatasetOptions,
  ExplorerColumn,
  ExplorerFetchParams,
  ExplorerFetchResult,
  ExplorerFolder,
  OpenDataset,
} from "./types";
import type { Field } from "@zoobzio/dataset";

import {
  DATASET_PATH,
  buildDataset,
  openDataset,
  pathOf,
  trailOf,
} from "@zoobzio/dataset";
import {
  EXPLORER_DATASET_KIND,
  EXPLORER_DATASET_MATCHES,
  EXPLORER_DATASET_VERSION,
  EXPLORER_DEFAULT_LOCALE,
  EXPLORER_DEFAULT_TIME_ZONE,
} from "./constants";

/** One value of a column, as a search holds it. */
type Held = string | number;

/** The value of a property of a file, by the property's name. */
const valueOf = (file: unknown, property: string): unknown =>
  file !== null && typeof file === "object"
    ? Object.entries(file).find(([name]) => name === property)?.[1]
    : undefined;

/**
 * A value of a file as a search holds it: text and a number as they are,
 * a boolean and a `Date` as the text of one, and nothing for the rest.
 */
const held = (value: unknown): Held | null =>
  typeof value === "string" || typeof value === "number"
    ? value
    : typeof value === "boolean"
      ? String(value)
      : value instanceof Date
        ? value.toISOString()
        : null;

/** What a column holds of a file where it names no `read`: the property. */
const propertyOf =
  (property: string) =>
  (file: unknown): Held | Held[] | null => {
    const value = valueOf(file, property);
    return Array.isArray(value)
      ? value.map(held).filter((one): one is Held => one !== null)
      : held(value);
  };

/**
 * The matcher a column is searched by: its type's, `text` for a column
 * of no type, and none for a type with none, or for a column that is
 * neither filtered on nor sorted by.
 */
const matchOf = <T>({
  type,
  filterable,
  sortable,
}: Pick<DatasetColumn<T>, "type" | "filterable" | "sortable">) =>
  filterable === false && !sortable
    ? null
    : EXPLORER_DATASET_MATCHES[type ?? "text"];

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

  const fields: Record<string, Field<T>> = {};
  for (const column of columns) {
    const match = matchOf(column);
    if (match === null) continue;
    const { key, label, read, operators, defaultOperator, values } = column;
    fields[key] = {
      label,
      match,
      read: read ?? propertyOf(key),
      ...(operators !== undefined && { operators }),
      ...(defaultOperator !== undefined && { defaultOperator }),
      ...(values !== undefined && { values }),
    };
  }

  // A file's words: what its columns of text hold.
  const worded = columns
    .filter(({ type }) => (type ?? "text") === "text")
    .map(({ key, read }) => read ?? propertyOf(key));
  const words = (file: T) =>
    worded
      .flatMap((read) => [read(file)].flat())
      .filter((word) => word != null)
      .map((word) => String(word));

  const { search, stopWords, path } = dataset;
  return {
    ...buildDataset(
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
        ...(options.now && { now: options.now }),
      },
    ),
    config: {
      fileKey,
      ...(fileLabel !== undefined && { fileLabel }),
      columns: columns.map(({ read: _r, ...column }) => column),
      // Each folder under its path as the index holds it.
      ...(folders !== undefined && {
        folders: Object.fromEntries(
          Object.entries(folders).map(([at, folder]) => [
            pathOf(trailOf(at)),
            folder,
          ]),
        ),
      }),
      ...(locale !== undefined && { locale }),
      ...(currency !== undefined && { currency }),
      ...(timeZone !== undefined && { timeZone }),
    },
    records,
  };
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
 * What a search found is kept until another is asked, so every branch of
 * one search is cut from one answer: an explorer that asks each branch
 * in view again searches once.
 *
 * Each column is the explorer's own, with the operators and the values
 * its search has. Where there is nothing to search by, no words and no
 * column to filter on, the config is not `searchable`.
 *
 * Open a dataset once and hand it to each explorer over it. The files
 * are the bundle's own, shared by all of them.
 */
export const openExplorerDataset = <T>(
  bundle: DatasetBundle<T>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const {
    fileKey,
    columns: defined,
    folders = {},
    ...settings
  } = bundle.config;
  const { index, query } = openDataset(bundle, {
    kind: EXPLORER_DATASET_KIND,
    version: EXPLORER_DATASET_VERSION,
    timeZone: settings.timeZone ?? EXPLORER_DEFAULT_TIME_ZONE,
    ...(options.now && { now: options.now }),
  });
  const collator = new Intl.Collator(
    settings.locale ?? EXPLORER_DEFAULT_LOCALE,
    { numeric: true },
  );

  /** The field a sort names: the column's whose sort key it is. */
  const sorted = (field: string): string =>
    defined.find(({ key, sortKey }) => (sortKey ?? key) === field)?.key ??
    field;

  let asked: string | null = null;
  let found: number[] = [];

  const search = ({
    path,
    sortField,
    sortDirection,
    query: text,
    filters,
  }: ExplorerFetchParams): ExplorerFetchResult<T> => {
    const asking = JSON.stringify([text, filters, sortField, sortDirection]);
    if (asking !== asked) {
      found = index.search(
        { text, filters },
        sortField === null
          ? "position"
          : { key: sorted(sortField), direction: sortDirection },
      );
      asked = asking;
    }
    const branch = index.branch(DATASET_PATH, path, found);
    const files = branch.records.flatMap((place) => {
      const file = bundle.records[place];
      return file === undefined ? [] : [file];
    });
    const under = branch.folders
      .map(({ key, path: place, count }): ExplorerFolder<T> => {
        const { label, link } = folders[place] ?? {};
        return { key, label: label ?? key, count, ...(link && { link }) };
      })
      .sort((a, b) => collator.compare(a.label, b.label));
    return { folders: under, files };
  };

  const columns = defined.map(
    ({ values: _v, ...column }): ExplorerColumn<T> => {
      const { operators, defaultOperator, values } =
        query.fields?.[column.key] ?? {};
      return {
        ...column,
        ...(operators && { operators }),
        ...(defaultOperator !== undefined && { defaultOperator }),
        ...(values && { values }),
      };
    },
  );

  const searchable =
    index.text ||
    defined.some(
      ({ key, filterable }) =>
        index.fields[key] !== undefined && filterable !== false,
    );

  const config: Config<T> = {
    ...settings,
    columns,
    fileKey,
    ...(query.literals && { literals: query.literals }),
    ...(!searchable && { searchable: false }),
  };

  return {
    bundle,
    config,
    actions: { fetch: async (params) => search(params) },
    search,
  };
};
