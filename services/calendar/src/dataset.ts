import type {
  Config,
  DatasetOptions,
  FetchParams,
  HeadDataset,
  OpenDataset,
} from "./types";
import type {
  Head,
  Query,
  SeriesBundle,
  SeriesConfig,
  Service as DatasetService,
} from "@zoobzio/dataset";
import type { JSCalendar } from "@zoobzio/time";

import {
  SERIES_DATASET,
  SERIES_DEFAULT_AT,
  SERIES_DEFAULT_KEY,
  openDataset,
  openHead,
  valueOf,
} from "@zoobzio/dataset";
import { expand, local, normal, recurs } from "@zoobzio/time";
import { Temporal } from "temporal-polyfill";
import { CALENDAR_DEFAULT_TIME_ZONE } from "./constants";
import { json } from "./json";

type Entry = JSCalendar.Entry;

/** All of time an entry that does not recur may stand in. */
const ALWAYS = { start: "0001-01-01T00:00:00Z", end: "9999-12-31T00:00:00Z" };

/** A day, and a local date-time, as a record may write its time. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

/** Whether a record is a JSCalendar entry already: it says so, and is told by a `uid`. */
const entered = (record: unknown): record is Entry => {
  const type = valueOf(record, "@type");
  return (
    (type === "Event" || type === "Task") &&
    typeof valueOf(record, "uid") === "string"
  );
};

/**
 * A time of a record as a calendar holds one, in a zone: a day and a
 * local date-time as they are written, and an instant, a count of
 * milliseconds or a `Date` as the zone reads it. `null` for anything
 * that does not read as a time.
 */
const timeIn = (
  value: unknown,
  zone: string,
): { at: Temporal.ZonedDateTime; day: boolean } | null => {
  try {
    if (typeof value === "string" && DAY.test(value))
      return {
        at: Temporal.PlainDate.from(value).toZonedDateTime(zone),
        day: true,
      };
    if (typeof value === "string" && LOCAL.test(value))
      return {
        at: Temporal.PlainDateTime.from(value).toZonedDateTime(zone),
        day: false,
      };
    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      !(value instanceof Date)
    )
      return null;
    const time = new Date(value).getTime();
    return Number.isNaN(time)
      ? null
      : {
          at: Temporal.Instant.fromEpochMilliseconds(time).toZonedDateTimeISO(
            zone,
          ),
          day: false,
        };
  } catch {
    return null;
  }
};

/** What a calendar reads a series by: the series' own config, and where its records are. */
type Read<T> = {
  dataset: DatasetService<SeriesBundle<T>>;
  config: SeriesConfig<T>;
  built: string;
  query: Query;
  /**
   * Whether an entry that is made of a record carries where the record
   * leads, under the property the series names: an entry that is handed
   * on with nothing of its record then still leads there.
   */
  carried: boolean;
};

/** Where an entry leads, as it holds it itself under a property. */
const hrefOf = (entry: unknown, link: string): string | undefined => {
  const href = valueOf(entry, link);
  return typeof href === "string" && href !== "" ? href : undefined;
};

/**
 * A calendar over a series: its config, and the search a fetch answers
 * with. The records are read off the dataset as a search asks for them,
 * so the dataset need not have loaded as this is made.
 */
