// The church's calendar, as a dataset: this file runs as the app is
// built, never in a browser. Its `load` is where an app asks its own API;
// here it makes the entries up, dated around the day of the build. What
// it answers is built into a file the app serves, and every block that
// names `events` reads that one file: a calendar, and a timeline beside
// it. The records are JSCalendar entries, read by what an entry calls
// its key, its time, and its name, so a calendar has all an entry says,
// what it recurs by among it, and a timeline has each once, where it
// first starts.
import type { JSCalendar } from "@zoobzio/calendar";

import { defineSeriesDataset } from "@zoobzio/dataset";

const DAY = 86_400_000;

const updated = `${new Date().toISOString().slice(0, 19)}Z`;

/** A day a number of days from the build, at a time, as a local date-time. */
const at = (offset: number, time = "00:00"): string =>
  `${new Date(Date.now() + offset * DAY).toISOString().slice(0, 10)}T${time}:00`;

const event = (
  uid: string,
  start: string,
  group: string,
  rest: Partial<JSCalendar.Event>,
): JSCalendar.Event => ({
  "@type": "Event",
  uid,
  updated,
  start,
  duration: "PT1H",
  categories: { [group]: true },
  ...rest,
});

const load = async (): Promise<JSCalendar.Entry[]> => [
  event("service", at(0, "10:00"), "Worship", {
    title: "Sunday service",
    description: "Morning worship in the sanctuary.",
    duration: "PT1H30M",
    recurrenceRule: { frequency: "weekly", byDay: [{ day: "su" }] },
  }),
  event("prayer", at(0, "07:00"), "Worship", {
    title: "Morning prayer",
    duration: "PT30M",
    recurrenceRule: {
      frequency: "weekly",
      byDay: [{ day: "tu" }, { day: "th" }],
    },
  }),
  event("youth", at(0, "18:30"), "Youth", {
    title: "Youth night",
    description: "Games, a short talk, and pizza.",
    duration: "PT2H",
    recurrenceRule: { frequency: "weekly", byDay: [{ day: "fr" }] },
  }),
  event("retreat", at(12), "Youth", {
    title: "Youth retreat",
    description: "Three days at the lake.",
    duration: "P3D",
    showWithoutTime: true,
  }),
  event("choir", at(2, "19:00"), "Music", {
    title: "Choir rehearsal",
    duration: "PT1H30M",
    recurrenceRule: { frequency: "weekly" },
  }),
  event("concert", at(20, "17:00"), "Music", {
    title: "Spring concert",
    description: "The choir and the youth band.",
    duration: "PT2H",
  }),
  event("pantry", at(5, "09:00"), "Outreach", {
    title: "Food pantry",
    description: "Sorting and handing out groceries.",
    duration: "PT3H",
    recurrenceRule: { frequency: "weekly", interval: 2 },
  }),
];

export default defineSeriesDataset<JSCalendar.Entry>({
  load,
  key: "uid",
  at: "start",
  label: "title",
  timeZone: "UTC",
  search: (entry) => [entry.title, entry.description],
  fields: {
    group: {
      label: "Group",
      read: (entry) => Object.keys(entry.categories ?? {}),
      operators: ["is", "is not"],
      defaultOperator: "is",
    },
  },
});
