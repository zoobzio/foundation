---
"@zoobzio/search": patch
"@zoobzio/dataset": patch
"@zoobzio/table": patch
"@zoobzio/timeline": patch
"@zoobzio/calendar": patch
"@zoobzio/explorer": patch
"@zoobzio/nuxt": patch
---

Search and the dataset are services. `SearchService` reads records into an index as they are added, wherever it runs, and building ahead is its consumer's choice.

`@zoobzio/search` adds `SearchService` and `createSearchState`, in the form of every service: an id, a config (`timeZone`, `locale`, `stopWords`), a state container (`size`, `revision`), and its wiring, how a record is read: its `key`, its `text`, and its `fields`. `load`, `add`, and `remove` change the records it holds, each known by its key, a count where the wiring names none; `search` answers with keys, and keeps what it found until another is asked or the records change; `branch` takes and gives keys. `snapshot` is what it holds as plain JSON and `restore` holds what one held, so an index built ahead is a snapshot, and a search restored from one reads no record. `buildIndex` and `openIndex` are those two ends, and `openIndex` answers with the service; `searchOf` makes one of a definition. A snapshot holds its `keys`, its `timeZone`, and its `locale`, so `SEARCH_VERSION` is 2. It emits `changed`.

The dataset is a service too: `DatasetService` owns one built dataset in a browser, and the services that read one share what they each wrote for themselves.

`@zoobzio/dataset` adds `DatasetService` and `createDatasetState`, in the form of every service: an id, a config (the `kind` and the `version` it reads), a state container (`loading`, `initialized`, `built`, `error`), and its wiring, the `fetch` that answers with the bundle. `init` loads the bundle once for every service over it; it holds a search restored from the bundle's index, and `search` answers as that does; `read` is the records at the places found, and `branch` a branch of the dataset's tree cut from them. It emits `loaded` and `failed`. `openDataset(source, config)` takes a bundle or a loaded dataset service and answers with `{ dataset, bundle, index, query }`; it no longer takes a `timeZone`. `columnsOf` reads the columns of a service into the fields and the words of a search, by `DATASET_MATCHES`.

A bundle now holds its `records` and its service's `config` itself: `buildDataset` takes the records' `config` among its options. The form of every kind changed with it, so each kind's version is 2, and a bundle built before is not read: a build writes its datasets anew.

`@zoobzio/table`, `@zoobzio/timeline`, `@zoobzio/calendar`, and `@zoobzio/explorer` read their datasets through it. `openTableDataset`, `openTimelineDataset`, `openCalendarDataset`, and `openExplorerDataset` take the bundle, as before, or the dataset service an app loaded it into, and what they answer with names the `dataset` beside the bundle. A calendar's bundle holds its entries as `records`, where it held them as `entries`. `TABLE_DATASET_MATCHES` and `EXPLORER_DATASET_MATCHES` are `DATASET_MATCHES`.

`@zoobzio/nuxt` loads each dataset of an app into a `DatasetService` of its own, once, and opens the service of its kind over it.