const calendarOf = <T>({
  dataset,
  config: { key, at, end, label, link, timeZone, locale },
  built,
  query,
  carried,
}: Read<T>): {
  config: Config;
  search: (params: FetchParams) => Entry[];
} => {
  const zone = timeZone ?? CALENDAR_DEFAULT_TIME_ZONE;

  /** Where each entry leads, by its `uid`, as its record says. */
  const links = new Map<string, string>();

  /** A record as an entry, or none where it has no time to stand at. */
  const entryOf = (record: T, place: number): Entry | null => {
    if (entered(record)) return record;
    const start = timeIn(valueOf(record, at ?? SERIES_DEFAULT_AT), zone);
    if (!start) return null;
    const uid = valueOf(record, key ?? SERIES_DEFAULT_KEY);
    const title = label === undefined ? undefined : valueOf(record, label);
    const until = end === undefined ? null : timeIn(valueOf(record, end), zone);
    const lasts =
      until && Temporal.ZonedDateTime.compare(until.at, start.at) > 0
        ? start.at.until(until.at, { largestUnit: "hours" }).toString()
        : null;
    const href =
      carried && link !== undefined ? hrefOf(record, link) : undefined;
    const entry: Entry = {
      "@type": "Event",
      uid: uid == null ? String(place) : String(uid),
      updated: built,
      start: normal(local(start.at)),
      timeZone: zone,
      ...(title != null && { title: String(title) }),
      ...(lasts && { duration: lasts }),
      ...(start.day && { showWithoutTime: true }),
    };
    return href === undefined || link === undefined
      ? entry
      : Object.assign(entry, { [link]: href });
  };

  /** What was read of each record so far, by its place: an entry and its span. */
  const read: ({ entry: Entry; span: [string, string] | null } | null)[] = [];

  const held = (place: number) => {
    if (place in read) return read[place] ?? null;
    const record = dataset.records[place];
    const entry = record === undefined ? null : entryOf(record, place);
    let made: (typeof read)[number] = null;
    if (entry) {
      const href = link === undefined ? undefined : valueOf(record, link);
      if (typeof href === "string" && href !== "") links.set(entry.uid, href);
      const occurrence = recurs(entry)
        ? undefined
        : expand([entry], ALWAYS, zone)[0]?.occurrence;
      made = {
        entry,
        span: occurrence ? [occurrence.start, occurrence.end] : null,
      };
    }
    read[place] = made;
    return made;
  };

  const search = ({ range, query: text, filters }: FetchParams): Entry[] =>
    dataset.search({ text, filters }).flatMap((place) => {
      const found = held(Number(place));
      if (!found) return [];
      if (found.span) {
        const [start, finish] = found.span;
        if (
          !(start < range.end && (finish > range.start || start >= range.start))
        )
          return [];
      }
      return [found.entry];
    });

  const config: Config = {
    ...(timeZone !== undefined && { timeZone }),
    ...(locale !== undefined && { locale }),
    ...query,
    ...(link !== undefined && {
      // What its record says, where the record was read here, and what
      // the entry holds of it itself where it was handed on.
      link: (occurrence) =>
        links.get(occurrence.uid) ?? hrefOf(occurrence.entry, link),
    }),
  };

  return { config, search };
};

/**
 * Opens a series dataset, as `@zoobzio/dataset` builds one: the config
 * and the actions of a calendar that reads it, with nothing asked of a
 * server. The fetch answers with the entries the free text and the
 * filters leave, as the dataset's index finds them, a recurring one
 * whole and any other where it meets the range.
 *
 * A record that is a JSCalendar entry already, an `Event` or a `Task`
 * with a `uid`, is the entry: so a series of them, read by `uid`,
 * `start`, and `title`, keeps all an entry says, what it recurs by
 * among it. Any other record is an event made of what the series reads
 * of it: told by its key, called by its label, starting at its time, as
 * the dataset's zone reads it, and lasting until its `end` where it has
 * one. A time written as a day alone is a day with no time. A record
 * whose time does not read as one is no entry.
 *
 * Where the series names a `link`, the config's `link` answers what a
 * record holds under it for every occurrence of its entry.
 *
 * It is handed the bundle, or the dataset service an app loaded it into:
 * a calendar and a timeline read one series, so hand both the one
 * service.
 */
export const openCalendarDataset = <T>(
  source: SeriesBundle<T> | DatasetService<SeriesBundle<T>>,
  options: DatasetOptions = {},
): OpenDataset<T> => {
  const { dataset, bundle, query } = openDataset(
    source,
    SERIES_DATASET,
    options,
  );
  const { config, search } = calendarOf({
    dataset,
    config: bundle.config,
    built: bundle.built,
    query,
    carried: false,
  });
  return {
    dataset,
    bundle,
    config,
    actions: { ...json, fetch: async (params) => search(params) },
    search,
  };
};

/**
 * Opens a series dataset by its head, before its bundle is loaded: the
 * config and the actions of a calendar that reads it, as
 * `openCalendarDataset` answers with them. The config is read off the
 * head alone, so a calendar is made with nothing fetched. The fetch
 * loads the dataset first, where it has not loaded: a calendar whose
 * entries came with the page it is drawn in asks for the bundle only
 * once a visitor moves it or searches. A field's values are asked of the
 * dataset the same way.
 *
 * An entry made of a record holds where the record leads itself, under
 * the property the series names as its `link`, so the entries that came
 * with a page lead there before any record is read.
 */
export const openCalendarHead = <T>(
  head: Head<SeriesBundle<T>>,
  source: DatasetService<SeriesBundle<T>>,
  options: DatasetOptions = {},
): HeadDataset<T> => {
  const { dataset, query } = openHead(head, source, SERIES_DATASET, options);
  const { config, search } = calendarOf({
    dataset,
    config: head.config,
    built: head.built,
    query,
    carried: true,
  });
  return {
    dataset,
    config,
    actions: {
      ...json,
      fetch: async (params) => {
        await dataset.init();
        return search(params);
      },
    },
  };
};
