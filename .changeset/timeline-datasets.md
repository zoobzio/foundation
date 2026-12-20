---
"@zoobzio/dataset": patch
"@zoobzio/calendar": patch
"@zoobzio/timeline": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

Timeline datasets, and a timeline block over one: a feed a visitor searches and reads on through on a site built ahead, with no API behind it.

`@zoobzio/timeline` adds `defineTimelineDataset`, `buildTimelineDataset`, and `openTimelineDataset`. A dataset is how an app has its records, a `load`, the properties they are read by, and how a search reads them: the words the free text is looked for in, a record's name by default, and the fields of the query. Building one runs the load, puts the records in the order the timeline runs, and indexes them through `@zoobzio/dataset` into a bundle of plain JSON; opening a bundle gives the config and the actions of a `TimelineService` whose fetch is answered from it a batch at a time, the cursor how many records came before. One open dataset serves any number of timelines.

`@zoobzio/dataset` is new: what every kind of dataset has in common, between `@zoobzio/search` and a `@zoobzio/query`. A `Field` is a field of the index with the `label` a query calls it by and the `values` its value stage suggests, and `Searching` the part of a definition that names the words, the stop words, and the fields. `buildDataset(records, definition, options)` builds what every bundle holds, its kind, version, and stamp, what the query calls each field, and the index; `openDataset(bundle, options)` checks the kind and the version, opens the index, and answers with the query's fields, literals, and `searchable` over it. `@zoobzio/calendar` builds and opens its dataset through it, with no change to what it takes or builds, and depends on it in place of `@zoobzio/search`.

`@zoobzio/vue` adds the `timeline` renderer, `block-timeline.vue`: `{ dataset, heading, clauses }` under the settings `group` and `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no records. `useBlockTimeline` is the same over a consumer's own component.

`@zoobzio/nuxt` builds a timeline dataset as it does a calendar's, by what a file of `datasets/` defines. `defineTimelineBlock` defines the adapter of a timeline block over them, `BlockTimeline` opens the dataset a block names, and `loadTimelineDataset` and `timelineDatasets` read them outside a block.
