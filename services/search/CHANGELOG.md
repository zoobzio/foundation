# @zoobzio/search

## 0.1.19

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.19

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

- [`25025bd`](https://github.com/zoobzio/foundation/commit/25025bd32d964b79472e7ed8b7092e584ec36785) Thanks [@zoobzio](https://github.com/zoobzio)! - A `datetime` matcher: a field of moments, filtered by day and sorted by the instant.

  `@zoobzio/search` adds `datetime` beside `text`, `number`, and `date`. A `date` field holds the day of each value and nothing of its time, so a sort by one orders by the day alone, and records of one day by their place. A `datetime` field takes a `date` field's operators, `on`, `before`, and `after`, and compares days as it does, and holds the time of each value beside its day: an instant as it reads in the index's zone, with its offset there, a local date-time as it is, and a day as itself. Its values are held in the order of their instants, a local time read in the zone and a day as the start of it, so a sort by the field orders by the instant, the hour a clock is set back by included. `timeIn(value, zone)` is the time a value is held as. The form of an index is as it was: one built before is read as before.

  `@zoobzio/dataset` suggests days for a `datetime` field's value stage, through the query's `dateValues`, as it does for a `date` field's.

- [`8d6454f`](https://github.com/zoobzio/foundation/commit/8d6454f1085b879d88dea5c492fc0e9755e674d3) Thanks [@zoobzio](https://github.com/zoobzio)! - A `path` matcher: records in folders, searched a branch of the tree at a time.

  `@zoobzio/search` adds `path` beside `text`, `number`, `date`, and `datetime`. A `path` field's `read` gives the one place a record is in: its folders from the root down, as a list or written, `media/logos`. Its operators are `in`, the records in a folder itself, and `under`, the default, those in it or in any folder below it; folders are compared whole and to the letter, and a path filter passes with the text and the other filters as any does. The field holds each folder that has a record once, in the order a tree is walked, so a sort by it orders records so. `branch(key, path, records)` of an open index cuts one branch of the tree from what a search found: the records in the folder itself, and the folders right under it that the rest are in or under, each with its `key`, its `path`, and a `count`. It searches nothing, so a tree asks one search and cuts every branch it shows from that answer. `pathOf` writes a path and `trailOf` reads its folders back. The form of an index is as it was: one built before is read as before.

  `@zoobzio/dataset` adds `path` to `Searching`: where each record of a dataset is in a tree, indexed under `DATASET_PATH` as a field of the `path` matcher. With a `label` it is a field of the query, suggesting the folders held; without one the index holds the tree for the service to ask, and the query offers nothing of it.

- Updated dependencies []:
  - @zoobzio/kit@0.1.18
