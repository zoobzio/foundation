---
"@zoobzio/nuxt": patch
---

A dataset is loaded by its kind, not by what draws it. `loadSeriesDataset`, `loadRecordsDataset`, and `loadDirectoryDataset` answer with the app's dataset service of a dataset, for a view of the app's own to search, and take the place of `loadCalendarDataset`, `loadTimelineDataset`, `loadTableDataset`, `loadExplorerDataset`, and `loadBrowserDataset`, which are removed: a service's reading of a dataset is its own `open` over what a loader answers with, `openCalendarDataset(await loadSeriesDataset(name))`, say.
