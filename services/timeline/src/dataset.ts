import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetDefinition,
  DatasetOptions,
  FetchParams,
  FetchResult,
  OpenDataset,
  RecordData,
} from "./types";
import type { Service as DatasetService } from "@zoobzio/dataset";

import { buildDataset, openDataset, valueOf } from "@zoobzio/dataset";
import {
  TIMELINE_DATASET_KIND,
  TIMELINE_DATASET_VERSION,
  TIMELINE_DEFAULT_AT,
  TIMELINE_DEFAULT_KEY,
  TIMELINE_DEFAULT_LIMIT,
  TIMELINE_DEFAULT_LOCALE,
  TIMELINE_DEFAULT_ORDER,
  TIMELINE_DEFAULT_TIME_ZONE,
} from "./constants";
import { timeOf } from "./util";

/**
 * Defines a timeline dataset: how an app builds the records a timeline
 * reads with no backend behind it.
 *
 * ```ts
 * export default defineTimelineDataset<Post>({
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
export const defineTimelineDataset = <T extends RecordData>(
  definition: DatasetDefinition<T>,
): Dataset<T> => ({ ...definition, kind: TIMELINE_DATASET_KIND });

/**
 * Builds a dataset: loads its records, puts them in the order the
 * timeline runs, and indexes them for the search, as `@zoobzio/search`
 * indexes records. The bundle is plain JSON, and holds nothing of the
 * definition's functions: what they gave is in it.
 *
 * The records are ordered by their time, the latest first unless the
 * `order` says otherwise, records of one time as they were loaded, and a
 * record whose time does not read as one after the rest.
 *
 * Rejects where the load does, and where a field names an operator its
 * matcher has none of.
 */
export const buildTimelineDataset = async <T extends RecordData>(
  dataset: Dataset<T>,
  options: DatasetOptions = {},
): Promise<DatasetBundle<T>> => {
  const { key, at, label, order, group, limit, timeZone, locale } = dataset;
  const zone = timeZone ?? TIMELINE_DEFAULT_TIME_ZONE;
  const context = { timeZone: zone, locale: locale ?? TIMELINE_DEFAULT_LOCALE };

  const loaded = await dataset.load(context);

  const property = at ?? TIMELINE_DEFAULT_AT;
  const down = (order ?? TIMELINE_DEFAULT_ORDER) === "desc";
  const timed = loaded.map((record, place) => ({
    record,
    place,
    time: timeOf(valueOf(record, property))?.getTime() ?? null,
  }));
  timed.sort((a, b) => {
    if (a.time === null || b.time === null)
      return a.time === b.time ? a.place - b.place : a.time === null ? 1 : -1;
    return (down ? b.time - a.time : a.time - b.time) || a.place - b.place;
  });
  const records = timed.map(({ record }) => record);

  // A record's name: the property the config names, or its key.
  const named = label ?? key ?? TIMELINE_DEFAULT_KEY;
  const name = (record: T) => {
    const value = valueOf(record, named);
    return value == null ? null : String(value);
  };

  return buildDataset(records, dataset, {
    kind: TIMELINE_DATASET_KIND,
    version: TIMELINE_DATASET_VERSION,
    words: name,
    ...context,
    config: {
      ...(key !== undefined && { key }),
      ...(at !== undefined && { at }),
      ...(label !== undefined && { label }),
      ...(order !== undefined && { order }),
      ...(group !== undefined && { group }),
      ...(limit !== undefined && { limit }),
      ...(timeZone !== undefined && { timeZone }),
      ...(locale !== undefined && { locale }),
    },
    ...(options.now && { now: options.now }),
  });
};

/**
 * Opens a built dataset: the config and the actions of a timeline that
 * reads it, with nothing asked of a server. The fetch answers a batch of
 * the records the free text and the filters leave, as the dataset's
 * index finds them, in the order the timeline runs. The cursor is how
 * many of them came before.
 *
 * What a search found is kept by the dataset until another is asked, so
 * the batches of one search are cut from one answer.
 *
 * It is handed the bundle, or the dataset service an app loaded it into.
 * Open a dataset once and hand it to each timeline over it. The records
 * are the bundle's own, shared by all of them.
 */
export const openTimelineDataset = <T extends RecordData>(
  source: DatasetBundle<T> | DatasetService<DatasetBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const { dataset, bundle, query } = openDataset(
    source,
    { kind: TIMELINE_DATASET_KIND, version: TIMELINE_DATASET_VERSION },
    options,
  );

  const search = ({
    cursor,
    limit,
    query: text,
    filters,
  }: FetchParams): FetchResult<T> => {
    const found = dataset.search({ text, filters });
    const from = Math.max(0, Number(cursor ?? 0) || 0);
    const size = limit > 0 ? limit : TIMELINE_DEFAULT_LIMIT;
    const to = from + size;
    return {
      data: dataset.read(found.slice(from, to)),
      cursor: to < found.length ? String(to) : null,
    };
  };

  const config: Config<T> = { ...bundle.config, ...query };

  return {
    dataset,
    bundle,
    config,
    actions: { fetch: async (params) => search(params) },
    search,
  };
};
