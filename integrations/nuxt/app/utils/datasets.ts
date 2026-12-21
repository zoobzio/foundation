import type {
  BrowserBlockOptions,
  BrowserDatasetName,
  CalendarBlockOptions,
  CalendarDatasetName,
  ExplorerBlockOptions,
  ExplorerDatasetName,
  TableBlockOptions,
  TableDatasetName,
  TimelineBlockOptions,
  TimelineDatasetName,
} from "../types/datasets";
import type {
  DatasetBundle as BrowserBundle,
  OpenDataset as OpenBrowser,
} from "@zoobzio/browser";
import type {
  DatasetBundle as CalendarBundle,
  OpenDataset as OpenCalendar,
} from "@zoobzio/calendar";
import type { Bundle, Service as Dataset } from "@zoobzio/dataset";
import type {
  DatasetBundle as ExplorerBundle,
  OpenDataset as OpenExplorer,
} from "@zoobzio/explorer";
import type {
  DatasetBundle as TableBundle,
  OpenDataset as OpenTable,
} from "@zoobzio/table";
import type {
  DatasetBundle as TimelineBundle,
  OpenDataset as OpenTimeline,
} from "@zoobzio/timeline";

import { datasets } from "#datasets";
import { defineAdapter } from "@zoobzio/blocks";
import {
  BROWSER_DATASET_KIND,
  BROWSER_DATASET_VERSION,
  openBrowserDataset,
} from "@zoobzio/browser";
import {
  CALENDAR_DATASET_KIND,
  CALENDAR_DATASET_VERSION,
  openCalendarDataset,
} from "@zoobzio/calendar";
import { DatasetService, createDatasetState } from "@zoobzio/dataset";
import {
  EXPLORER_DATASET_KIND,
  EXPLORER_DATASET_VERSION,
  openExplorerDataset,
} from "@zoobzio/explorer";
import {
  TABLE_DATASET_KIND,
  TABLE_DATASET_VERSION,
  openTableDataset,
} from "@zoobzio/table";
import {
  TIMELINE_DATASET_KIND,
  TIMELINE_DATASET_VERSION,
  openTimelineDataset,
} from "@zoobzio/timeline";
import { z } from "zod";

/** The names of the app's datasets of one kind, in the order of their names. */
const named = <Name extends string>(kind: string): Name[] =>
  Object.keys(datasets).filter(
    (name): name is Name => datasets[name]?.kind === kind,
  );

/**
 * What opens the app's datasets of one kind by name: loads the file a
 * dataset was built into, once, into a dataset service of its own, and
 * answers every later call with the same open dataset. The datasets
 * opened are held by the address each is served at: an address carries
 * the hash of what it serves, so one that was built again is read again.
 * A dataset that failed to open is asked for again by the next call.
 */
const loader = <B extends Bundle, Opened>(
  kind: B["kind"],
  version: number,
  open: (dataset: Dataset<B>) => Opened,
) => {
  const opened = new Map<string, Promise<Opened>>();

  const read = async (name: string, path: string): Promise<Opened> => {
    const dataset = new DatasetService<B>(
      name,
      { kind, version },
      createDatasetState(),
      {
        fetch: async () => {
          const response = await fetch(path);
          if (!response.ok)
            throw new Error(
              `The dataset "${name}" was not served: ${response.status} at ${path}`,
            );
          return response.json();
        },
      },
    );
    await dataset.init();
    return open(dataset);
  };

  return (name: string): Promise<Opened> => {
    const entry = datasets[name];
    if (!entry)
      return Promise.reject(new Error(`The app has no dataset "${name}"`));
    if (entry.kind !== kind)
      return Promise.reject(
        new Error(`The dataset "${name}" is no ${kind}: it is a ${entry.kind}`),
      );
    const held = opened.get(entry.path);
    if (held) return held;
    const reading = read(name, entry.path);
    opened.set(entry.path, reading);
    reading.catch(() => opened.delete(entry.path));
    return reading;
  };
};

