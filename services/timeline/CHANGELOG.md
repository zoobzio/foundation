# @zoobzio/timeline

## 0.1.19

### Patch Changes

- [`686455e`](https://github.com/zoobzio/foundation/commit/686455eaaf2aeda00833ccd3bd58983d35468083) Thanks [@zoobzio](https://github.com/zoobzio)! - A series dataset names the property that holds where a record leads, `link`, and a calendar and a timeline draw what has one as a link: an occurrence on a calendar, a record's name on a timeline. Both take a `link` function in their config, which the dataset fills, and a `link` passthrough part, which the Nuxt layer renders through NuxtLink.

- Updated dependencies [[`64cd1cd`](https://github.com/zoobzio/foundation/commit/64cd1cd6f83b5df5f11b3012a3c977d7c030b265), [`686455e`](https://github.com/zoobzio/foundation/commit/686455eaaf2aeda00833ccd3bd58983d35468083)]:
  - @zoobzio/dataset@0.1.19
  - @zoobzio/kit@0.1.19
  - @zoobzio/query@0.1.19
  - @zoobzio/sync@0.1.19

## 0.1.18

### Patch Changes

- [`a2c1777`](https://github.com/zoobzio/foundation/commit/a2c177703cc46e57a55276118b957f6d8e8a1281) Thanks [@zoobzio](https://github.com/zoobzio)! - Search and the dataset are services. `SearchService` reads records into an index as they are added, wherever it runs, and building ahead is its consumer's choice.

  `@zoobzio/search` adds `SearchService` and `createSearchState`, in the form of every service: an id, a config (`timeZone`, `locale`, `stopWords`), a state container (`size`, `revision`), and its wiring, how a record is read: its `key`, its `text`, and its `fields`. `load`, `add`, and `remove` change the records it holds, each known by its key, a count where the wiring names none; `search` answers with keys, and keeps what it found until another is asked or the records change; `branch` takes and gives keys. `snapshot` is what it holds as plain JSON and `restore` holds what one held, so an index built ahead is a snapshot, and a search restored from one reads no record. `buildIndex` and `openIndex` are those two ends, and `openIndex` answers with the service; `searchOf` makes one of a definition. A snapshot holds its `keys`, its `timeZone`, and its `locale`, so `SEARCH_VERSION` is 2. It emits `changed`.

  The dataset is a service too: `DatasetService` owns one built dataset in a browser, and the services that read one share what they each wrote for themselves.

  `@zoobzio/dataset` adds `DatasetService` and `createDatasetState`, in the form of every service: an id, a config (the `kind` and the `version` it reads), a state container (`loading`, `initialized`, `built`, `error`), and its wiring, the `fetch` that answers with the bundle. `init` loads the bundle once for every service over it; it holds a search restored from the bundle's index, and `search` answers as that does; `read` is the records at the places found, and `branch` a branch of the dataset's tree cut from them. It emits `loaded` and `failed`. `openDataset(source, config)` takes a bundle or a loaded dataset service and answers with `{ dataset, bundle, index, query }`; it no longer takes a `timeZone`. `columnsOf` reads the columns of a service into the fields and the words of a search, by `DATASET_MATCHES`.

  A bundle now holds its `records` and its service's `config` itself: `buildDataset` takes the records' `config` among its options. The form of every kind changed with it, so each kind's version is 2, and a bundle built before is not read: a build writes its datasets anew.

  `@zoobzio/table`, `@zoobzio/timeline`, `@zoobzio/calendar`, and `@zoobzio/explorer` read their datasets through it. `openTableDataset`, `openTimelineDataset`, `openCalendarDataset`, and `openExplorerDataset` take the bundle, as before, or the dataset service an app loaded it into, and what they answer with names the `dataset` beside the bundle. A calendar's bundle holds its entries as `records`, where it held them as `entries`. `TABLE_DATASET_MATCHES` and `EXPLORER_DATASET_MATCHES` are `DATASET_MATCHES`.

  `@zoobzio/nuxt` loads each dataset of an app into a `DatasetService` of its own, once, and opens the service of its kind over it.

- [`3418a1e`](https://github.com/zoobzio/foundation/commit/3418a1e4bcc62d314b2911e63bdce39dab65b3ec) Thanks [@zoobzio](https://github.com/zoobzio)! - There are three kinds of dataset, and the services share them. A dataset says what is true of its records and nothing of how they are shown, so one dataset is read by every service that shows records of its kind: a directory by an explorer and a browser, a series by a calendar and a timeline, records by a table.

  `@zoobzio/dataset` defines and builds each kind:

  - `defineRecordsDataset` and `buildRecordsDataset`: records in columns. `{ load, key, columns, currency }`.
  - `defineDirectoryDataset` and `buildDirectoryDataset`: records in folders. A records dataset's, with `path`, `label`, and `folders`.
  - `defineSeriesDataset` and `buildSeriesDataset`: records in time. `{ load, key, at, end, label, fields }`. The records are held the earliest first, and the bundle's `timed` is how many have a time that reads.

  A column is one form for every kind, `DataColumn`: `{ key, label, type, align, sortable, sortKey, filterable, operators, defaultOperator, values, read }`. `RECORDS_DATASET`, `DIRECTORY_DATASET`, and `SERIES_DATASET` are each kind's `{ kind, version }`.

  The services no longer define or build a dataset; each opens one. `defineTableDataset`, `defineTimelineDataset`, `defineCalendarDataset`, `defineExplorerDataset`, and their `build…Dataset`, each service's `…_DATASET_KIND`, `…_DATASET_VERSION`, and `…_DATASET_MATCHES`, and their `DatasetDefinition`, `DatasetBundle`, `DatasetConfig`, `DatasetColumn`, and `DatasetField` types are gone. A dataset built before is not read: a build writes its datasets anew.

  - `@zoobzio/table`: `openTableDataset` opens a records dataset. A column of the dataset is a column of the table over its `key`, the rest its `meta`, and it sorts where the dataset says it is `sortable`. A dataset holds no `initialState` and no TanStack column option: a table lays them over the opened config.
  - `@zoobzio/explorer` and `@zoobzio/browser`: `openExplorerDataset` and `openBrowserDataset` open a directory dataset, its `key` their `fileKey`, and its `label` the explorer's `fileLabel`. A dataset holds no `rootLabel` or `rootLink`: a browser lays them over the opened config.
  - `@zoobzio/timeline`: `openTimelineDataset` opens a series, and its fetch runs the records the way the timeline that asks does, the latest first by default. A dataset holds no `order`, `group`, or `limit`: they are the timeline's. Records of one time are in the order they were loaded where a timeline runs the earliest first, and the other way round where it runs the latest first.
  - `@zoobzio/calendar`: `openCalendarDataset` opens a series. A record that is a JSCalendar entry, an `Event` or a `Task` with a `uid`, is the entry, what it recurs by among it; any other record is an event made of its key, its label, its time, and its `end`. A dataset holds no `views`, `view`, or `firstDayOfWeek`: they are the calendar's. The free text of a series looks in what a record is called by default, where a calendar dataset's looked in an entry's description too: a definition's `search` names both. A recurring entry is one record of a timeline, at the time it first starts.

  `@zoobzio/vue`: the timeline block's `draw` takes a `limit`, how many records a batch reads, as a dataset no longer names one.

  `@zoobzio/nuxt` builds a file of an app's `datasets/` by its kind, and loads each dataset into one dataset service whatever reads it, so an explorer and a browser block over one directory, or a calendar and a timeline block over one series, fetch its file once and search one index. `seriesDatasets`, `recordsDatasets`, and `directoryDatasets` name the app's datasets, where `calendarDatasets`, `timelineDatasets`, `tableDatasets`, and `explorerDatasets` did, and `SeriesDatasetName`, `RecordsDatasetName`, and `DirectoryDatasetName` are their types. `defineCalendarBlock` and `defineTimelineBlock` take the app's series, `defineTableBlock` its records datasets, and `defineExplorerBlock` and `defineBrowserBlock` its directories.

- [`4dbe6cd`](https://github.com/zoobzio/foundation/commit/4dbe6cdd1fc969b0c7a3ca00cf819c615a4d06a0) Thanks [@zoobzio](https://github.com/zoobzio)! - Timeline datasets, and a timeline block over one: a feed a visitor searches and reads on through on a site built ahead, with no API behind it.

  `@zoobzio/timeline` adds `defineTimelineDataset`, `buildTimelineDataset`, and `openTimelineDataset`. A dataset is how an app has its records, a `load`, the properties they are read by, and how a search reads them: the words the free text is looked for in, a record's name by default, and the fields of the query. Building one runs the load, puts the records in the order the timeline runs, and indexes them through `@zoobzio/dataset` into a bundle of plain JSON; opening a bundle gives the config and the actions of a `TimelineService` whose fetch is answered from it a batch at a time, the cursor how many records came before. One open dataset serves any number of timelines.

  `@zoobzio/dataset` is new: what every kind of dataset has in common, between `@zoobzio/search` and a `@zoobzio/query`. A `Field` is a field of the index with the `label` a query calls it by and the `values` its value stage suggests, and `Searching` the part of a definition that names the words, the stop words, and the fields. `buildDataset(records, definition, options)` builds what every bundle holds, its kind, version, and stamp, what the query calls each field, and the index; `openDataset(bundle, options)` checks the kind and the version, opens the index, and answers with the query's fields, literals, and `searchable` over it. `@zoobzio/calendar` builds and opens its dataset through it, with no change to what it takes or builds, and depends on it in place of `@zoobzio/search`.

  `@zoobzio/vue` adds the `timeline` renderer, `block-timeline.vue`: `{ dataset, heading, clauses }` under the settings `group` and `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no records. `useBlockTimeline` is the same over a consumer's own component.

  `@zoobzio/nuxt` builds a timeline dataset as it does a calendar's, by what a file of `datasets/` defines. `defineTimelineBlock` defines the adapter of a timeline block over them, `BlockTimeline` opens the dataset a block names, and `loadTimelineDataset` and `timelineDatasets` read them outside a block.

- Updated dependencies [[`da7c767`](https://github.com/zoobzio/foundation/commit/da7c767c3bbed46ea75f950926b37c5ca1722378), [`a2c1777`](https://github.com/zoobzio/foundation/commit/a2c177703cc46e57a55276118b957f6d8e8a1281), [`0bfc9bf`](https://github.com/zoobzio/foundation/commit/0bfc9bfe4116acfddbc24d7c5b92941704572589), [`25025bd`](https://github.com/zoobzio/foundation/commit/25025bd32d964b79472e7ed8b7092e584ec36785), [`8d6454f`](https://github.com/zoobzio/foundation/commit/8d6454f1085b879d88dea5c492fc0e9755e674d3), [`3418a1e`](https://github.com/zoobzio/foundation/commit/3418a1e4bcc62d314b2911e63bdce39dab65b3ec), [`4dbe6cd`](https://github.com/zoobzio/foundation/commit/4dbe6cdd1fc969b0c7a3ca00cf819c615a4d06a0)]:
  - @zoobzio/dataset@0.1.18
  - @zoobzio/kit@0.1.18
  - @zoobzio/query@0.1.18
  - @zoobzio/sync@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.17
  - @zoobzio/query@0.1.17
  - @zoobzio/sync@0.1.17

## 0.1.16

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.16
  - @zoobzio/query@0.1.16
  - @zoobzio/sync@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.15
  - @zoobzio/query@0.1.15
  - @zoobzio/sync@0.1.15

## 0.1.14

### Patch Changes

- Updated dependencies [[`f290b36`](https://github.com/zoobzio/foundation/commit/f290b364a80242ceefd266f6d97254322eac4fdf)]:
  - @zoobzio/kit@0.1.14
  - @zoobzio/query@0.1.14
  - @zoobzio/sync@0.1.14

## 0.1.13

### Patch Changes

- [`48bf6a7`](https://github.com/zoobzio/foundation/commit/48bf6a7597b23cf7d12f352aa7309d00e4d998e1) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/timeline` is a new headless service: records in the order of their time, the latest first, as a commit history or an activity feed reads. A record is the consumer's own; the config names the properties that hold its `key`, its time (`at`), and its `label`. The fetch is handed `{ cursor, limit, query, filters }` and answers a batch with the cursor of the one after it: `init` and `fetch` read from the first, and `loadMore` adds the next to the records held, `appending` while it is out, dropped where the records were fetched anew in the meantime. `groups` is the records under the day, the month, or the year each falls on in the config's zone. With it come the query over the config's fields, `snapshot` and `restore` for saved views, the selection, and, where the wiring names a `refresh`, a sync whose refresh is laid into the records held by key, so a timeline kept alive grows at the top and keeps what was loaded further down.

  The Vue `timeline.vue` renders one: the search and the refresh over a list of groups, each a heading over its records, a card per record with a button that selects it and its time, and the button that loads the next batch. The `record` slot draws a consumer's own card; `recordPrepend`, `recordLabel`, `recordTime`, and `recordAppend` fill the default one. `useTimeline` is its view model, `defineTimeline` its definition. The Nuxt layer adds `createTimeline` and `accessTimeline`, the `timeline:*` hooks, `TIMELINE_VIEW_SCHEMA` and `TimelineView` for saved views, and the wrapped `Timeline`, in the visitor's locale from the new `timeline.*` messages of the prose contract.

- Updated dependencies [[`d37dab6`](https://github.com/zoobzio/foundation/commit/d37dab630a8df85e577b0fcb34ce3412aea40ea0), [`26dc3e5`](https://github.com/zoobzio/foundation/commit/26dc3e5ce4ac8ddaff69d7d365a72f7dada65d1f)]:
  - @zoobzio/kit@0.1.13
  - @zoobzio/sync@0.1.13
  - @zoobzio/query@0.1.13
