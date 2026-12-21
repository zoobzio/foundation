import type {
  BrowserBlockOptions,
  CalendarBlockOptions,
  DirectoryDatasetName,
  ExplorerBlockOptions,
  RecordsDatasetName,
  SeriesDatasetName,
  TableBlockOptions,
  TimelineBlockOptions,
} from "../types/datasets";
import type { OpenDataset as OpenBrowser } from "@zoobzio/browser";
import type { OpenDataset as OpenCalendar } from "@zoobzio/calendar";
import type {
  Bundle,
  Config,
  DirectoryBundle,
  RecordsBundle,
  SeriesBundle,
  Service as Dataset,
} from "@zoobzio/dataset";
import type { OpenDataset as OpenExplorer } from "@zoobzio/explorer";
import type { OpenDataset as OpenTable, RowData } from "@zoobzio/table";
import type {
  OpenDataset as OpenTimeline,
  RecordData,
} from "@zoobzio/timeline";

import { datasets } from "#datasets";
import { defineAdapter } from "@zoobzio/blocks";
import { openBrowserDataset } from "@zoobzio/browser";
import { openCalendarDataset } from "@zoobzio/calendar";
import {
  DIRECTORY_DATASET,
  DatasetService,
  RECORDS_DATASET,
  SERIES_DATASET,
  createDatasetState,
} from "@zoobzio/dataset";
import { openExplorerDataset } from "@zoobzio/explorer";
import { openTableDataset } from "@zoobzio/table";
import { openTimelineDataset } from "@zoobzio/timeline";
import { z } from "zod";

/** The names of the app's datasets of one kind, in the order of their names. */
const named = <Name extends string>(kind: string): Name[] =>
  Object.keys(datasets).filter(
    (name): name is Name => datasets[name]?.kind === kind,
  );

/**
 * The dataset services of the app, by the address each dataset is served
 * at: one to a dataset, whatever reads it, so an explorer and a browser
 * over one directory, or a calendar and a timeline over one series,
 * fetch its file once and search one index. An address carries the hash
 * of what it serves, so a dataset that was built again is loaded again.
 */
const loaded = new Map<string, Promise<Dataset>>();

/**
 * The loaded dataset service of a dataset of the app, by its name: made
 * and loaded by the first call, and answered to every later one. Rejects
 * where the app has no dataset of the name, where it is of another kind,
 * and where its file is not served; one that failed to load is asked for
 * again by the next call.
 */
const serviceOf = (
  name: string,
  config: Config,
): Promise<{ path: string; dataset: Dataset }> => {
  const entry = datasets[name];
  if (!entry)
    return Promise.reject(new Error(`The app has no dataset "${name}"`));
  if (entry.kind !== config.kind)
    return Promise.reject(
      new Error(
        `The dataset "${name}" is no ${config.kind}: it is a ${entry.kind}`,
      ),
    );
  const { path } = entry;
  let loading = loaded.get(path);
  if (!loading) {
    const dataset = new DatasetService(name, config, createDatasetState(), {
      fetch: async () => {
        const response = await fetch(path);
        if (!response.ok)
          throw new Error(
            `The dataset "${name}" was not served: ${response.status} at ${path}`,
          );
        return response.json();
      },
    });
    loading = dataset.init().then(() => dataset);
    loaded.set(path, loading);
    loading.catch(() => loaded.delete(path));
  }
  return loading.then((dataset) => ({ path, dataset }));
};

/**
 * What opens the app's datasets of one kind for one service, by name:
 * the service's own reading of the app's dataset service, made once for
 * each dataset and answered to every later call.
 */
const loader = <B extends Bundle, Opened>(
  config: Config<B["kind"]>,
  held: (dataset: Dataset) => dataset is Dataset<B>,
  open: (dataset: Dataset<B>) => Opened,
) => {
  const opened = new Map<string, Opened>();
  return async (name: string): Promise<Opened> => {
    const { path, dataset } = await serviceOf(name, config);
    const before = opened.get(path);
    if (before) return before;
    if (!held(dataset))
      throw new Error(`The dataset "${name}" is no ${config.kind}`);
    const made = open(dataset);
    opened.set(path, made);
    return made;
  };
};

/** Whether a dataset service reads a kind: what its config says. */
const reads =
  <B extends Bundle>(kind: B["kind"]) =>
  (dataset: Dataset): dataset is Dataset<B> =>
    dataset.config.kind === kind;

