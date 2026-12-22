# @zoobzio/calendar

## 0.1.19

### Patch Changes

- [`686455e`](https://github.com/zoobzio/foundation/commit/686455eaaf2aeda00833ccd3bd58983d35468083) Thanks [@zoobzio](https://github.com/zoobzio)! - A series dataset names the property that holds where a record leads, `link`, and a calendar and a timeline draw what has one as a link: an occurrence on a calendar, a record's name on a timeline. Both take a `link` function in their config, which the dataset fills, and a `link` passthrough part, which the Nuxt layer renders through NuxtLink.

- Updated dependencies [[`64cd1cd`](https://github.com/zoobzio/foundation/commit/64cd1cd6f83b5df5f11b3012a3c977d7c030b265), [`686455e`](https://github.com/zoobzio/foundation/commit/686455eaaf2aeda00833ccd3bd58983d35468083)]:
  - @zoobzio/dataset@0.1.19
  - @zoobzio/kit@0.1.19
  - @zoobzio/time@0.1.19
  - @zoobzio/query@0.1.19
  - @zoobzio/sync@0.1.19

## 0.1.18

### Patch Changes

- [`6edd7c2`](https://github.com/zoobzio/foundation/commit/6edd7c221ad882c4295bfb831493d24dea921044) Thanks [@zoobzio](https://github.com/zoobzio)! - Calendar datasets, and a calendar block over one: a calendar a visitor searches and moves through on a site built ahead, with no API behind it.

  `@zoobzio/search` is new: the search the services share where there is no backend to ask. `buildIndex(records, definition)` indexes records as an app is built, the words of each the free text is looked for in and the fields a filter names, each with a `read` off a record and a matcher, `text`, `number`, or `date`, that gives its operators their meaning. The index is plain JSON. `openIndex(index)` answers `search({ text, filters })` with the places of the records found: the text through an index of terms, MiniSearch's, where a term matches the words it begins and a long one the words it nearly spells, with the stop words of the definition (English's, for an English locale) left out of the index and of what is asked, and each filter through the records held under each value, so a search costs what it finds and not what the index holds. The places come in the records' own order, by `rank`, or sorted by one field or several, each as its matcher orders values. `minisearch` is its one dependency beside Temporal.

  `@zoobzio/calendar` adds `defineCalendarDataset`, `buildCalendarDataset`, and `openCalendarDataset`. A dataset is how an app has its entries, a `load` and the calendar's reader, and how a search reads them: the words the free text is looked for in, and the fields of the query, each as `@zoobzio/search` defines a field. Building one runs the load and indexes the entries into a bundle of plain JSON; opening a bundle gives the config and the actions of a `CalendarService` whose fetch is answered from it, the query's draft, panels, suggestions, and saved views as they are over a backend. One open dataset serves any number of calendars.

  `@zoobzio/vue` adds the `calendar` renderer, `block-calendar.vue`: `{ dataset, heading, clauses }` under the settings `view` and `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no entries and a page built ahead draws it as pending. Each block has a calendar and a container of its own. `useBlockCalendar` is the same over a consumer's own component.

  `@zoobzio/nuxt` adds the `datasets` module: every file of an app's `datasets/` folder (`datasets.dir` in the Nuxt config names another) defines a dataset, built as the app is and served at `/_datasets/<name>.<hash>.json`, with `#datasets` naming the ones the app was built with. `defineCalendarBlock` defines the adapter of a calendar block over them, `BlockCalendar` opens the dataset a block names, and `loadCalendarDataset` and `calendarDatasets` read them outside a block. `jiti` and `zod` are dependencies of the layer.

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
  - @zoobzio/time@0.1.18
  - @zoobzio/query@0.1.18
  - @zoobzio/sync@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.17
  - @zoobzio/time@0.1.17
  - @zoobzio/query@0.1.17
  - @zoobzio/sync@0.1.17

## 0.1.16

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.16
  - @zoobzio/time@0.1.16
  - @zoobzio/query@0.1.16
  - @zoobzio/sync@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.15
  - @zoobzio/time@0.1.15
  - @zoobzio/query@0.1.15
  - @zoobzio/sync@0.1.15

## 0.1.14

### Patch Changes

- Updated dependencies [[`f290b36`](https://github.com/zoobzio/foundation/commit/f290b364a80242ceefd266f6d97254322eac4fdf)]:
  - @zoobzio/kit@0.1.14
  - @zoobzio/query@0.1.14
  - @zoobzio/sync@0.1.14
  - @zoobzio/time@0.1.14

## 0.1.13

### Patch Changes

- [`d37dab6`](https://github.com/zoobzio/foundation/commit/d37dab630a8df85e577b0fcb34ce3412aea40ea0) Thanks [@zoobzio](https://github.com/zoobzio)! - The order between a service's fetches and its sync's refreshes lives in the kit. `makeLoader(state, actions)` is the loader a table, a browser, and a calendar each wrote for themselves: `init`, `fetch`, the quiet `refresh` a sync polls, and `load`, with the types `LoaderState`, `LoaderActions<P, R>`, `Loader<R>`, and `Refreshed<R>`. The calendar behaves as before.

  Fixed: a table's or a browser's fetch that settles after a later one began is dropped, as a calendar's already was. Before, the slower response of two landed last, whichever was asked for last, and the first to settle cleared `loading` while the other was still out. A dropped fetch lands nothing and emits no `updated`; its rejection still reaches its caller. A refresh that comes back after a fetch began and failed is dropped too.

- [`26dc3e5`](https://github.com/zoobzio/foundation/commit/26dc3e5ce4ac8ddaff69d7d365a72f7dada65d1f) Thanks [@zoobzio](https://github.com/zoobzio)! - A table, a browser, and a calendar keep themselves up to date. `@zoobzio/sync` is a new headless service: the interval a visitor sets, the mark of the last sync (`since`), and the loop that polls for what changed since, while a view watches. A service whose wiring names a `refresh` has one as `service.sync`, over its own container, which gains `interval`, `since`, and `syncing`. The refresh is handed the fetch's params and `since`, and answers nothing (unchanged), `true` (fetch again), or what the fetch would as it now stands; a table's or a browser's result may name its own `since`. The Vue table, browser, and calendar render the refresh as the trigger of a menu, the `syncMenu` part, where the service has a sync: refresh now, or the interval to keep alive on. `createTable`, `createBrowser`, and `createCalendar` take `refresh`, and `accessBrowser` a third argument, the config whose `sync` sets the interval the browser starts on. Without a `refresh` the button fetches as before.

  Breaking: every `Snapshot` carries `interval`, the sync's, so a saved view keeps the pace it was saved with, and `restore` sets it. `TABLE_VIEW_SCHEMA`, `BROWSER_VIEW_SCHEMA`, and `CALENDAR_VIEW_SCHEMA` read it, off where a stored view names none; an app with a view schema of its own adds the member.

- [`8d33940`](https://github.com/zoobzio/foundation/commit/8d339402d55c8f1c2b722c616ebd2c1dc1f5ccce) Thanks [@zoobzio](https://github.com/zoobzio)! - The time a calendar reads lives in a package of its own. `@zoobzio/time` is new: JSCalendar 2.0 as types (`JSCalendar`), the patch its entries change by (`patch`, `merge`, `overrides`, `overlaps`, `copy`), the recurrence they expand into over a range (`expand`, `recurs`, `ruleOf`, `instanceOf`, `keyOf`, with `Range`, `Occurrence`, and `Found`), the scoped edits a command makes (`createEntry`, `updateEntry`, `removeEntry`, with `Scope`, `Edit`, and `Editing`), the days (`dayOf`, `day`, `weekStart`, with `Day`), and the zone arithmetic under them all (`zoned`, `local`, `utc`, `normal`, `shift`, `stamp`), on Temporal and rrule-temporal. It holds no state and knows no view. The calendar is built on it and behaves as before; `JSCalendar`, `Occurrence`, `Range`, `Day`, and `Scope` are still exported from `@zoobzio/calendar`.

  Breaking: `CALENDAR_DEFAULT_SCALE`, `CALENDAR_FREQUENCIES`, `CALENDAR_SKIPS`, `CALENDAR_NO_DURATION`, `CALENDAR_OVERRIDE_FIXED`, and `CALENDAR_OVERRIDE_CLOSED` are no longer exported from `@zoobzio/calendar`: they are `@zoobzio/time`'s, as `TIME_*`.

- Updated dependencies [[`d37dab6`](https://github.com/zoobzio/foundation/commit/d37dab630a8df85e577b0fcb34ce3412aea40ea0), [`26dc3e5`](https://github.com/zoobzio/foundation/commit/26dc3e5ce4ac8ddaff69d7d365a72f7dada65d1f), [`8d33940`](https://github.com/zoobzio/foundation/commit/8d339402d55c8f1c2b722c616ebd2c1dc1f5ccce)]:
  - @zoobzio/kit@0.1.13
  - @zoobzio/sync@0.1.13
  - @zoobzio/time@0.1.13
  - @zoobzio/query@0.1.13

## 0.1.12

### Patch Changes

- [`3494a66`](https://github.com/zoobzio/foundation/commit/3494a669729827097a9e222763f62f873e19c995) Thanks [@zoobzio](https://github.com/zoobzio)! - The calendar searches and saves views. Its config declares the `fields` (and `literals`, `initialClauses`) of a query the service holds as `query`; a change to the clauses refetches the range and emits `filtered`. `snapshot()` and `restore()` hold `{ view, clauses }`, so the views sit over a calendar as over a table, through `CALENDAR_VIEW_SCHEMA`. Breaking: `fetch` is handed `{ range, query, filters }` where it was handed the range. The Vue calendar renders the search in its toolbar where the service is `searchable`, and the Nuxt layer dresses it and relays `calendar:filtered` and `calendar:restored`.

- Updated dependencies [[`86c4cd2`](https://github.com/zoobzio/foundation/commit/86c4cd25d1ae20e20f7f7d91c2da607a241da05b)]:
  - @zoobzio/query@0.1.12
  - @zoobzio/kit@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies [[`a365fe4`](https://github.com/zoobzio/foundation/commit/a365fe4a423c09e6ec11aaaaea1cd46fa0c8e7c6)]:
  - @zoobzio/kit@0.1.11

## 0.1.10

### Patch Changes

- [`90104a6`](https://github.com/zoobzio/foundation/commit/90104a693b6b06ee5ba99edec470dbf617c523c7) Thanks [@zoobzio](https://github.com/zoobzio)! - A calendar. `@zoobzio/calendar` is a new headless service over JSCalendar 2.0 entries (draft-ietf-calext-jscalendarbis-22), events and tasks as plain JSON, exported as types under `JSCalendar`. It owns the view (`month`, `week`, `day`, `agenda`), the date, the range they span, the entries the range loaded, and the occurrences they recur into: a rule expands through rrule-temporal, overrides add, change and exclude occurrences, a wall-clock time holds across a clock change, and each occurrence is a JSCalendar object of its own. `fetch(range)` loads through the reader; `create`, `update(key, patch, scope)` and `remove(key, scope)` change an entry, one occurrence (`one`, into `recurrenceOverrides`), or an occurrence and every later one (`following`, the entry cut in two with `relatedTo` between them), and persist through `save`, which puts the entries back when it rejects. It emits `navigated`, `loaded`, `changed`, and `selected`. The vue `calendar.vue` renders it (`defineCalendar`, the `Calendar*` types, `useCalendar`, the `f-data-calendar-*` classes): a toolbar built from the service as the editor's is, one tool per command in groups inside reka's toolbar (`today`, `prev`, `next`, then a toggle per view), with the `tool` part, the `tool`, `toolPrepend`, `toolLabel`, and `toolAppend` slots per tool, and `toolbarPrepend` and `toolbarAppend` for a consumer's own controls, over a table of the view's days, or the agenda's list, each day with the occurrences that touch it. The nuxt layer adds `createCalendar`, `accessCalendar`, the `calendar:*` hooks, and a wrapper that names each tool in the visitor's locale and draws `prev` and `next` as icons by the tool's key (`CALENDAR_TOOL_ICONS`, `CALENDAR_TOOL_TEXT`), with the rest of its text in the visitor's locale (`calendar.today`, `calendar.previous`, `calendar.next`, `calendar.month`, `calendar.week`, `calendar.day`, `calendar.agenda`, `calendar.untitled`, `calendar.empty`, new in the prose contract).

- Updated dependencies []:
  - @zoobzio/kit@0.1.10