/** The names of the app's calendar datasets, in the order of their names. */
export const calendarDatasets = (): CalendarDatasetName[] => named("calendar");

/** The names of the app's timeline datasets, in the order of their names. */
export const timelineDatasets = (): TimelineDatasetName[] => named("timeline");

/** The names of the app's table datasets, in the order of their names. */
export const tableDatasets = (): TableDatasetName[] => named("table");

/** The names of the app's explorer datasets, in the order of their names. */
export const explorerDatasets = (): ExplorerDatasetName[] => named("explorer");

/** The names of the app's browser datasets, in the order of their names. */
export const browserDatasets = (): BrowserDatasetName[] => named("browser");

/**
 * Opens a calendar dataset of the app by its name: loads the file it
 * was built into, once, into a dataset service, and answers every later
 * call with the same open dataset, so any number of calendars read one
 * copy of its entries.
 * Rejects where the app has no calendar dataset of the name, or the file
 * is not served; a dataset that failed to open is asked for again by the
 * next call.
 */
export const loadCalendarDataset: (name: string) => Promise<OpenCalendar> =
  loader<CalendarBundle, OpenCalendar>(
    CALENDAR_DATASET_KIND,
    CALENDAR_DATASET_VERSION,
    (dataset) => openCalendarDataset(dataset),
  );

/**
 * Opens a timeline dataset of the app by its name, as
 * `loadCalendarDataset` opens a calendar's: once, so any number of
 * timelines read one copy of its records.
 */
export const loadTimelineDataset: (name: string) => Promise<OpenTimeline> =
  loader<TimelineBundle, OpenTimeline>(
    TIMELINE_DATASET_KIND,
    TIMELINE_DATASET_VERSION,
    (dataset) => openTimelineDataset(dataset),
  );

/**
 * Opens a table dataset of the app by its name, as `loadCalendarDataset`
 * opens a calendar's: once, so any number of tables read one copy of its
 * rows.
 */
export const loadTableDataset: (name: string) => Promise<OpenTable> = loader<
  TableBundle,
  OpenTable
>(TABLE_DATASET_KIND, TABLE_DATASET_VERSION, (dataset) =>
  openTableDataset(dataset),
);

/**
 * Opens an explorer dataset of the app by its name, as
 * `loadCalendarDataset` opens a calendar's: once, so any number of
 * explorers read one copy of its files.
 */
export const loadExplorerDataset: (name: string) => Promise<OpenExplorer> =
  loader<ExplorerBundle, OpenExplorer>(
    EXPLORER_DATASET_KIND,
    EXPLORER_DATASET_VERSION,
    (dataset) => openExplorerDataset(dataset),
  );

/**
 * Opens a browser dataset of the app by its name, as
 * `loadCalendarDataset` opens a calendar's: once, so any number of
 * browsers read one copy of its files.
 */
export const loadBrowserDataset: (name: string) => Promise<OpenBrowser> =
  loader<BrowserBundle, OpenBrowser>(
    BROWSER_DATASET_KIND,
    BROWSER_DATASET_VERSION,
    (dataset) => openBrowserDataset(dataset),
  );

/**
 * Defines the adapter of a calendar block: a block that names one of the
 * app's calendar datasets, drawn by the `calendar` renderer. Its payload
 * is the dataset's name and a heading, and its fetch hands them back with
 * the adapter's clauses: nothing of the dataset is read as a page is
 * built, and none of its entries are in the page. A name the app has no
 * calendar dataset of does not pass the schema, so the block fails where
 * its page is built.
 *
 * ```ts
 * const calendar = defineCalendarBlock({ label: "Calendar" });
 * const youth = defineCalendarBlock({
 *   label: "Youth calendar",
 *   datasets: ["events"],
 *   clauses: [{ kind: "filter", key: "group", value: "Youth" }],
 * });
 * ```
 */
