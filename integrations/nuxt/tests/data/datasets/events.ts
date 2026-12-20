// A dataset as an app defines one: a file of its `datasets` folder, named
// as the dataset is, whose default export is the definition.
import { defineCalendarDataset } from "@zoobzio/calendar";

export default defineCalendarDataset({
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
  timeZone: "UTC",
  fields: {
    team: {
      label: "Team",
      read: (entry) => Object.keys(entry.categories ?? {}),
    },
  },
});
