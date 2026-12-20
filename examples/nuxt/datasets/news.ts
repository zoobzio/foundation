// The church's news, as a dataset: this file runs as the app is built,
// never in a browser. Its `load` is where an app asks its own API; here
// it makes the notes up, dated back from the day of the build. What it
// answers is built into a file the app serves, and every timeline block
// that names `news` reads that one file, a batch at a time.
import { defineTimelineDataset } from "@zoobzio/timeline";

/** A note of the news, as the backend serves one. */
type Note = {
  slug: string;
  title: string;
  topic: string;
  author: string;
  published: string;
};

const HOUR = 3_600_000;

const TOPICS = ["Notice", "Story", "Thanks"];
const AUTHORS = ["Ada Lovelace", "Grace Hopper", "Margaret Hamilton"];
const TITLES = [
  "The hall floor is being relaid",
  "Thank you for the harvest supper",
  "A new term of the youth group",
  "The organ is back from the workshop",
  "Volunteers for the winter shelter",
  "What the choir sang at Easter",
  "The car park is closed on Friday",
  "A baptism by the river",
];

const started = Date.now() - HOUR;

export default defineTimelineDataset<Note>({
  // In any order: the build puts the notes in the order the timeline runs.
  load: () =>
    Array.from({ length: 40 }, (_, index) => ({
      slug: `note-${index + 1}`,
      title: TITLES[index % TITLES.length] ?? "",
      topic: TOPICS[index % TOPICS.length] ?? "",
      author: AUTHORS[(index * 2) % AUTHORS.length] ?? "",
      published: new Date(started - index * 17 * HOUR).toISOString(),
    })).toReversed(),
  key: "slug",
  at: "published",
  label: "title",
  limit: 8,
  search: (note) => [note.title, note.author],
  fields: {
    topic: { label: "Topic", read: (note) => note.topic },
    author: { label: "Author", read: (note) => note.author },
    published: {
      label: "Published",
      match: "date",
      read: (note) => note.published,
    },
  },
});
