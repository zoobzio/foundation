---
"@zoobzio/browser": patch
"@zoobzio/dataset": patch
"@zoobzio/explorer": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A browser reads a dataset, and its search goes with it into the folder a visitor opens.

`@zoobzio/browser`: `open` and `navigate` no longer drop the search. The clauses and the draft stand as the trail moves, the one fetch of the move is handed them beside the new `path`, and no `filtered` is emitted by a move. The selection is still dropped. A fetch that matched the current folder alone answers each folder a visitor opens by the same search; one that should start a folder clean clears the query on `navigated`. The config takes `initialClauses`, and `createBrowserState(config)` starts the query from them.

It adds `defineBrowserDataset`, `buildBrowserDataset`, and `openBrowserDataset`, the explorer's dataset as a browser reads it: the files with the folder each is in (`path`), the `fileKey`, the `rootLabel` and `rootLink`, the `columns`, and a label and a link for a folder (`folders`). An open dataset answers a fetch a folder at a time: the files the search leaves in the folder, and the folders under it that lead to one, each with the `count` found in it and under it, in the order of their labels. `BROWSER_DATASET_KIND` and `BROWSER_DATASET_VERSION` tell a bundle.

`@zoobzio/dataset` adds `treeOf` and `foldersAt`: the tree of a dataset read a branch at a time, with the columns as its search has them, which the explorer and the browser both answer their fetch from. `@zoobzio/explorer` reads its dataset through it, with nothing changed in what it answers.

`@zoobzio/vue` adds the `browser` block: `block-browser.vue`, `useBlockBrowser`, `BLOCK_BROWSER_DRAW`, and its schema, over a browser dataset by its name, as the explorer block is over an explorer's.

`@zoobzio/nuxt` builds a `defineBrowserDataset` file of an app's `datasets/`, and adds `loadBrowserDataset`, `browserDatasets`, `defineBrowserBlock`, and the `BlockBrowser` wrapper that loads the dataset a block names.
