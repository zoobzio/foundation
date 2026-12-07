# @zoobzio/explorer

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