/**
 * The names of the app's series datasets, in the order of their names:
 * the ones a calendar and a timeline read.
 */
export const seriesDatasets = (): SeriesDatasetName[] =>
  named(SERIES_DATASET.kind);

/**
 * The names of the app's records datasets, in the order of their names:
 * the ones a table reads.
 */
export const recordsDatasets = (): RecordsDatasetName[] =>
  named(RECORDS_DATASET.kind);

/**
 * The names of the app's directory datasets, in the order of their
 * names: the ones an explorer and a browser read.
 */
export const directoryDatasets = (): DirectoryDatasetName[] =>
  named(DIRECTORY_DATASET.kind);

/**
 * Opens a series dataset of the app as a calendar reads it, by its name:
 * loads the file it was built into, once, into the app's dataset service
 * of it, and answers every later call with the same open dataset, so any
 * number of calendars, and the timelines beside them, read one copy of
 * its records.
 * Rejects where the app has no series dataset of the name, or the file
 * is not served; a dataset that failed to load is asked for again by the
 * next call.
 */
export const loadCalendarDataset: (name: string) => Promise<OpenCalendar> =
  loader(SERIES_DATASET, reads<SeriesBundle>(SERIES_DATASET.kind), (dataset) =>
    openCalendarDataset(dataset),
  );

/**
 * Opens a series dataset of the app as a timeline reads it, by its name,
 * as `loadCalendarDataset` opens one for a calendar, over the same
 * dataset service.
 */
export const loadTimelineDataset: (name: string) => Promise<OpenTimeline> =
  loader(
    SERIES_DATASET,
    reads<SeriesBundle<RecordData>>(SERIES_DATASET.kind),
    (dataset) => openTimelineDataset(dataset),
  );

/**
 * Opens a records dataset of the app as a table reads it, by its name,
 * as `loadCalendarDataset` opens a series: once, so any number of tables
 * read one copy of its rows.
 */
export const loadTableDataset: (name: string) => Promise<OpenTable> = loader(
  RECORDS_DATASET,
  reads<RecordsBundle<RowData>>(RECORDS_DATASET.kind),
  (dataset) => openTableDataset(dataset),
);

/**
 * Opens a directory dataset of the app as an explorer reads it, by its
 * name, as `loadCalendarDataset` opens a series: once, so any number of
 * explorers, and the browsers beside them, read one copy of its files.
 */
export const loadExplorerDataset: (name: string) => Promise<OpenExplorer> =
  loader(
    DIRECTORY_DATASET,
    reads<DirectoryBundle>(DIRECTORY_DATASET.kind),
    (dataset) => openExplorerDataset(dataset),
  );

/**
 * Opens a directory dataset of the app as a browser reads it, by its
 * name, as `loadExplorerDataset` opens one for an explorer, over the
 * same dataset service.
 */
export const loadBrowserDataset: (name: string) => Promise<OpenBrowser> =
  loader(
    DIRECTORY_DATASET,
    reads<DirectoryBundle>(DIRECTORY_DATASET.kind),
    (dataset) => openBrowserDataset(dataset),
  );

/**
 * Defines the adapter of a calendar block: a block that names one of the
 * app's series datasets, drawn by the `calendar` renderer. Its payload
 * is the dataset's name and a heading, and its fetch hands them back with
 * the adapter's clauses: nothing of the dataset is read as a page is
 * built, and none of its records are in the page. A name the app has no
 * series dataset of does not pass the schema, so the block fails where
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
      dataset: z.enum(offered ?? seriesDatasets()),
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
 * app's series datasets, drawn by the `timeline` renderer, as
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
      dataset: z.enum(offered ?? seriesDatasets()),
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
 * app's records datasets, drawn by the `table` renderer, as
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
      dataset: z.enum(offered ?? recordsDatasets()),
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
 * app's directory datasets, drawn by the `explorer` renderer, as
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
      dataset: z.enum(offered ?? directoryDatasets()),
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
 * app's directory datasets, drawn by the `browser` renderer, as
 * `defineCalendarBlock` defines a calendar's: the datasets an explorer
 * block names are the ones a browser block does. None of the dataset's
 * files are in the page.
 *
 * ```ts
 * const library = defineBrowserBlock({ label: "Library" });
 * const images = defineBrowserBlock({
 *   label: "Images",
 *   datasets: ["assets"],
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
      dataset: z.enum(offered ?? directoryDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(clauses?.length && { clauses }),
    }),
  });
