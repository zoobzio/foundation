import type {
  Config,
  DatasetOptions,
  FetchParams,
  FetchResult,
  HeadDataset,
  OpenDataset,
  Order,
  RecordData,
} from "./types";
import type {
  Head,
  Query,
  SeriesBundle,
  SeriesConfig,
  Service as DatasetService,
} from "@zoobzio/dataset";

import {
  SERIES_DATASET,
  openDataset,
  openHead,
  valueOf,
} from "@zoobzio/dataset";
import { TIMELINE_DEFAULT_LIMIT, TIMELINE_DEFAULT_ORDER } from "./constants";

/**
 * The batch a fetch answers with, cut from what the dataset's search
 * finds, in the order the timeline that asks runs. `timed` is how many
 * of the series' records have a time: the rest come after either way.
 */
const searchOf = <T extends RecordData>(
  dataset: DatasetService<SeriesBundle<T>>,
  timed: number,
) => {
  /** What was last found, and the same the latest first. */
  let held: { found: unknown; down: readonly (string | number)[] } | null =
    null;

  return (
    { cursor, limit, query: text, filters }: FetchParams,
    order: Order = TIMELINE_DEFAULT_ORDER,
  ): FetchResult<T> => {
    const up = dataset.search({ text, filters });
    let found = up;
    if (order === "desc") {
      if (held?.found !== up) {
        const first = up.findIndex((place) => Number(place) >= timed);
        const cut = first === -1 ? up.length : first;
        // The timed ones from the last to the first, then the rest.
        const down: (string | number)[] = [];
        for (let at = cut - 1; at >= 0; at -= 1) {
          const place = up[at];
          if (place !== undefined) down.push(place);
        }
        for (const place of up.slice(cut)) down.push(place);
        held = { found: up, down };
      }
      found = held.down;
    }
    const from = Math.max(0, Number(cursor ?? 0) || 0);
    const size = limit > 0 ? limit : TIMELINE_DEFAULT_LIMIT;
    const to = from + size;
    return {
      data: dataset.read(found.slice(from, to)),
      cursor: to < found.length ? String(to) : null,
    };
  };
};

/** A timeline's config over a series, read off its bundle's config or its head's. */
const configOf = <T extends RecordData>(
  { key, at, label, link, timeZone, locale }: SeriesConfig<T>,
  query: Query,
): Config<T> => ({
  ...(key !== undefined && { key }),
  ...(at !== undefined && { at }),
  ...(label !== undefined && { label }),
  ...(link !== undefined && {
    link: (record) => {
      const href = valueOf(record, link);
      return typeof href === "string" && href !== "" ? href : undefined;
    },
  }),
  ...(timeZone !== undefined && { timeZone }),
  ...(locale !== undefined && { locale }),
  ...query,
});

/**
 * Opens a series dataset, as `@zoobzio/dataset` builds one: the config
 * and the actions of a timeline that reads it, with nothing asked of a
 * server. The fetch answers a batch of the records the free text and the
 * filters leave, as the dataset's index finds them, in the order the
 * timeline that asks runs. The cursor is how many of them came before.
 *
 * A series holds its records the earliest first, so a timeline that
 * runs the latest first reads them from the end; a record whose time
 * does not read as one is after the rest either way. A record that
 * recurs on a calendar is one record here, at the time it first starts.
 *
 * What a search found is kept by the dataset until another is asked, so
 * the batches of one search are cut from one answer.
 *
 * Where the series names a `link`, the config's `link` answers what a
 * record holds under it.
 *
 * It is handed the bundle, or the dataset service an app loaded it into:
 * a timeline and a calendar read one series, so hand both the one
 * service. The records are the bundle's own, shared by all of them.
 */
export const openTimelineDataset = <T extends RecordData>(
  source: SeriesBundle<T> | DatasetService<SeriesBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const { dataset, bundle, query } = openDataset(
    source,
    SERIES_DATASET,
    options,
  );
  const search = searchOf(dataset, bundle.timed);
  return {
    dataset,
    bundle,
    config: configOf(bundle.config, query),
    actions: {
      fetch: async (params, service) => search(params, service.order),
    },
    search,
  };
};

/**
 * Opens a series dataset by its head, before its bundle is loaded: the
 * config and the actions of a timeline that reads it, as
 * `openTimelineDataset` answers with them. The config is read off the
 * head alone, so a timeline is made with nothing fetched. The fetch
 * loads the dataset first, where it has not loaded: a timeline whose
 * first batch came with the page it is drawn in asks for the bundle only
 * once a visitor searches or asks for more. A field's values are asked
 * of the dataset the same way.
 */
export const openTimelineHead = <T extends RecordData>(
  head: Head<SeriesBundle<T>>,
  source: DatasetService<SeriesBundle<T>>,
  options: DatasetOptions = {},
): HeadDataset<T> => {
  const { dataset, query } = openHead(head, source, SERIES_DATASET, options);
  const search = searchOf(dataset, head.timed);
  return {
    dataset,
    config: configOf(head.config, query),
    actions: {
      fetch: async (params, service) => {
        await dataset.init();
        return search(params, service.order);
      },
    },
  };
};
