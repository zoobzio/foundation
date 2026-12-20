import type {
  CalendarBlockOptions,
  CalendarDatasetName,
} from "../types/datasets";
import type { OpenDataset } from "@zoobzio/calendar";

import { datasets } from "#datasets";
import { defineAdapter } from "@zoobzio/blocks";
import { openCalendarDataset } from "@zoobzio/calendar";
import { z } from "zod";

/**
 * The datasets opened, by the address each is served at: an address
 * carries the hash of what it serves, so one that was built again is
 * read again.
 */
const opened = new Map<string, Promise<OpenDataset>>();

/** The names of the app's calendar datasets, in the order of their names. */
export const calendarDatasets = (): CalendarDatasetName[] =>
  Object.keys(datasets).filter(
    (name): name is CalendarDatasetName => datasets[name]?.kind === "calendar",
  );

/** Reads a calendar dataset off the file the app serves it as, and opens it. */
const read = async (name: string, path: string): Promise<OpenDataset> => {
  const response = await fetch(path);
  if (!response.ok)
    throw new Error(
      `The dataset "${name}" was not served: ${response.status} at ${path}`,
    );
  return openCalendarDataset(await response.json());
};

/**
 * Opens a calendar dataset of the app by its name: fetches the file it
 * was built into, once, and answers every later call with the same open
 * dataset, so any number of calendars read one copy of its entries.
 * Rejects where the app has no calendar dataset of the name, or the file
 * is not served; a dataset that failed to open is asked for again by the
 * next call.
 */
export const loadCalendarDataset = (name: string): Promise<OpenDataset> => {
  const entry = datasets[name];
  if (!entry)
    return Promise.reject(new Error(`The app has no dataset "${name}"`));
  if (entry.kind !== "calendar")
    return Promise.reject(
      new Error(`The dataset "${name}" is no calendar: it is a ${entry.kind}`),
    );
  const held = opened.get(entry.path);
  if (held) return held;
  const reading = read(name, entry.path);
  opened.set(entry.path, reading);
  reading.catch(() => opened.delete(entry.path));
  return reading;
};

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
