---
"@zoobzio/browser": patch
"@zoobzio/dataset": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A browser's search goes with it into the folder a visitor opens, and a browser reads a dataset.

`@zoobzio/browser`: `open` and `navigate` no longer drop the search. The clauses and the draft stand as the trail moves, the one fetch of the move is handed them beside the new `path`, and no `filtered` is emitted by a move. The selection is still dropped. A fetch that matched the current folder alone answers each folder a visitor opens by the same search; one that should start a folder clean clears the query on `navigated`. The config takes `initialClauses`, and `createBrowserState(config)` starts the query from them.

It adds `openBrowserDataset`, over a directory dataset of `@zoobzio/dataset`, the one an explorer reads: a fetch answered a folder at a time, the files the search leaves in the folder and the folders under it that lead to one, each with the `count` found in it and under it, in the order of their labels.

`@zoobzio/dataset` adds `treeOf` and `foldersAt`: the tree of a dataset read a branch at a time, with the columns as its search has them, which the explorer and the browser both answer their fetch from.

`@zoobzio/vue` adds the `browser` block: `block-browser.vue`, `useBlockBrowser`, `BLOCK_BROWSER_DRAW`, and its schema. `@zoobzio/nuxt` adds `loadBrowserDataset`, `defineBrowserBlock`, and the `BlockBrowser` wrapper that loads the dataset a block names.
