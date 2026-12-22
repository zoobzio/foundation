import type {
  Config,
  DatasetOptions,
  FetchParams,
  FetchResult,
  GalleryColumn,
  OpenDataset,
  RecordData,
} from "./types";
import type {
  RecordsBundle,
  Service as DatasetService,
} from "@zoobzio/dataset";

import { RECORDS_DATASET, openDataset } from "@zoobzio/dataset";
import { GALLERY_DEFAULT_PAGE_SIZE } from "./constants";

/**
 * Opens a records dataset, as `@zoobzio/dataset` builds one: the config
 * and the actions of a gallery that reads it, with nothing asked of a
 * server. The fetch answers a page of the records the free text and the
 * filters leave, as the dataset's index finds them, in the order the
 * sort gives, and the count of all of them. With no sort they are in the
 * order they were loaded.
 *
 * Each column of the dataset is a column of the gallery, with the
 * operators and the values its search has. A column sorts where the
 * dataset says it is `sortable`, and no column the index holds nothing
 * of sorts or is searched on. A record is told by the dataset's `key`.
 * Where there is nothing to search by, no words and no column to filter
 * on, the config is not `searchable`.
 *
 * What a search found is kept by the dataset until another is asked, so
 * the pages of one search are cut from one answer.
 *
 * It is handed the bundle, or the dataset service an app loaded it into:
 * a gallery and a table read one records dataset, so hand both the one
 * service. The records are the bundle's own, shared by all of them.
 */
export const openGalleryDataset = <T extends RecordData>(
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
    const size = pageSize > 0 ? pageSize : GALLERY_DEFAULT_PAGE_SIZE;
    const from = Math.max(0, pageIndex) * size;
    return {
      data: dataset.read(found.slice(from, from + size)),
      rowCount: found.length,
    };
  };

  const columns = defined.map(
    ({ key: column, label, type, sortable, filterable }): GalleryColumn<T> => {
      const indexed = index.fields[column] !== undefined;
      const { operators, defaultOperator, values } =
        query.fields?.[column] ?? {};
      return {
        key: column,
        label,
        ...(type !== undefined && { type }),
        ...(indexed && sortable === true && { sortable: true }),
        ...(indexed
          ? filterable !== undefined && { filterable }
          : { filterable: false }),
        ...(operators && { operators }),
        ...(defaultOperator !== undefined && { defaultOperator }),
        ...(values && { values }),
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
    key,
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
