// A dataset as an app defines one: a file of its `datasets` folder, named
// as the dataset is, whose default export is the definition.
import { defineSeriesDataset } from "@zoobzio/dataset";

type Entry = {
  "@type": "Event";
  uid: string;
  updated: string;
  title: string;
  start: string;
  duration: string;
  categories: Record<string, boolean>;
};

export default defineSeriesDataset<Entry>({
  load: () => [
    {
      "@type": "Event",
      uid: "standup",
      updated: "2026-01-01T00:00:00Z",
      title: "Standup",
      start: "2026-03-02T09:00:00",
      duration: "PT1H",
      categories: { Platform: true },
    },
  ],
  key: "uid",
  at: "start",
  label: "title",
  timeZone: "UTC",
  fields: {
    team: {
      label: "Team",
      read: (entry) => Object.keys(entry.categories),
    },
  },
});
