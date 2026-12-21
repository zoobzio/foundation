import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetDefinition,
  DatasetOptions,
  Doc,
  FetchParams,
  OpenDataset,
  Reader,
} from "./types";
import type { Service as DatasetService } from "@zoobzio/dataset";
import type { JSCalendar } from "@zoobzio/time";

import { buildDataset, openDataset } from "@zoobzio/dataset";
import { expand, recurs } from "@zoobzio/time";
import {
  CALENDAR_DATASET_KIND,
  CALENDAR_DATASET_VERSION,
  CALENDAR_DEFAULT_LOCALE,
  CALENDAR_DEFAULT_TIME_ZONE,
} from "./constants";
import { json } from "./json";

type Entry = JSCalendar.Entry;

/** All of time an entry that does not recur may stand in. */
const ALWAYS = { start: "0001-01-01T00:00:00Z", end: "9999-12-31T00:00:00Z" };

/**
 * Defines a calendar dataset: how an app builds the entries a calendar
 * reads with no backend behind it. Entries that are JSCalendar already
 * need no reader.
 *
 * ```ts
 * export default defineCalendarDataset({
 *   load: () => api.events(),
 *   timeZone: "Europe/Amsterdam",
 *   fields: {
 *     team: { label: "Team", read: (entry) => Object.keys(entry.categories ?? {}) },
 *     updated: { label: "Updated", match: "date", read: (entry) => entry.updated,
 *       operators: ["on", "before", "after"] },
 *   },
 * });
 * ```
 */
export function defineCalendarDataset(
  definition: Omit<DatasetDefinition<Doc>, "read"> & { read?: Reader<Doc> },
): Dataset<Doc>;
export function defineCalendarDataset<I>(
  definition: DatasetDefinition<I>,
): Dataset<I>;
export function defineCalendarDataset(
  definition: Omit<DatasetDefinition<unknown>, "read"> & {
    read?: Reader<never>;
  },
): unknown {
  return {
    ...definition,
    read: definition.read ?? json.read,
    kind: CALENDAR_DATASET_KIND,
  };
}

/** The words of an entry the free text is looked for in, where a definition names none. */
const words = (entry: Entry) => [entry.title, entry.description];

/**
 * Builds a dataset: loads its entries, reads them, and indexes them for
 * the search, as `@zoobzio/search` indexes records. The bundle is plain
 * JSON, and holds nothing of the definition's functions: what they gave
 * is in it.
 *
 * Rejects where the load does, and where a field names an operator its
 * matcher has none of.
 */
export const buildCalendarDataset = async <I>(
  dataset: Dataset<I>,
  options: DatasetOptions = {},
): Promise<DatasetBundle> => {
  const { timeZone, locale, firstDayOfWeek, views, view } = dataset;
  const zone = timeZone ?? CALENDAR_DEFAULT_TIME_ZONE;
  const context = { timeZone: zone, locale: locale ?? CALENDAR_DEFAULT_LOCALE };

  const entries = dataset.read(await dataset.load(context), context);

  return {
    ...buildDataset(entries, dataset, {
      kind: CALENDAR_DATASET_KIND,
      version: CALENDAR_DATASET_VERSION,
      words,
      ...context,
      config: {
        ...(timeZone !== undefined && { timeZone }),
        ...(locale !== undefined && { locale }),
        ...(firstDayOfWeek !== undefined && { firstDayOfWeek }),
        ...(views !== undefined && { views }),
        ...(view !== undefined && { view }),
      },
      ...(options.now && { now: options.now }),
    }),
    spans: entries.map((entry) => {
      if (recurs(entry)) return null;
      const occurrence = expand([entry], ALWAYS, zone)[0]?.occurrence;
      return occurrence ? [occurrence.start, occurrence.end] : null;
    }),
  };
};

/**
 * Opens a built dataset: the config and the actions of a calendar that
 * reads it, with nothing asked of a server. The fetch answers with the
 * entries the free text and the filters leave, as the dataset's index
 * finds them, a recurring one whole and any other where it meets the
 * range.
 *
 * It is handed the bundle, or the dataset service an app loaded it into.
 * Open a dataset once and hand it to each calendar over it. The entries
 * are the bundle's own, shared by all of them.
 */
export const openCalendarDataset = (
  source: DatasetBundle | DatasetService<DatasetBundle>,
  options: DatasetOptions = {},
): OpenDataset => {
  const { dataset, bundle, query } = openDataset(
    source,
    { kind: CALENDAR_DATASET_KIND, version: CALENDAR_DATASET_VERSION },
    options,
  );

  const search = ({ range, query: text, filters }: FetchParams): Entry[] =>
    dataset.search({ text, filters }).flatMap((at) => {
      const place = Number(at);
      const entry = bundle.records[place];
      if (!entry) return [];
      const span = bundle.spans[place];
      if (span) {
        const [start, end] = span;
        if (!(start < range.end && (end > range.start || start >= range.start)))
          return [];
      }
      return [entry];
    });

  const config: Config = { ...bundle.config, ...query };

  return {
    dataset,
    bundle,
    config,
    actions: { ...json, fetch: async (params) => search(params) },
    search,
  };
};
