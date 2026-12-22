# @zoobzio/explorer

## 0.1.19

### Patch Changes

- [`64cd1cd`](https://github.com/zoobzio/foundation/commit/64cd1cd6f83b5df5f11b3012a3c977d7c030b265) Thanks [@zoobzio](https://github.com/zoobzio)! - A directory dataset names the property that holds where a file leads, `link`, and an explorer draws the name of a file that has one as a link, beside the file's actions. The explorer takes a `link` function in its config, which the dataset fills, and a file's node carries what it answers as `link`, as a folder's does: the tree's `link` part draws it, which the Nuxt layer renders through NuxtLink.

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

- [`0bfc9bf`](https://github.com/zoobzio/foundation/commit/0bfc9bfe4116acfddbc24d7c5b92941704572589) Thanks [@zoobzio](https://github.com/zoobzio)! - Explorer datasets, and an explorer block over one: a folder tree a visitor opens, searches, and sorts on a site built ahead, with no API behind it.

  `@zoobzio/explorer` adds `defineExplorerDataset`, `buildExplorerDataset`, and `openExplorerDataset`. A dataset is how an app has its files, a `load`, the `path` that says the folder each is in, the `fileKey` a file is told by, and its `columns` as plain data. Building one runs the load and indexes the files through `@zoobzio/dataset` into a bundle of plain JSON: the tree is the dataset's `path`, a `path` field of the index, and each column that is filtered on or sorted by is a field of it, compared by the matcher of its `type`, `EXPLORER_DATASET_MATCHES`. Opening a bundle gives the config and the actions of an `ExplorerService` whose fetch is answered from it, a branch at a time: the files in the folder that the free text and the filters leave, in the order the sort gives, and the folders right under it, each with the `count` of the files found in it and under it. Under a search a branch lists its own matches and the folders that lead to one. A folder is shown by its key, or by the `label` the dataset's `folders` give it, the folders are in the order of their labels, and a search does not look in a folder's name. One open dataset serves any number of explorers.

  The explorer's config takes `initialClauses`, the clauses its query starts from, as a table's and a timeline's do: `createExplorerState(config)` starts the container from them.

  `@zoobzio/dataset` hands on `pathOf` and `trailOf`, the index's, so a service writes the path it asks a branch by.

  `@zoobzio/vue` adds the `explorer` renderer, `block-explorer.vue`: `{ dataset, heading, clauses }` under the setting `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no files. `useBlockExplorer` is the same over a consumer's own component.

  `@zoobzio/nuxt` builds an explorer dataset as it does a calendar's, a timeline's, and a table's, by what a file of `datasets/` defines. `defineExplorerBlock` defines the adapter of an explorer block over them, `BlockExplorer` opens the dataset a block names, and `loadExplorerDataset` and `explorerDatasets` read them outside a block.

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

- [`f290b36`](https://github.com/zoobzio/foundation/commit/f290b364a80242ceefd266f6d97254322eac4fdf) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/explorer` is a new headless service: a folder tree shown in one view, a branch at a time. Where the browser stands in one folder and walks a trail, the explorer holds every open folder at once: `expand`, `collapse`, `toggle`, and `reveal` open and close folders in place, and `nodes` is the tree a view renders. Its `fetch` is the browser's, shape for shape (`{ path, sortField, sortDirection, query, filters }` in, `{ folders, files, since? }` out), asked once per branch, so one backend answers both. A folder is named by its id, its trail (`explorerId`, `explorerPath`), since one folder key may recur under several parents. Several branches load at once, each kept apart from the others; a branch is fetched as it comes into view, and a sort, a search, or `fetch` asks every branch in view again. The search holds across the tree. With a `refresh` the explorer has a sync that polls each branch in view with that branch's own mark. `snapshot` and `restore` carry the open folders beside the sort and the search.

  `@zoobzio/kit` adds `makeKeyedLoader`, the loader of a service that holds one result per key: `fetch`, `refresh`, and `drop` by key, with the promises `makeLoader` keeps for one result kept for each, and `pending`, the keys a fetch is out for.

  The Vue `explorer.vue` renders one over `tree.vue`: the browser's toolbar, then the tree, each row a toggle, a checkbox where the service is selectable, the label, a cell per column, and the actions of its kind. It emits `select` for the node a visitor activates, beside the service's `updated`, `toggled`, and `filtered`. `defineExplorer` is its definition. The tree's `item` part now takes `data-*` attributes. The Nuxt layer adds `createExplorer` and `accessExplorer`, the `explorer:*` hooks, the wrapped `Explorer` with the layer's icons and text, `EXPLORER_VIEW_SCHEMA` and `ExplorerView` for saved views, and the `explorer.*` messages in `@zoobzio/prose`.

- Updated dependencies [[`f290b36`](https://github.com/zoobzio/foundation/commit/f290b364a80242ceefd266f6d97254322eac4fdf)]:
  - @zoobzio/kit@0.1.14
  - @zoobzio/query@0.1.14
  - @zoobzio/sync@0.1.14
