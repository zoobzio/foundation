# @zoobzio/table

## 0.1.19

### Patch Changes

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

- [`fdfab50`](https://github.com/zoobzio/foundation/commit/fdfab508573c5ccbed972478da6357fb945a0e82) Thanks [@zoobzio](https://github.com/zoobzio)! - Table datasets, and a table block over one: a table a visitor searches, sorts, and pages on a site built ahead, with no API behind it.

  `@zoobzio/table` adds `defineTableDataset`, `buildTableDataset`, and `openTableDataset`. A dataset is how an app has its rows, a `load`, the `key` a row is told by, and its `columns` as plain data: the `accessorKey` each reads a row by, TanStack Table's sizes and switches, and the `meta` the table reads. Building one runs the load and indexes the rows through `@zoobzio/dataset` into a bundle of plain JSON: each column that is filtered on or sorted by is a field of the index, compared by the matcher of its `type`, `TABLE_DATASET_MATCHES`, so a `datetime` column is filtered by day and sorted by the instant, and a column's `read` gives what the search holds in place of the property. Opening a bundle gives the config and the actions of a `TableService` whose fetch is answered from it: the rows the free text and the filters leave, in the order the `sorting` gives, a page at a time, with the count of all of them. A column the index holds nothing of does not sort. One open dataset serves any number of tables. The service itself is as it was.

  `@zoobzio/vue` adds the `table` renderer, `block-table.vue`: `{ dataset, heading, clauses }` under the settings `pageSize` and `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no rows. `useBlockTable` is the same over a consumer's own component.

  `@zoobzio/nuxt` builds a table dataset as it does a calendar's and a timeline's, by what a file of `datasets/` defines. `defineTableBlock` defines the adapter of a table block over them, `BlockTable` opens the dataset a block names, and `loadTableDataset` and `tableDatasets` read them outside a block.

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

- [`d37dab6`](https://github.com/zoobzio/foundation/commit/d37dab630a8df85e577b0fcb34ce3412aea40ea0) Thanks [@zoobzio](https://github.com/zoobzio)! - The order between a service's fetches and its sync's refreshes lives in the kit. `makeLoader(state, actions)` is the loader a table, a browser, and a calendar each wrote for themselves: `init`, `fetch`, the quiet `refresh` a sync polls, and `load`, with the types `LoaderState`, `LoaderActions<P, R>`, `Loader<R>`, and `Refreshed<R>`. The calendar behaves as before.

  Fixed: a table's or a browser's fetch that settles after a later one began is dropped, as a calendar's already was. Before, the slower response of two landed last, whichever was asked for last, and the first to settle cleared `loading` while the other was still out. A dropped fetch lands nothing and emits no `updated`; its rejection still reaches its caller. A refresh that comes back after a fetch began and failed is dropped too.

- [`26dc3e5`](https://github.com/zoobzio/foundation/commit/26dc3e5ce4ac8ddaff69d7d365a72f7dada65d1f) Thanks [@zoobzio](https://github.com/zoobzio)! - A table, a browser, and a calendar keep themselves up to date. `@zoobzio/sync` is a new headless service: the interval a visitor sets, the mark of the last sync (`since`), and the loop that polls for what changed since, while a view watches. A service whose wiring names a `refresh` has one as `service.sync`, over its own container, which gains `interval`, `since`, and `syncing`. The refresh is handed the fetch's params and `since`, and answers nothing (unchanged), `true` (fetch again), or what the fetch would as it now stands; a table's or a browser's result may name its own `since`. The Vue table, browser, and calendar render the refresh as the trigger of a menu, the `syncMenu` part, where the service has a sync: refresh now, or the interval to keep alive on. `createTable`, `createBrowser`, and `createCalendar` take `refresh`, and `accessBrowser` a third argument, the config whose `sync` sets the interval the browser starts on. Without a `refresh` the button fetches as before.

  Breaking: every `Snapshot` carries `interval`, the sync's, so a saved view keeps the pace it was saved with, and `restore` sets it. `TABLE_VIEW_SCHEMA`, `BROWSER_VIEW_SCHEMA`, and `CALENDAR_VIEW_SCHEMA` read it, off where a stored view names none; an app with a view schema of its own adds the member.

- Updated dependencies [[`d37dab6`](https://github.com/zoobzio/foundation/commit/d37dab630a8df85e577b0fcb34ce3412aea40ea0), [`26dc3e5`](https://github.com/zoobzio/foundation/commit/26dc3e5ce4ac8ddaff69d7d365a72f7dada65d1f)]:
  - @zoobzio/kit@0.1.13
  - @zoobzio/sync@0.1.13
  - @zoobzio/query@0.1.13

## 0.1.12

### Patch Changes

- [`86c4cd2`](https://github.com/zoobzio/foundation/commit/86c4cd25d1ae20e20f7f7d91c2da607a241da05b) Thanks [@zoobzio](https://github.com/zoobzio)! - The query's committed entries are its clauses. Breaking: the `Entry` type is `Clause`, and `entries` is `clauses` on the query service, its state container, and its `changed` event; on the table's and the browser's containers and snapshots; and the table's `initialEntries` config is `initialClauses`. The autocomplete's chip slots are handed `clause` in place of `entry`, and `QueryEntry` is `QueryClause`. `TABLE_VIEW_SCHEMA` and `BROWSER_VIEW_SCHEMA` read a view stored under `entries` as its `clauses`; each is now a preprocess over its object, so an app that extends one extends its `out`.

- [`8e283b8`](https://github.com/zoobzio/foundation/commit/8e283b8f31e515e5a60b7f583ce91e58fa482208) Thanks [@zoobzio](https://github.com/zoobzio)! - The table pins columns. The service registers TanStack's column pinning: the container holds `columnPinning` (`{ start, end }`), `initialState.columnPinning` and a column's `enablePinning` are the table's own, the `pin` permission answers `column.getCanPin()`, and `snapshot()` and `restore()` carry the slice, as `TABLE_VIEW_SCHEMA` does with an empty default, so a view saved before it still reads. Breaking: `State` and `Snapshot` have a `columnPinning` member. The Vue table lays the columns out pinned to the start, unpinned, then pinned to the end, and marks a pinned column's cells with `f-data-table-pinned` and where they stick, for the stylesheet to make sticky; the actions column is always pinned to the end, and the select column to the start once a column is. Each header holds a pin menu (`pt.head.pinMenu`, `pt.head.pinTrigger`, the `pin` slot), and a drag moves a column within its region. The table's `min-width` counts `--f-data-table-start-inset` and `--f-data-table-end-inset`, the widths a stylesheet gives the select and actions columns, so the last column no longer gives its width up to them once the table scrolls. The Nuxt layer dresses the menu with the `pin`, `unpin`, `pin-start`, and `pin-end` icons and the `table.pin`, `table.pinStart`, `table.pinEnd`, and `table.unpin` messages. Its checkbox draws the new `indeterminate` icon in place of `check` while it is neither on nor off, as the select-all of a table or a browser is over some of its rows.

- Updated dependencies [[`86c4cd2`](https://github.com/zoobzio/foundation/commit/86c4cd25d1ae20e20f7f7d91c2da607a241da05b)]:
  - @zoobzio/query@0.1.12
  - @zoobzio/kit@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies [[`a365fe4`](https://github.com/zoobzio/foundation/commit/a365fe4a423c09e6ec11aaaaea1cd46fa0c8e7c6)]:
  - @zoobzio/kit@0.1.11
  - @zoobzio/query@0.1.11

## 0.1.10

### Patch Changes

- [`f3ba642`](https://github.com/zoobzio/foundation/commit/f3ba642458b64fb7b5e175ece3ff8e5fe9f196e7) Thanks [@zoobzio](https://github.com/zoobzio)! - A field's values provider may ask an API, and gives its values a page at a time. `@zoobzio/query` asks a provider once per change of the draft, at the value stage, rather than on every read of `items`, and holds what it gives in a new member of the container, `suggest`: `{ options, status, more }`. A provider gives a list, a page (`{ values, next }`), or a promise of either, and is handed the lookup beside the term: the field `key`, the `op`, an `AbortSignal`, and the `cursor`. `more()` asks for the page after the last while the provider names one, and adds its values to the options. `status` is `loading` for the first page of a term and `extending` for a further one; the options of the term before stay while the next loads on the same field and operator. A draft that moves on aborts the lookup and drops its result. A provider that throws or rejects emits the new `failed` event. `debounced(provider, ms)` wraps a provider so a term typed through asks once. `Provider`, `Page`, `Lookup`, `Suggest`, and `SuggestStatus` are new types; the service gains `suggest` and `more`.

  Breaking for a consumer of `dateValues`: it returns a page, `{ values, next }`, where it returned a list, and `QUERY_DATE_VALUES_LIMIT` is the size of a page where it was a cap. The days no longer stop at 31: an empty term runs back from today with no end, and a year lists all its days. A partial year runs back from the latest day it can start rather than narrowing the last 31 days, so `19` lists from `1999-12-31` where it listed nothing. A year below 1000 reads as itself, `0099-12-31`.

  Breaking for a container built by hand: `State` of the query, the table, and the browser gains `suggest`, which `createQueryState`, `createTableState`, and `createBrowserState` seed.

  The vue `autocomplete.vue` asks for more as the visitor nears the end of a provider's options, by scroll or by key: a sentinel (`f-autocomplete-sentinel`) lies over the last of them, `AUTOCOMPLETE_MORE_LEAD` deep, and is watched while it is on screen. The viewport of the active panel needs a height to bound it, as before; without one the options load until they run off the page. New slots: `loading`, in place of the options while a first page is out and none are held, and `more`, after the options while a further page is out. The content carries `aria-busy` through either, and an item's `aria-setsize` is `-1` while more remain. Fixed: the default `empty` state rendered under the options whenever `empty` was set; it now renders once the panel has none.

  The texts of the autocomplete's panel are named: `AUTOCOMPLETE_EMPTY_TEXT`, `AUTOCOMPLETE_LOADING_TEXT`, and `AUTOCOMPLETE_MORE_TEXT` in the vue package, and the nuxt wrapper reads the `empty`, `loading`, and `more` states from the contract, so they follow the visitor's locale. New in the prose contract: `autocomplete.empty`, `autocomplete.loading`, and `autocomplete.more`.

- [`830aa0d`](https://github.com/zoobzio/foundation/commit/830aa0df8684184f565d2f55bbca0bbd456082f2) Thanks [@zoobzio](https://github.com/zoobzio)! - Table permissions. `@zoobzio/table` takes `permissions` in its config: one record of booleans over what a visitor may do (`search`, `sort`, `multiSort`, `select`, `actions`, `bulkActions`, `hide`, `reorder`, `resize`, `pageSize`, `refresh`), so the answers of an app's permission model drop straight in. `true` grants, `false` takes away, and one left out is granted (`TABLE_DEFAULT_PERMISSIONS`). `service.can(permission)` is the check; the table's own follow it (`getCanSort()`, `getCanMultiSort()`, `getCanHide()`, `getCanResize()`, `row.getCanSelect()`), `actions` and `bulkActions` are empty and run nothing without theirs, and a write of the column order or the page size through the table is dropped without its permission. The record is read on every check, so a reactive one is followed. A permission taken away leaves the state as it is, and `restore` applies a snapshot whatever the permissions say.

  Breaking: `searchable` is gone from the config and the service, for `permissions.search`. The table-wide `enableSorting`, `enableMultiSort`, `enableHiding`, and `enableColumnResizing` are no longer config, and `enableRowSelection` is a predicate over the row only: rows select with the `select` and `bulkActions` permissions and bulk actions to run, so a table without bulk actions no longer selects by `enableRowSelection: true`. A column's own `enableSorting`, `enableHiding`, and `enableResizing` stand.

  The table registers TanStack's `columnResizingFeature`, for `enableResizing` on a column and `column.getCanResize()`. Its `columnResizing` state, the progress of a resize through TanStack's own handler, stays with the table and out of the container.

  The vue table renders what the permissions grant: no search, column manager, or refresh, a plain header, no drag handle, no resizer, no size picker, and no checkbox or actions column without theirs. `pagination.vue` takes `sizable`, which leaves the size picker out when `false`.

  The nuxt layer's table composable takes the visitor's permissions, as a record, a ref, or a getter, over the options' own: `useUsers(() => ({ bulkActions: can("users.write") }))`.

- [`8669116`](https://github.com/zoobzio/foundation/commit/8669116162574b547e270a9569fee23124795e66) Thanks [@zoobzio](https://github.com/zoobzio)! - The table scrolls sideways. The vue `table.vue` renders its `table` element within a horizontal `scroller.vue`, `.f-data-table-scroller`, between the toolbar and the pagination, so columns resized past the space the table has scroll within it rather than widening the page. `pt.scroller` configures it or swaps it through `as`. The nuxt wrapper renders it as the layer's `Scroller`.

  A column that grows no longer squeezes the others to nothing. `@zoobzio/table` has `columnsMinWidth`, the narrowest the visible columns go together: the widths of the sized ones plus room for every unsized one to hold the widest `minWidth` among them. The vue table carries it on the `table` element as an inline `min-width`, so the unsized columns give way down to their minimum and from there the table widens and scrolls.

  Breaking: the `table` element is no longer a child of `.f-data-table`, so a `.f-data-table > .f-table` selector no longer matches. A stylesheet moves the table's frame (border, radius, clipping) to `.f-data-table-scroller`, styles its `.f-scroll-area-scrollbar` and `.f-scroll-area-thumb`, and lets the root's track shrink (`grid-template-columns: minmax(0, 1fr)` on a grid root), or the root grows with the table and nothing scrolls.

- [#12](https://github.com/zoobzio/foundation/pull/12) [`84d4e44`](https://github.com/zoobzio/foundation/commit/84d4e4495ac0ee577ba491cf3f1b8219463deed1) Thanks [@zoobzio](https://github.com/zoobzio)! - The table's engine is TanStack Table. `@zoobzio/table` builds a `@tanstack/table-core` table over its state container and exposes it as `service.table`; the service keeps the container, the fetch, the query over the columns, the row and bulk actions, and its events, and nothing else. There is no second API over the table: a view renders from it and writes through it.

  Breaking, throughout. The container holds TanStack's slices under TanStack's names: `pagination` (`{ pageIndex, pageSize }`, zero-based) for `page` and `pageSize`, `sorting` (`[{ id, desc }]`) for `sortField` and `sortDirection`, `rowSelection` (a record) for `selected` (a `Set`), `columnOrder` and `columnVisibility` for the one `columnOrder` that held both, `columnSizing` for `columnWidths`, and `rowCount` for `total`; `pageCount` is gone, the table derives it. The table holds no state of its own, so two services over one container still agree and a payload still carries it. The config is the table's options as TanStack takes them beside the service's own: `columns` are TanStack column definitions (`accessorKey`, `size`, `minSize`, `enableSorting`, `enableHiding`), with `label`, `type`, `align`, `link`, `filterable`, `operators`, `defaultOperator`, and `values` on `meta`; `getRowId` replaces `rowKey`, `enableHiding: false` on a column replaces `pinnedColumns`, `initialState.columnOrder` replaces `defaultColumnOrder`, and `sortKey` is gone, a sort names the column's id. The fetch is handed `{ pagination, sorting, query, filters }` and returns `{ data, rowCount }`. A bulk action is handed the selected ids as an array. `updated` carries `rowCount`. The service's own methods and getters over paging, sorting, selection, and columns are gone (`goToPage`, `sortBy`, `toggleRow`, `moveColumn`, `resizeColumn`, `visibleColumns`, and the rest): call the table.

  What a visitor sees change: the first sort of a column runs ascending for strings and descending for numbers and booleans; a third sort clears it; a sort with Shift held adds the column to the sorts, which the fetch receives in order; a sort stays on its page, a change of page size keeps the top row in view, and a change of the query still goes to the first page; every column that reads a value sorts unless it says `enableSorting: false`; a page is 10 rows by default; the head's checkbox selects and deselects the rows of the page and leaves the other pages' selection alone; and every column has a size, 150 pixels unless it names one, where an unsized column fitted what was left.

  The vue table renders from `service.table`. Slot scopes carry TanStack's objects: a head slot's `column`, and a cell slot's `cell`, `row`, `column`, and `value`, so a record is `row.original` and a label `column.columnDef.meta.label`; `TableCell` is `TableCellScope`. Each data column's `col` carries its size but the last, which takes what the table has left, and the `table` element's inline `min-width` is the table's total size. `th` carries `aria-sort`. `utils/table` has `columnLabel`, `moveColumn`, `isSelectable`, `selectAllState`, and `columnWidth`; `columnOption` takes the column alone.

  The nuxt layer's `createTable` takes `initialState` and `initialEntries` in place of `initial`, and `TableInitial` is gone. A column's `icon` is on its `meta`, which the layer widens through TanStack's `ColumnMeta`.

- [`56e6d5b`](https://github.com/zoobzio/foundation/commit/56e6d5b4ecc0a8eb47eee18ad48c09f47d00a932) Thanks [@zoobzio](https://github.com/zoobzio)! - Saved views. `@zoobzio/views` is a new headless service: named payloads over a Zod schema the payload type is inferred from, the active view, and the lifecycle around them (`select`, `save`, `saveAs`, `rename`, `remove`, `revert`). It holds no live payload: `read` yields it and `apply` puts one in place, so a table or a browser stays the source of truth and `drifted` is the difference between what it holds and the active view. A view is the app's or inherited (`system`: select and copy only) or the user's own. An action that would lose something (a selection over unsaved edits, a revert, a removal) is held as `pending` until `resolve("save" | "proceed" | "cancel")`; a save that fails leaves the intent pending and the edits in place. A stored view the schema no longer accepts is set aside as `stale` and never applied.

  `@zoobzio/table` and `@zoobzio/browser` gain `snapshot()` and `restore(snapshot)`, and a `restored` event. A table's snapshot is its `sorting`, `columnOrder`, `columnVisibility`, and `columnSizing` slices, its `pageSize`, and the query's `entries`; a browser's is its `sortField`, `sortDirection`, and `entries`. A restore lands in one fetch, from the first page, and fetches nothing before `init`. `@zoobzio/query` gains `replace(entries)`, which commits a whole set of entries with one `changed`.

  The vue `views.vue` renders the service: the views as tabs, a mark on the active tab while it has drifted (`f-views-drifted` on the root, `f-views-badge` on the tab), the active view's actions in a menu beside them, and the dialogs that confirm a pending intent and name a view. `defineViews` and the `Views*` types come with it.

  The nuxt layer has `createViews(id, options)`, whose composable takes what the views are over (anything with a `snapshot` and a `restore`), `accessViews`, the `views:*` hooks, `TABLE_VIEW_SCHEMA` and `BROWSER_VIEW_SCHEMA` with their `TableView` and `BrowserView` types, and the `Views` component with its text under `views.*` in `@zoobzio/prose`. `createTable` and `createBrowser` relay `table:restored` and `browser:restored`.

- Updated dependencies [[`f3ba642`](https://github.com/zoobzio/foundation/commit/f3ba642458b64fb7b5e175ece3ff8e5fe9f196e7), [`56e6d5b`](https://github.com/zoobzio/foundation/commit/56e6d5b4ecc0a8eb47eee18ad48c09f47d00a932)]:
  - @zoobzio/query@0.1.10
  - @zoobzio/kit@0.1.10

## 0.1.9

### Patch Changes

- [`aeb045f`](https://github.com/zoobzio/foundation/commit/aeb045ff1d1a8141385ac076cb21d1cf4789a493) Thanks [@zoobzio](https://github.com/zoobzio)! - The table's columns resize. The service's container gains `columnWidths`, the width of each sized column in pixels by column key, seeded from the `width` a column declares; `resizeColumn(key, width)` rounds a width and holds it at the column's `minWidth` (`TABLE_MIN_COLUMN_WIDTH`, 48, where it names none), `resetColumnWidth(key)` restores the declared width or none, `columnWidth(key)` and `columnMinWidth(key)` read them, and `resetColumns()` now restores the declared widths along with the default order. A column's `width` and `minWidth` stay off its query field and its column manager option. The vue table renders a resizer on every column's trailing border, a focusable `separator` in the `th` named for its column: a drag writes the width as the pointer moves, the arrow keys step it, and a double click or Enter resets it (`pt.head.resizer`, the `f-data-table-resizer` and `f-data-table-resizing` classes, the new `useResize` composable). The table renders the widths by value, in a `colgroup` with one `col` per rendered column. `TableHeadPassthrough` takes the row type. The nuxt layer names each resizer in the visitor's locale (`table.resize`, new in the prose contract) and takes `columnWidths` in a table's `initial`.

- Updated dependencies []:
  - @zoobzio/kit@0.1.9
  - @zoobzio/query@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.8
  - @zoobzio/query@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.7
  - @zoobzio/query@0.1.7

## 0.1.6

### Patch Changes

- [`ce677cf`](https://github.com/zoobzio/foundation/commit/ce677cfc26dd4e236d2a233d2e37fd1eef443e6b) Thanks [@zoobzio](https://github.com/zoobzio)! - A column of `@zoobzio/table` may name a route for its cells: `link: (row) => string` on `DataTableColumn`. The table body of `@zoobzio/vue` renders each cell of such a column through its `link` part, an anchor to the route with no `target` or `rel`, around the content the cell would otherwise render: the type's default formatting or a `cell:<type>` slot. A `cell:<key>` slot still replaces the whole cell, and a `url` column without a route keeps its own link to the value in a new tab. The query does not read `link`, so it stays off the column's field, and the column manager's option. The nuxt layer changes nothing: `NuxtLink` already lies under the body's `link` part, so a linked cell routes through the router.

- Updated dependencies []:
  - @zoobzio/kit@0.1.6
  - @zoobzio/query@0.1.6

## 0.1.5

### Patch Changes

- [`eb3ec99`](https://github.com/zoobzio/foundation/commit/eb3ec9958b5091dc05bbee9d170056a7ef283697) Thanks [@zoobzio](https://github.com/zoobzio)! - `dateValues(timeZone, now)` of `@zoobzio/query` is a values provider for a field that filters on a date: it generates `YYYY-MM-DD` days from the term, so a visitor always has an option to pick as long as the term is date syntax. An empty term lists the last 31 days, today first, as the day reads in `timeZone`; a partial year narrows those; a full year lists its days newest first, 31 at most; a month lists its days; a partial day the days of the month that match; a complete day stands alone; and a day that does not exist, or a term that is not date syntax, lists nothing. Every option is a whole day, as choosing one commits the filter; years and months may lie in the future, and only the empty term looks back from today. `QUERY_DATE_VALUES_LIMIT` is the window and the cap. The table applies it by default to every `date` and `datetime` column that declares no `values` of its own, reading today in the config's `timeZone`; a column's own `values` replace it. The query machine, the autocomplete and the components change nothing: the provider is the seam `values` already offered.

- Updated dependencies [[`eb3ec99`](https://github.com/zoobzio/foundation/commit/eb3ec9958b5091dc05bbee9d170056a7ef283697)]:
  - @zoobzio/query@0.1.5
  - @zoobzio/kit@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.4
  - @zoobzio/query@0.1.4

## 0.1.3

### Patch Changes

- [`4d53efc`](https://github.com/zoobzio/foundation/commit/4d53efcc827acf43f31378d48d4695a7dbc581ad) Thanks [@zoobzio](https://github.com/zoobzio)! - Add `@zoobzio/prose`, the text of the design system: every label, placeholder and notice the components render by default, authored as FormatJS messages and built by `@prosary/kit` into a typed contract and a bundle per locale. The kit's new `Text` type is what a service or a component carries wherever it carried a label: `string`, until a layer widens it by merging into `TextMap`. The packages and the vue components change in type alone, and render text as they did. `wrap` of `@zoobzio/vue` takes a `props` map, laid under the consumer's props on each render; the bulk-action bars, the column manager and the editor's tools gain a slot around their text, and the date filters' context carries its step and apply. The Nuxt layer loads `@prosary/nuxt` with the prose build as its `prosary.build`, widens `Text` to the app's whole contract, and resolves every message at its boundary: its wrappers resolve the data they are handed and supply the components' defaults from the contract through `pt`, slots and `props`; its factories resolve the labels of a service's columns, actions and fields as the service is built; and its `locale` plugin reloads the app on a switch. The error page, the request defaults and the app's fallback notification read from the contract too.

- Updated dependencies [[`4d53efc`](https://github.com/zoobzio/foundation/commit/4d53efcc827acf43f31378d48d4695a7dbc581ad)]:
  - @zoobzio/kit@0.1.3
  - @zoobzio/query@0.1.3

## 0.1.2

### Patch Changes

- [`cc42cba`](https://github.com/zoobzio/foundation/commit/cc42cba367086ee88c132c2cb7a12cd97593210e) Thanks [@zoobzio](https://github.com/zoobzio)! - The query's text stage is generalized into literals: a value typed between its own `open` and `close` characters, with a label for its option and no stage to suggest from. The config's `literals` are keyed as its fields are, and default to the text literal alone, `text`: free text between quotes under `Search`, the one `text` reads, so a word that is also a field's label is never taken for one. The field panel leads with the literal options while nothing is typed; selecting one writes its `open` before the term typed so far. The literal stage is terminal: it suggests nothing and adds no trail, so the panels are empty while the literal is typed and a panel view closes, where the text stage held its option open in the trail. Typing the `close` commits the literal at once, as Enter does an unclosed one; a bare term submits nothing, as it names a field still. A literal entry is `{ kind: "literal", key, value }`, one held per key, in place of the `text` entry kind; `textFor` of one is its value between the characters, the string `labelFor` gives and `unwrap` hands back minus the last character. `literals: {}` replaces `text: false`: there is no literal option and a quote is a character. `Literal` is an interface a layer may widen, its other properties carried onto its option as a field's are; `QUERY_TEXT_LITERAL`, `QUERY_LITERALS`, and `QUERY_TEXT_KEY` replace the quote and label constants. The table's config takes `literals` in place of `textLabel` and hands them to its query. The vue autocomplete renders nothing, not even its empty state, in a literal stage. The nuxt layer widens `Literal` with `icon`, draws `search` before a literal option that names none, and no arrow after one, as it is terminal.

- Updated dependencies [[`cc42cba`](https://github.com/zoobzio/foundation/commit/cc42cba367086ee88c132c2cb7a12cd97593210e)]:
  - @zoobzio/query@0.1.2
  - @zoobzio/kit@0.1.2

## 0.1.1

### Patch Changes

- [`adbb87f`](https://github.com/zoobzio/foundation/commit/adbb87fb4086243d843b7c981a5e7b84cd58a62b) Thanks [@zoobzio](https://github.com/zoobzio)! - Free text is quoted in the query's draft: `"text"` is the text stage beside `Label: op term`, so a word that is also a field's label is never taken for a search. The field panel leads with the text option, labelled `Search` or the config's `textLabel`, while nothing is typed; selecting it opens the quote before the term typed so far, and while the draft is quoted it is the active trail option, so selecting it again steps back out. The closing quote commits the text at once, as Enter does an unclosed one. A bare term submits nothing: it names a field still. `textFor` of a text entry is its quoted text, the same string `labelFor` gives and `unwrap` hands back minus the closing quote. With `text: false` there is no text option and a quote is a character. The table's config takes `textLabel` and hands it to its query. The nuxt layer's autocomplete draws the `search` icon before the text option, and `next` after it as after any option that enters a stage.

- Updated dependencies [[`adbb87f`](https://github.com/zoobzio/foundation/commit/adbb87fb4086243d843b7c981a5e7b84cd58a62b)]:
  - @zoobzio/query@0.1.1
  - @zoobzio/kit@0.1.1

## 0.1.0

### Minor Changes

- [`506f77e`](https://github.com/zoobzio/foundation/commit/506f77e7c2795aae8c775362168f2e0ed1d3e4d8) Thanks [@zoobzio](https://github.com/zoobzio)! - A table column declares its own query vocabulary: `operators`, `defaultOperator`, and `values` (a list or a provider), named as the query's `Field` names them. The table supplies none from the column type, as it gives an operator no meaning: the consumer reads it from the filters its fetch is handed. A column that declares nothing is a bare field, free entry and no operator stage. `enumValues` is gone: a column's `values` is the one list. The operator constants (`TABLE_OPERATORS`, `TABLE_DEFAULT_OPERATORS`, and the date and number lists) are gone with them. The browser column drops its unused `enumValues` as well.

### Patch Changes

- [`f169434`](https://github.com/zoobzio/foundation/commit/f1694342c7717d2ada6d8ce2795586db09f16fcc) Thanks [@zoobzio](https://github.com/zoobzio)! - A table column's properties beyond the ones the table reads are carried through: `fields` puts them on the column's query field, and the vue table's `columnOption` puts them on the column manager's option. The nuxt layer widens `DataTableColumn` with `icon?: IconAlias`, so a column's `icon` draws before its header (the wrapper's default `headerPrepend`), beside its field in the search, and beside its option in the column manager.

- Updated dependencies [[`83b3439`](https://github.com/zoobzio/foundation/commit/83b3439176a69479e567f86aa18d4bce1db5ed2d)]:
  - @zoobzio/query@0.1.0
  - @zoobzio/kit@0.1.0

## 0.0.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.15
  - @zoobzio/query@0.0.15

## 0.0.14

### Patch Changes

- Updated dependencies [[`16696d8`](https://github.com/zoobzio/foundation/commit/16696d8c380ba97166cbfc1a0e29eac2eddfe4a2)]:
  - @zoobzio/query@0.0.14
  - @zoobzio/kit@0.0.14

## 0.0.13

### Patch Changes

- Updated dependencies [[`bf27e77`](https://github.com/zoobzio/foundation/commit/bf27e77fa3b8344d7999acd2f1a4f9ee53cad802)]:
  - @zoobzio/kit@0.0.13
  - @zoobzio/query@0.0.13

## 0.0.12

### Patch Changes

- Updated dependencies [[`0c7ba4d`](https://github.com/zoobzio/foundation/commit/0c7ba4db69e3457c90cbe296e1132fb65cdfdce4)]:
  - @zoobzio/kit@0.0.12
  - @zoobzio/query@0.0.12

## 0.0.11

### Patch Changes

- [`c7176a7`](https://github.com/zoobzio/foundation/commit/c7176a7de302090d2568733b6d3fb8b574fba48b) Thanks [@zoobzio](https://github.com/zoobzio)! - Icons. A new `@zoobzio/icons` package carries the foundation icon contract: the roles the components of `@zoobzio/vue` leave to their `*Icon` slots (`prev`, `next`, `close`, `search`, `sort-asc`, …), authored as an icon-sheets config and built by `@icon-sheets/kit` into a typed `Alias` union, a resolved contract, and sprites.

  The Nuxt layer loads `@icon-sheets/nuxt` with that contract as its default `iconSheets` option, so an app that extends the layer gets `<Icon name="…" />` and the sprite with no setup, and an app with its own icons package merges its contract over the foundation's by passing it the usual way. `#imports` carries `IconAlias`, the app's merged alias union.

  A part of `@zoobzio/vue` that renders one of the package's own components is typed `Rendered` (`RenderedIter` per item): the component's props plus `as`, the component rendered, which a recipe names and a consumer's `pt` swaps. The template renders such a part through the package's own `Primitive` component (`components/primitive.vue`): `as` names the component, the rest is its props, and the parent's slots are handed on whole, named ones included, where reka's `Primitive` forwards the default alone. It is a component of the package like any other, so a consumer may render through it too. The parts: the table's `search`, `refresh`, and `pagination`; the pagination's `first`, `prev`, `next`, `last`, and `size`; the row and file `rowCheckbox`, `actionsMenu`, and `actionsTrigger`; the folders' `actionsMenu` and `actionsTrigger`; the table head's `selectAllCheckbox`; the browser's `breadcrumb` and `refresh`; the command's `viewport` and `itemCheckbox`; the multi-select's `itemCheckbox`; the date filters' `popover`, `trigger`, `fieldCommand`, `operatorCommand`, `calendar`, and `rangeCalendar`; the facets', column manager's, and keywords' `trigger` and the command or inputs behind it; and a form field's eight control parts. The fielder's recipes are typed `FormFieldRecipes`, the manifest without `as`, which the field component adds. The popovers of the facets, column manager, and keywords stay direct renders, since they hold a template ref.

  `@zoobzio/vue` gains `wrap` (`utils/wrap`): a component with a `pt` layer and slot defaults, typed as the component itself, for a framework layer to stand in for the component with its own parts and defaults laid under the consumer's. The item types (`MenuItem`, `TabsOption`, `SegmentedControlOption`, `BreadcrumbItem`, `DirectoryItem`, `CommandOption`, `FacetItem`, and the action and crumb items over them) are interfaces now, so a layer may widen one by declaration merging; `TreeNode` stays an alias for reka's record bound. `useExplicit` is gone: it served the layer's former wrappers, which `wrap` replaces.

  The `*Icon` slots are gone from every component of `@zoobzio/vue` (`triggerIcon`, `itemIcon`, `prevIcon`, `nextIcon`, `closeIcon`, `sortIcon`, `refreshIcon`, and the rest, 48 in all). In their place each site has a `prepend` and an `append` slot around the content, with the scope the icon slot had: `itemPrepend`/`itemAppend` (menu, command, directory, segmented control, breadcrumb, tree, autocomplete), `triggerPrepend`/`triggerAppend` (select, multi-select, tabs, accordion, the pickers), `prevPrepend`/`prevAppend` and `nextPrepend`/`nextAppend` (calendars and pickers), `closePrepend`/`closeAppend` (toast), `itemDeletePrepend`/`itemDeleteAppend` (tags input), `itemRemovePrepend`/`itemRemoveAppend` (file input), `backToTopPrepend`/`backToTopAppend` (scroller), `toolPrepend`/`toolAppend` (editor), `headerPrepend`/`headerAppend` and `dragPrepend`/`dragAppend` (table head), `bulkActionPrepend`/`bulkActionAppend` (bulk actions), `actionPrepend`/`actionAppend` (table rows, browser files), and `folderPrepend`/`folderAppend` and `folderActionPrepend`/`folderActionAppend` (browser folders). A site that showed placeholder text under its icon slot (the pickers' "Calendar", "Previous", and "Next", the toast's "Close", the tag and file "Remove") keeps the text between the pair. The checkbox's own `icon` slot stays.

  The Fab is one item, so it has one default slot in place of its label text, and no `icon`, `prepend`, or `append`. A component that renders a Fab as a part has one slot that replaces the part, with the part's `settings` in scope: the table's and browser's `refresh`, a table row's and a browser file's `actions`, a browser folder's `folderActions`, the column manager's `columns`, and the pagination's `first`, `prev`, `next`, and `last`; the facets', keywords', and date filters' `trigger` already replaced theirs. The pairs those sites forwarded into the Fab are gone.

  The action shapes of `@zoobzio/table` and `@zoobzio/browser` (`RowAction`, `FileAction`, `FolderAction`, and the two `BulkAction`s) extend their `ActionDescriptor`, so a field added to the descriptor by declaration merging reaches the service's live actions and the menu items built from them. The Nuxt layer widens both descriptors with an optional `icon: IconAlias`, as it does `MenuItem`. `EditorTool` is an interface for the same reason.

  The contract of `@zoobzio/icons` grows to forty aliases: `filter` and `keywords` for the facets' and keywords' triggers, `remove` for a tag's or file's remove button, and the editor's tools (`bold`, `italic`, `underline`, `strike`, `code`, `heading`, `bullet-list`, `ordered-list`, `blockquote`, `code-block`, `rule`, `undo`, `redo`). The Nuxt layer now wraps thirty components (`WRAPPED`), and every icon site draws its alias by default: the accordion, select, and multi select draw `expand`, the calendars and pickers `prev`, `next`, and `calendar`, the command `search`, the tags input and file input `remove`, the toast `close`, the scroller `top`, the checkbox `check`, the editor and rich text their tools' icons (`EDITOR_TOOL_ICONS`, `toolIcon`), the tree `expand` as a branch's toggle, and the table and browser `refresh`, `columns`, `actions`, `drag`, `sort-asc`/`sort-desc`, `folder`, and the pagination's four. A slot that replaces a Fab renders the part with the icon as its content, so the label stays the `aria-label`. An item draws its own `icon`: the layer widens `Option` (so every option type), `BreadcrumbItem`, `DirectoryItem`, and `FacetItem` beside `MenuItem`, and `createTable`'s and `createBrowser`'s actions carry one through their descriptors. Where a vue component renders another as a part, the wrapper lays the layer's wrapped component under the part's `as`: the table's pagination, column manager command, and checkboxes; the browser's checkboxes; the form's fields and a field's controls; and the facets', keywords', and date filters' popover contents.

  The form renders its fields through a `field` part (`RenderedIter<Field<T>, FormFieldProps<T>>`), so a layer's `pt.field` swaps the field component. `useForward` gains a part form for it: an entry with no `component` takes the component from its getter's `as`, as a `Rendered` recipe carries it. `Surface` (behind `wrap`'s option types) reads a generic SFC's props and slots from its call signature's parameters rather than its render result, which a self-referential bound (the tree's) left uninferrable. `useScroller` reads reka's exposed `viewportElement` where the viewport component has one, since a fragment-rooted viewport's `$el` is its anchor, not the scrolling element; the scroller's back-to-top control now appears on scroll.

  The Nuxt layer's wrappers are each one `wrap` call, so the nine link wrappers are a `pt` line each. The table's and browser's wrappers name the layer's `Menu` for row, file, and folder actions and the layer's `Breadcrumb` for the browser's trail through those parts' `as`. The menu is the first component to draw icons: the layer widens `MenuItem` with an optional `icon: IconAlias` in its `app.d.ts`, and the menu wrapper fills `itemPrepend` with that icon by default; a consumer's own `itemPrepend` slot still wins.

- Updated dependencies []:
  - @zoobzio/kit@0.0.11
  - @zoobzio/query@0.0.11

## 0.0.10

### Patch Changes

- Updated dependencies [[`8145080`](https://github.com/zoobzio/foundation/commit/81450806518eccb6131f2c7e02bb0a87bc85128a)]:
  - @zoobzio/query@0.0.10
  - @zoobzio/kit@0.0.10

## 0.0.9

### Patch Changes

- [`b124980`](https://github.com/zoobzio/foundation/commit/b124980537225de4e617946846954df73ca35570) Thanks [@zoobzio](https://github.com/zoobzio)! - The table and browser configs take a `timeZone`, the IANA zone their `date` and `datetime` cells format in, beside `locale` and `currency`. It defaults to `UTC`, so a server and a browser render the same text and hydration no longer depends on the process zone. A calendar day, `YYYY-MM-DD`, always formats in UTC: a day has no zone to shift it into the one before. `cell` in `@zoobzio/vue` takes the zone as its fifth argument.

- Updated dependencies []:
  - @zoobzio/kit@0.0.9
  - @zoobzio/query@0.0.9

## 0.0.8

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.8
  - @zoobzio/query@0.0.8

## 0.0.7

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.7
  - @zoobzio/query@0.0.7

## 0.0.6

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.6
  - @zoobzio/query@0.0.6

## 0.0.5

### Patch Changes

- Updated dependencies [[`8834379`](https://github.com/zoobzio/foundation/commit/8834379594010041bc4bb272c4a87add3ba97265)]:
  - @zoobzio/kit@0.0.5
  - @zoobzio/query@0.0.5

## 0.0.4

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.4
  - @zoobzio/query@0.0.4

## 0.0.3

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.3
  - @zoobzio/query@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.0.2
  - @zoobzio/query@0.0.2

## 0.0.1

### Patch Changes

- [`00314f2`](https://github.com/zoobzio/foundation/commit/00314f2819555e2681b5739510aaa7ecb3c4c356) Thanks [@zoobzio](https://github.com/zoobzio)! - Initial alpha release: the headless services (`kit`, `query`, `browser`, `form`, `table`), the Vue components, and the Nuxt layer.

- Updated dependencies [[`00314f2`](https://github.com/zoobzio/foundation/commit/00314f2819555e2681b5739510aaa7ecb3c4c356)]:
  - @zoobzio/kit@0.0.1
  - @zoobzio/query@0.0.1
