---
"@zoobzio/explorer": patch
"@zoobzio/dataset": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

Explorer datasets, and an explorer block over one: a folder tree a visitor opens, searches, and sorts on a site built ahead, with no API behind it.

`@zoobzio/explorer` adds `defineExplorerDataset`, `buildExplorerDataset`, and `openExplorerDataset`. A dataset is how an app has its files, a `load`, the `path` that says the folder each is in, the `fileKey` a file is told by, and its `columns` as plain data. Building one runs the load and indexes the files through `@zoobzio/dataset` into a bundle of plain JSON: the tree is the dataset's `path`, a `path` field of the index, and each column that is filtered on or sorted by is a field of it, compared by the matcher of its `type`, `EXPLORER_DATASET_MATCHES`. Opening a bundle gives the config and the actions of an `ExplorerService` whose fetch is answered from it, a branch at a time: the files in the folder that the free text and the filters leave, in the order the sort gives, and the folders right under it, each with the `count` of the files found in it and under it. Under a search a branch lists its own matches and the folders that lead to one. A folder is shown by its key, or by the `label` the dataset's `folders` give it, the folders are in the order of their labels, and a search does not look in a folder's name. One open dataset serves any number of explorers.

The explorer's config takes `initialClauses`, the clauses its query starts from, as a table's and a timeline's do: `createExplorerState(config)` starts the container from them.

`@zoobzio/dataset` hands on `pathOf` and `trailOf`, the index's, so a service writes the path it asks a branch by.

`@zoobzio/vue` adds the `explorer` renderer, `block-explorer.vue`: `{ dataset, heading, clauses }` under the setting `search`. The block holds the dataset's name alone and opens it through its `load` prop once mounted, so a page carries no files. `useBlockExplorer` is the same over a consumer's own component.

`@zoobzio/nuxt` builds an explorer dataset as it does a calendar's, a timeline's, and a table's, by what a file of `datasets/` defines. `defineExplorerBlock` defines the adapter of an explorer block over them, `BlockExplorer` opens the dataset a block names, and `loadExplorerDataset` and `explorerDatasets` read them outside a block.
