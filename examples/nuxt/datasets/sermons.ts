// The church's sermon archive, as a dataset: this file runs as the app is
// built, never in a browser. Its `load` is where an app asks its own API;
// here it makes the sermons up, dated back from the day of the build.
// What it answers is built into a file the app serves, and every table
// block that names `sermons` reads that one file, a page at a time: the
// search, the sorts, and the pages are answered in the visitor's browser.
import { defineTableDataset } from "@zoobzio/table";

/** A sermon of the archive, as the backend serves one. */
type Sermon = {
  slug: string;
  title: string;
  speaker: string;
  series: string;
  minutes: number;
  given: string;
  recorded: boolean;
};

const HOUR = 3_600_000;

const SPEAKERS = ["Ada Lovelace", "Grace Hopper", "Margaret Hamilton"];
const SERIES = ["Advent", "Lent", "The Psalms", "Acts"];
const TITLES = [
  "Faith and works",
  "The good shepherd",
  "Be still",
  "Salt and light",
  "A voice in the wilderness",
  "The road to Emmaus",
  "Bread for the day",
];

const started = Date.now() - HOUR;

export default defineTableDataset<Sermon>({
  // As a table with no sort shows them: the latest first.
  load: () =>
    Array.from({ length: 60 }, (_, index) => ({
      slug: `sermon-${60 - index}`,
      title: TITLES[index % TITLES.length] ?? "",
      speaker: SPEAKERS[(index * 2) % SPEAKERS.length] ?? "",
      series: SERIES[index % SERIES.length] ?? "",
      minutes: 22 + ((index * 7) % 25),
      // Two a Sunday, morning and evening: sorted by the hour, not the day.
      given: new Date(started - index * 84 * HOUR).toISOString(),
      recorded: index % 5 !== 0,
    })),
  key: "slug",
  columns: [
    { accessorKey: "title", size: 220, meta: { label: "Title" } },
    { accessorKey: "speaker", meta: { label: "Speaker", type: "enum" } },
    { accessorKey: "series", meta: { label: "Series", type: "enum" } },
    {
      accessorKey: "minutes",
      size: 96,
      meta: {
        label: "Minutes",
        type: "number",
        operators: ["over", "under"],
        defaultOperator: "over",
      },
    },
    {
      accessorKey: "given",
      meta: {
        label: "Given",
        type: "datetime",
        operators: ["on", "before", "after"],
      },
    },
    {
      accessorKey: "recorded",
      size: 104,
      meta: { label: "Recorded", type: "boolean" },
      read: (sermon) => (sermon.recorded ? "Yes" : "No"),
    },
  ],
  initialState: { sorting: [{ id: "given", desc: true }] },
  search: (sermon) => [sermon.title, sermon.speaker],
});
