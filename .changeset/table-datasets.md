---
"@zoobzio/table": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

Table datasets, and a table block over one: a table a visitor searches, sorts, and pages on a site built ahead, with no API behind it.

`@zoobzio/table` adds `defineTableDataset`, `buildTableDataset`, and `openTableDataset`. A dataset is how an app has its rows, a `load`, the `key` a row is told by, and its `columns` as plain data: the `accessorKey` each reads a row by, TanStack Table's sizes and switches, and the `meta` the table reads. Building one runs the load and indexes the rows through `@zoobzio/dataset` into a bundle of plain JSON: each column that is filtered on or sorted by is a field of the index, compared by the matcher of its `type`, `TABLE_DATASET_MATCHES`, so a `datetime` column is filtered by day and sorted by the instant, and a column's `read` gives what the search holds in place of the property. Opening a bundle gives the config and the actions of a `TableService` whose fetch is answered from it: the rows the free text and the filters leave, in the order the `sorting` gives, a page at a time, with the count of all of them. A column the index holds nothing of does not sort. One open dataset serves any number of tables. The service itself is as it was.

`@zoobzio/vue` adds the `table` renderer, `block-table.vue`: `{ dataset, heading, clauses }` under the settings `pageSize` and `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no rows. `useBlockTable` is the same over a consumer's own component.

`@zoobzio/nuxt` builds a table dataset as it does a calendar's and a timeline's, by what a file of `datasets/` defines. `defineTableBlock` defines the adapter of a table block over them, `BlockTable` opens the dataset a block names, and `loadTableDataset` and `tableDatasets` read them outside a block.
