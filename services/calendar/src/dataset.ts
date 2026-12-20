import type {
  Config,
  Dataset,
  DatasetBundle,
  DatasetBundleField,
  DatasetDefinition,
  DatasetOptions,
  Doc,
  FetchParams,
  OpenDataset,
  Reader,
} from "./types";
import type { Field } from "@zoobzio/query";
import type { JSCalendar } from "@zoobzio/time";

import { dateValues } from "@zoobzio/query";
import { buildIndex, openIndex } from "@zoobzio/search";
import { expand, recurs, stamp } from "@zoobzio/time";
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
  const { timeZone, locale, firstDayOfWeek, views, view, search, stopWords } =
    dataset;
  const zone = timeZone ?? CALENDAR_DEFAULT_TIME_ZONE;
  const context = { timeZone: zone, locale: locale ?? CALENDAR_DEFAULT_LOCALE };
  const definitions = Object.entries(dataset.fields ?? {});

  const entries = dataset.read(await dataset.load(context), context);

  const index = buildIndex(entries, {
    ...(search !== false && { text: search ?? words }),
    ...(stopWords !== undefined && { stopWords }),
    fields: Object.fromEntries(
      definitions.map(([key, { read, match, operators, defaultOperator }]) => [
        key,
        {
          read,
          ...(match !== undefined && { match }),
          ...(operators !== undefined && { operators }),
          ...(defaultOperator !== undefined && { defaultOperator }),
        },
      ]),
    ),
    timeZone: zone,
    locale: context.locale,
  });

  return {
    kind: CALENDAR_DATASET_KIND,
    version: CALENDAR_DATASET_VERSION,
    built: stamp((options.now ?? (() => new Date()))()),
    config: {
      ...(timeZone !== undefined && { timeZone }),
      ...(locale !== undefined && { locale }),
      ...(firstDayOfWeek !== undefined && { firstDayOfWeek }),
      ...(views !== undefined && { views }),
      ...(view !== undefined && { view }),
    },
    fields: Object.fromEntries(
      definitions.map(
        ([key, { label, values }]): [string, DatasetBundleField] => [
          key,
          {
            label,
            ...(Array.isArray(values) && { values: [...values] }),
            ...(values === false && { free: true }),
          },
        ],
      ),
    ),
    entries,
    spans: entries.map((entry) => {
      if (recurs(entry)) return null;
      const occurrence = expand([entry], ALWAYS, zone)[0]?.occurrence;
      return occurrence ? [occurrence.start, occurrence.end] : null;
    }),
    index,
  };
};

/**
 * Opens a built dataset: the config and the actions of a calendar that
 * reads it, with nothing asked of a server. The fetch answers with the
 * entries the free text and the filters leave, as the dataset's index
 * finds them, a recurring one whole and any other where it meets the
 * range.
 *
 * Open a dataset once and hand it to each calendar over it. The entries
 * are the bundle's own, shared by all of them.
 */
export const openCalendarDataset = (
  bundle: DatasetBundle,
  options: DatasetOptions = {},
): OpenDataset => {
  if (bundle.kind !== CALENDAR_DATASET_KIND)
    throw new Error(`Not a calendar dataset: ${String(bundle.kind)}`);
  if (bundle.version !== CALENDAR_DATASET_VERSION)
    throw new Error(
      `A calendar dataset of version ${String(bundle.version)} is not read: rebuild it for version ${CALENDAR_DATASET_VERSION}`,
    );

  const zone = bundle.config.timeZone ?? CALENDAR_DEFAULT_TIME_ZONE;
  const index = openIndex(bundle.index);
  const keys = Object.keys(bundle.fields);

  const fields: Record<string, Field> = Object.fromEntries(
    Object.entries(bundle.fields).map(([key, { label, values, free }]) => {
      const { match, operators, defaultOperator } = index.fields[key] ?? {};
      // What the definition said, or what the matcher has to suggest:
      // the values the entries hold, or days.
      const suggested =
        values ??
        (free
          ? undefined
          : match === "date"
            ? dateValues(zone, options.now)
            : match === "text"
              ? index.values(key).map(String)
              : undefined);
      return [
        key,
        {
          label,
          ...(operators && { operators }),
          ...(defaultOperator !== undefined && { defaultOperator }),
          ...(suggested && { values: suggested }),
        },
      ];
    }),
  );

  const search = ({ range, query, filters }: FetchParams): Entry[] =>
    index.search({ text: query, filters }).flatMap((at) => {
      const entry = bundle.entries[at];
      if (!entry) return [];
      const span = bundle.spans[at];
      if (span) {
        const [start, end] = span;
        if (!(start < range.end && (end > range.start || start >= range.start)))
          return [];
      }
      return [entry];
    });

  const config: Config = {
    ...bundle.config,
    ...(keys.length > 0 && { fields }),
    // With no free text the query takes no literal, and a calendar with
    // no field either has no search to draw.
    ...(!index.text && { literals: {} }),
    searchable: index.text || keys.length > 0,
  };

  return {
    bundle,
    config,
    actions: { ...json, fetch: async (params) => search(params) },
    search,
  };
};