export const defineCalendarBlock = ({
  datasets: offered,
  clauses,
  ...rest
}: CalendarBlockOptions = {}) =>
  defineAdapter({
    renderer: "calendar",
    schema: z.object({
      dataset: z.enum(offered ?? calendarDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(clauses?.length && { clauses }),
    }),
  });

/**
 * Defines the adapter of a timeline block: a block that names one of the
 * app's timeline datasets, drawn by the `timeline` renderer, as
 * `defineCalendarBlock` defines a calendar's. None of the dataset's
 * records are in the page.
 *
 * ```ts
 * const news = defineTimelineBlock({ label: "News" });
 * const notices = defineTimelineBlock({
 *   label: "Notices",
 *   datasets: ["news"],
 *   clauses: [{ kind: "filter", key: "topic", value: "Notice" }],
 *   draw: { group: "month" },
 * });
 * ```
 */
export const defineTimelineBlock = ({
  datasets: offered,
  clauses,
  ...rest
}: TimelineBlockOptions = {}) =>
  defineAdapter({
    renderer: "timeline",
    schema: z.object({
      dataset: z.enum(offered ?? timelineDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(clauses?.length && { clauses }),
    }),
  });

/**
 * Defines the adapter of a table block: a block that names one of the
 * app's table datasets, drawn by the `table` renderer, as
 * `defineCalendarBlock` defines a calendar's. None of the dataset's rows
 * are in the page.
 *
 * ```ts
 * const orders = defineTableBlock({ label: "Orders" });
 * const refunds = defineTableBlock({
 *   label: "Refunds",
 *   datasets: ["orders"],
 *   clauses: [{ kind: "filter", key: "status", value: "Refunded" }],
 *   draw: { pageSize: 5 },
 * });
 * ```
 */
export const defineTableBlock = ({
  datasets: offered,
  clauses,
  ...rest
}: TableBlockOptions = {}) =>
  defineAdapter({
    renderer: "table",
    schema: z.object({
      dataset: z.enum(offered ?? tableDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(clauses?.length && { clauses }),
    }),
  });

/**
 * Defines the adapter of an explorer block: a block that names one of the
 * app's explorer datasets, drawn by the `explorer` renderer, as
 * `defineCalendarBlock` defines a calendar's. None of the dataset's files
 * are in the page.
 *
 * ```ts
 * const assets = defineExplorerBlock({ label: "Assets" });
 * const images = defineExplorerBlock({
 *   label: "Images",
 *   datasets: ["assets"],
 *   clauses: [{ kind: "filter", key: "kind", value: "Image" }],
 *   draw: { search: false },
 * });
 * ```
 */
export const defineExplorerBlock = ({
  datasets: offered,
  clauses,
  ...rest
}: ExplorerBlockOptions = {}) =>
  defineAdapter({
    renderer: "explorer",
    schema: z.object({
      dataset: z.enum(offered ?? explorerDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(clauses?.length && { clauses }),
    }),
  });

/**
 * Defines the adapter of a browser block: a block that names one of the
 * app's browser datasets, drawn by the `browser` renderer, as
 * `defineCalendarBlock` defines a calendar's. None of the dataset's files
 * are in the page.
 *
 * ```ts
 * const library = defineBrowserBlock({ label: "Library" });
 * const images = defineBrowserBlock({
 *   label: "Images",
 *   datasets: ["library"],
 *   clauses: [{ kind: "filter", key: "kind", value: "Image" }],
 *   draw: { search: false },
 * });
 * ```
 */
export const defineBrowserBlock = ({
  datasets: offered,
  clauses,
  ...rest
}: BrowserBlockOptions = {}) =>
  defineAdapter({
    renderer: "browser",
    schema: z.object({
      dataset: z.enum(offered ?? browserDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(clauses?.length && { clauses }),
    }),
  });
