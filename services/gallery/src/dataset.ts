import type {
  Config,
  DatasetOptions,
  FetchParams,
  FetchResult,
  GalleryColumn,
  HeadDataset,
  OpenDataset,
  RecordData,
} from "./types";
import type {
  Head,
  Query,
  RecordsBundle,
  RecordsConfig,
  Service as DatasetService,
} from "@zoobzio/dataset";

import { RECORDS_DATASET, openDataset, openHead } from "@zoobzio/dataset";
import { GALLERY_DEFAULT_PAGE_SIZE } from "./constants";

/** What a gallery's config is read off: a dataset's own, and what its index tells. */
type Read<T> = {
  config: RecordsConfig<T>;
  query: Query;
  text: boolean;
  described: Head["described"];
};

/**
 * The page a fetch answers with, cut from what the dataset's search
 * finds: the records the free text and the filters leave, in the order
 * the sort gives, and the count of all of them.
 */
const searchOf =
  <T extends RecordData>(dataset: DatasetService<RecordsBundle<T>>) =>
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
    const size = pageSize > 0 ? pageSize : GALLERY_DEFAULT_PAGE_SIZE;
    const from = Math.max(0, pageIndex) * size;
    return {
      data: dataset.read(found.slice(from, from + size)),
      rowCount: found.length,
    };
  };

/** A gallery's config over a records dataset, read off its bundle or its head. */
const configOf = <T extends RecordData>({
  config: { key, columns: defined, ...settings },
  query,
  text,
  described,
}: Read<T>): Config<T> => {
  const columns = defined.map(
    ({ key: column, label, type, sortable, filterable }): GalleryColumn<T> => {
      const indexed = described[column] !== undefined;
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
    text ||
    defined.some(
      ({ key: column, filterable }) =>
        described[column] !== undefined && filterable !== false,
    );

  return {
    ...settings,
    columns,
    key,
    ...(query.literals && { literals: query.literals }),
    ...(!searchable && { searchable: false }),
  };
};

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
 * config and the actions of a gallery that reads it, as
 * `openGalleryDataset` answers with them. The config is read off the
 * head alone, so a gallery is made with nothing fetched. The fetch loads
 * the dataset first, where it has not loaded: a gallery whose first page
 * came with the page it is drawn in asks for the bundle only once a
 * visitor sorts, searches, or asks for more. A column's values are asked
 * of the dataset the same way.
 */
export const openGalleryHead = <T extends RecordData>(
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
