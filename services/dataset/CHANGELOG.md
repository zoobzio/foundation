# @zoobzio/dataset

## 0.1.19

### Patch Changes

- [`64cd1cd`](https://github.com/zoobzio/foundation/commit/64cd1cd6f83b5df5f11b3012a3c977d7c030b265) Thanks [@zoobzio](https://github.com/zoobzio)! - A directory dataset names the property that holds where a file leads, `link`, and an explorer draws the name of a file that has one as a link, beside the file's actions. The explorer takes a `link` function in its config, which the dataset fills, and a file's node carries what it answers as `link`, as a folder's does: the tree's `link` part draws it, which the Nuxt layer renders through NuxtLink.

- [`686455e`](https://github.com/zoobzio/foundation/commit/686455eaaf2aeda00833ccd3bd58983d35468083) Thanks [@zoobzio](https://github.com/zoobzio)! - A series dataset names the property that holds where a record leads, `link`, and a calendar and a timeline draw what has one as a link: an occurrence on a calendar, a record's name on a timeline. Both take a `link` function in their config, which the dataset fills, and a `link` passthrough part, which the Nuxt layer renders through NuxtLink.

- Updated dependencies []:
  - @zoobzio/kit@0.1.19
  - @zoobzio/search@0.1.19
  - @zoobzio/query@0.1.19

## 0.1.18

### Patch Changes

- [`da7c767`](https://github.com/zoobzio/foundation/commit/da7c767c3bbed46ea75f950926b37c5ca1722378) Thanks [@zoobzio](https://github.com/zoobzio)! - A browser's search goes with it into the folder a visitor opens, and a browser reads a dataset.

  `@zoobzio/browser`: `open` and `navigate` no longer drop the search. The clauses and the draft stand as the trail moves, the one fetch of the move is handed them beside the new `path`, and no `filtered` is emitted by a move. The selection is still dropped. A fetch that matched the current folder alone answers each folder a visitor opens by the same search; one that should start a folder clean clears the query on `navigated`. The config takes `initialClauses`, and `createBrowserState(config)` starts the query from them.

  It adds `openBrowserDataset`, over a directory dataset of `@zoobzio/dataset`, the one an explorer reads: a fetch answered a folder at a time, the files the search leaves in the folder and the folders under it that lead to one, each with the `count` found in it and under it, in the order of their labels.

  `@zoobzio/dataset` adds `treeOf` and `foldersAt`: the tree of a dataset read a branch at a time, with the columns as its search has them, which the explorer and the browser both answer their fetch from.

  `@zoobzio/vue` adds the `browser` block: `block-browser.vue`, `useBlockBrowser`, `BLOCK_BROWSER_DRAW`, and its schema. `@zoobzio/nuxt` adds `loadBrowserDataset`, `defineBrowserBlock`, and the `BlockBrowser` wrapper that loads the dataset a block names.

- [`a2c1777`](https://github.com/zoobzio/foundation/commit/a2c177703cc46e57a55276118b957f6d8e8a1281) Thanks [@zoobzio](https://github.com/zoobzio)! - Search and the dataset are services. `SearchService` reads records into an index as they are added, wherever it runs, and building ahead is its consumer's choice.

  `@zoobzio/search` adds `SearchService` and `createSearchState`, in the form of every service: an id, a config (`timeZone`, `locale`, `stopWords`), a state container (`size`, `revision`), and its wiring, how a record is read: its `key`, its `text`, and its `fields`. `load`, `add`, and `remove` change the records it holds, each known by its key, a count where the wiring names none; `search` answers with keys, and keeps what it found until another is asked or the records change; `branch` takes and gives keys. `snapshot` is what it holds as plain JSON and `restore` holds what one held, so an index built ahead is a snapshot, and a search restored from one reads no record. `buildIndex` and `openIndex` are those two ends, and `openIndex` answers with the service; `searchOf` makes one of a definition. A snapshot holds its `keys`, its `timeZone`, and its `locale`, so `SEARCH_VERSION` is 2. It emits `changed`.

  The dataset is a service too: `DatasetService` owns one built dataset in a browser, and the services that read one share what they each wrote for themselves.

  `@zoobzio/dataset` adds `DatasetService` and `createDatasetState`, in the form of every service: an id, a config (the `kind` and the `version` it reads), a state container (`loading`, `initialized`, `built`, `error`), and its wiring, the `fetch` that answers with the bundle. `init` loads the bundle once for every service over it; it holds a search restored from the bundle's index, and `search` answers as that does; `read` is the records at the places found, and `branch` a branch of the dataset's tree cut from them. It emits `loaded` and `failed`. `openDataset(source, config)` takes a bundle or a loaded dataset service and answers with `{ dataset, bundle, index, query }`; it no longer takes a `timeZone`. `columnsOf` reads the columns of a service into the fields and the words of a search, by `DATASET_MATCHES`.

  A bundle now holds its `records` and its service's `config` itself: `buildDataset` takes the records' `config` among its options. The form of every kind changed with it, so each kind's version is 2, and a bundle built before is not read: a build writes its datasets anew.

  `@zoobzio/table`, `@zoobzio/timeline`, `@zoobzio/calendar`, and `@zoobzio/explorer` read their datasets through it. `openTableDataset`, `openTimelineDataset`, `openCalendarDataset`, and `openExplorerDataset` take the bundle, as before, or the dataset service an app loaded it into, and what they answer with names the `dataset` beside the bundle. A calendar's bundle holds its entries as `records`, where it held them as `entries`. `TABLE_DATASET_MATCHES` and `EXPLORER_DATASET_MATCHES` are `DATASET_MATCHES`.

  `@zoobzio/nuxt` loads each dataset of an app into a `DatasetService` of its own, once, and opens the service of its kind over it.

- [`0bfc9bf`](https://github.com/zoobzio/foundation/commit/0bfc9bfe4116acfddbc24d7c5b92941704572589) Thanks [@zoobzio](https://github.com/zoobzio)! - Explorer datasets, and an explorer block over one: a folder tree a visitor opens, searches, and sorts on a site built ahead, with no API behind it.

  `@zoobzio/explorer` adds `defineExplorerDataset`, `buildExplorerDataset`, and `openExplorerDataset`. A dataset is how an app has its files, a `load`, the `path` that says the folder each is in, the `fileKey` a file is told by, and its `columns` as plain data. Building one runs the load and indexes the files through `@zoobzio/dataset` into a bundle of plain JSON: the tree is the dataset's `path`, a `path` field of the index, and each column that is filtered on or sorted by is a field of it, compared by the matcher of its `type`, `EXPLORER_DATASET_MATCHES`. Opening a bundle gives the config and the actions of an `ExplorerService` whose fetch is answered from it, a branch at a time: the files in the folder that the free text and the filters leave, in the order the sort gives, and the folders right under it, each with the `count` of the files found in it and under it. Under a search a branch lists its own matches and the folders that lead to one. A folder is shown by its key, or by the `label` the dataset's `folders` give it, the folders are in the order of their labels, and a search does not look in a folder's name. One open dataset serves any number of explorers.

  The explorer's config takes `initialClauses`, the clauses its query starts from, as a table's and a timeline's do: `createExplorerState(config)` starts the container from them.

  `@zoobzio/dataset` hands on `pathOf` and `trailOf`, the index's, so a service writes the path it asks a branch by.

  `@zoobzio/vue` adds the `explorer` renderer, `block-explorer.vue`: `{ dataset, heading, clauses }` under the setting `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no files. `useBlockExplorer` is the same over a consumer's own component.

  `@zoobzio/nuxt` builds an explorer dataset as it does a calendar's, a timeline's, and a table's, by what a file of `datasets/` defines. `defineExplorerBlock` defines the adapter of an explorer block over them, `BlockExplorer` opens the dataset a block names, and `loadExplorerDataset` and `explorerDatasets` read them outside a block.

- [`25025bd`](https://github.com/zoobzio/foundation/commit/25025bd32d964b79472e7ed8b7092e584ec36785) Thanks [@zoobzio](https://github.com/zoobzio)! - A `datetime` matcher: a field of moments, filtered by day and sorted by the instant.

  `@zoobzio/search` adds `datetime` beside `text`, `number`, and `date`. A `date` field holds the day of each value and nothing of its time, so a sort by one orders by the day alone, and records of one day by their place. A `datetime` field takes a `date` field's operators, `on`, `before`, and `after`, and compares days as it does, and holds the time of each value beside its day: an instant as it reads in the index's zone, with its offset there, a local date-time as it is, and a day as itself. Its values are held in the order of their instants, a local time read in the zone and a day as the start of it, so a sort by the field orders by the instant, the hour a clock is set back by included. `timeIn(value, zone)` is the time a value is held as. The form of an index is as it was: one built before is read as before.

  `@zoobzio/dataset` suggests days for a `datetime` field's value stage, through the query's `dateValues`, as it does for a `date` field's.

- [`8d6454f`](https://github.com/zoobzio/foundation/commit/8d6454f1085b879d88dea5c492fc0e9755e674d3) Thanks [@zoobzio](https://github.com/zoobzio)! - A `path` matcher: records in folders, searched a branch of the tree at a time.

  `@zoobzio/search` adds `path` beside `text`, `number`, `date`, and `datetime`. A `path` field's `read` gives the one place a record is in: its folders from the root down, as a list or written, `media/logos`. Its operators are `in`, the records in a folder itself, and `under`, the default, those in it or in any folder below it; folders are compared whole and to the letter, and a path filter passes with the text and the other filters as any does. The field holds each folder that has a record once, in the order a tree is walked, so a sort by it orders records so. `branch(key, path, records)` of an open index cuts one branch of the tree from what a search found: the records in the folder itself, and the folders right under it that the rest are in or under, each with its `key`, its `path`, and a `count`. It searches nothing, so a tree asks one search and cuts every branch it shows from that answer. `pathOf` writes a path and `trailOf` reads its folders back. The form of an index is as it was: one built before is read as before.

  `@zoobzio/dataset` adds `path` to `Searching`: where each record of a dataset is in a tree, indexed under `DATASET_PATH` as a field of the `path` matcher. With a `label` it is a field of the query, suggesting the folders held; without one the index holds the tree for the service to ask, and the query offers nothing of it.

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

- Updated dependencies [[`6edd7c2`](https://github.com/zoobzio/foundation/commit/6edd7c221ad882c4295bfb831493d24dea921044), [`a2c1777`](https://github.com/zoobzio/foundation/commit/a2c177703cc46e57a55276118b957f6d8e8a1281), [`25025bd`](https://github.com/zoobzio/foundation/commit/25025bd32d964b79472e7ed8b7092e584ec36785), [`8d6454f`](https://github.com/zoobzio/foundation/commit/8d6454f1085b879d88dea5c492fc0e9755e674d3)]:
  - @zoobzio/search@0.1.18
  - @zoobzio/kit@0.1.18
  - @zoobzio/query@0.1.18
