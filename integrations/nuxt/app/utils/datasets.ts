import type {
  BrowserBlockOptions,
  CalendarBlockOptions,
  DirectoryDatasetName,
  ExplorerBlockOptions,
  GalleryBlockOptions,
  RecordsDatasetName,
  SeriesDatasetName,
  TableBlockOptions,
  TimelineBlockOptions,
} from "../types/datasets";
import type {
  Bundle,
  Config,
  DirectoryBundle,
  RecordsBundle,
  SeriesBundle,
  Service as Dataset,
} from "@zoobzio/dataset";

import { datasets } from "#datasets";
import { defineAdapter } from "@zoobzio/blocks";
import {
  DIRECTORY_DATASET,
  DatasetService,
  RECORDS_DATASET,
  SERIES_DATASET,
  createDatasetState,
} from "@zoobzio/dataset";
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

/** Whether a dataset service reads a kind: what its config says. */
const reads =
  <B extends Bundle>(kind: B["kind"]) =>
  (dataset: Dataset): dataset is Dataset<B> =>
    dataset.config.kind === kind;

/**
 * The loaded dataset service of a dataset of the app, by its name: made
 * and loaded by the first call, and answered to every later one. Rejects
 * where the app has no dataset of the name, where it is of another kind,
 * and where its file is not served; one that failed to load is asked for
 * again by the next call.
 */
const serviceOf = (name: string, config: Config): Promise<Dataset> => {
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
  return loading;
};

/** The app's dataset service of a dataset, as one of the kind it was asked for. */
const load = async <B extends Bundle>(
  name: string,
  config: Config<B["kind"]>,
): Promise<Dataset<B>> => {
  const dataset = await serviceOf(name, config);
  if (!reads<B>(config.kind)(dataset))
    throw new Error(`The dataset "${name}" is no ${config.kind}`);
  return dataset;
};

/**
 * The names of the app's series datasets, in the order of their names:
 * the ones a calendar and a timeline read.
 */
export const seriesDatasets = (): SeriesDatasetName[] =>
  named(SERIES_DATASET.kind);

/**
 * The names of the app's records datasets, in the order of their names:
 * the ones a table and a gallery read.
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
 * Loads a series dataset of the app, by its name: records in time, which
 * a calendar and a timeline read. It answers with the app's dataset
 * service of it, loaded: its `records`, its `search` and `read`, and the
 * `query` over its fields, for a view of the app's own to ask what it
 * likes of. The file the dataset was built into is fetched once, by the
 * first call, and every later call, a block's among them, is answered
 * with the same service, so everything that reads a dataset reads one
 * copy of its records through one index.
 *
 * `openCalendarDataset` and `openTimelineDataset` take what it answers
 * with, for a calendar or a timeline over it.
 *
 * Rejects where the app has no series dataset of the name, or the file
 * is not served; a dataset that failed to load is asked for again by the
 * next call.
 *
 * ```ts
 * const events = await loadSeriesDataset<JSCalendar.Entry>("events");
 * const found = events.read(events.search({ text: "youth" }));
 * ```
 */
export const loadSeriesDataset = <T = Record<string, unknown>>(
  name: string,
): Promise<Dataset<SeriesBundle<T>>> => load(name, SERIES_DATASET);

/**
 * Loads a records dataset of the app, by its name: records in columns,
 * which a table and a gallery read, as `loadSeriesDataset` loads a
 * series. `openTableDataset` and `openGalleryDataset` take what it
 * answers with.
 */
export const loadRecordsDataset = <T = Record<string, unknown>>(
  name: string,
): Promise<Dataset<RecordsBundle<T>>> => load(name, RECORDS_DATASET);

/**
 * Loads a directory dataset of the app, by its name: records in folders,
 * which an explorer and a browser read, as `loadSeriesDataset` loads a
 * series. `openExplorerDataset` and `openBrowserDataset` take what it
 * answers with, and `treeOf` reads its tree.
 */
export const loadDirectoryDataset = <T = Record<string, unknown>>(
  name: string,
): Promise<Dataset<DirectoryBundle<T>>> => load(name, DIRECTORY_DATASET);

/**
 * What opens the app's datasets for one service, by name: a dataset
 * loaded, and read as the service reads one, once for each dataset, so
 * every block of a type over one dataset is handed the same open one.
 * A block's `load` in the layer.
 */
export const openOnce = <B extends Bundle, Opened>(
  loads: (name: string) => Promise<Dataset<B>>,
  open: (dataset: Dataset<B>) => Opened,
): ((name: string) => Promise<Opened>) => {
  const opened = new WeakMap<Dataset<B>, { made: Opened }>();
  return async (name) => {
    const dataset = await loads(name);
    const before = opened.get(dataset);
    if (before) return before.made;
    const made = open(dataset);
    opened.set(dataset, { made });
    return made;
  };
};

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
 * Defines the adapter of a gallery block: a block that names one of the
 * app's records datasets, drawn by the `gallery` renderer, as
 * `defineCalendarBlock` defines a calendar's: the datasets a table block
 * names are the ones a gallery block does. Its `card` is what stands
 * where on a card of every block of the type, each region under the name
 * of the property of a record it reads; without one a gallery reads its
 * card off the dataset's columns. None of the dataset's records are in
 * the page.
 *
 * ```ts
 * const people = defineGalleryBlock({ label: "People" });
 * const sermons = defineGalleryBlock({
 *   label: "Sermons",
 *   datasets: ["sermons"],
 *   card: { eyebrow: "given", title: "title", subtitle: "speaker" },
 *   draw: { pageSize: 7, columns: "3" },
 * });
 * ```
 */
export const defineGalleryBlock = ({
  datasets: offered,
  card,
  clauses,
  ...rest
}: GalleryBlockOptions = {}) =>
  defineAdapter({
    renderer: "gallery",
    schema: z.object({
      dataset: z.enum(offered ?? recordsDatasets()),
      heading: z.string().optional(),
    }),
    ...rest,
    fetch: ({ dataset, heading }) => ({
      dataset,
      ...(heading && { heading }),
      ...(card && { card }),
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
 *   draw: { search: { show: false } },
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
 *   draw: { search: { show: false } },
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
