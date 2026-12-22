# @zoobzio/kit

## 0.1.19

## 0.1.18

## 0.1.17

## 0.1.16

## 0.1.15

## 0.1.14

### Patch Changes

- [`f290b36`](https://github.com/zoobzio/foundation/commit/f290b364a80242ceefd266f6d97254322eac4fdf) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/explorer` is a new headless service: a folder tree shown in one view, a branch at a time. Where the browser stands in one folder and walks a trail, the explorer holds every open folder at once: `expand`, `collapse`, `toggle`, and `reveal` open and close folders in place, and `nodes` is the tree a view renders. Its `fetch` is the browser's, shape for shape (`{ path, sortField, sortDirection, query, filters }` in, `{ folders, files, since? }` out), asked once per branch, so one backend answers both. A folder is named by its id, its trail (`explorerId`, `explorerPath`), since one folder key may recur under several parents. Several branches load at once, each kept apart from the others; a branch is fetched as it comes into view, and a sort, a search, or `fetch` asks every branch in view again. The search holds across the tree. With a `refresh` the explorer has a sync that polls each branch in view with that branch's own mark. `snapshot` and `restore` carry the open folders beside the sort and the search.

  `@zoobzio/kit` adds `makeKeyedLoader`, the loader of a service that holds one result per key: `fetch`, `refresh`, and `drop` by key, with the promises `makeLoader` keeps for one result kept for each, and `pending`, the keys a fetch is out for.

  The Vue `explorer.vue` renders one over `tree.vue`: the browser's toolbar, then the tree, each row a toggle, a checkbox where the service is selectable, the label, a cell per column, and the actions of its kind. It emits `select` for the node a visitor activates, beside the service's `updated`, `toggled`, and `filtered`. `defineExplorer` is its definition. The tree's `item` part now takes `data-*` attributes. The Nuxt layer adds `createExplorer` and `accessExplorer`, the `explorer:*` hooks, the wrapped `Explorer` with the layer's icons and text, `EXPLORER_VIEW_SCHEMA` and `ExplorerView` for saved views, and the `explorer.*` messages in `@zoobzio/prose`.

## 0.1.13

### Patch Changes

- [`d37dab6`](https://github.com/zoobzio/foundation/commit/d37dab630a8df85e577b0fcb34ce3412aea40ea0) Thanks [@zoobzio](https://github.com/zoobzio)! - The order between a service's fetches and its sync's refreshes lives in the kit. `makeLoader(state, actions)` is the loader a table, a browser, and a calendar each wrote for themselves: `init`, `fetch`, the quiet `refresh` a sync polls, and `load`, with the types `LoaderState`, `LoaderActions<P, R>`, `Loader<R>`, and `Refreshed<R>`. The calendar behaves as before.

  Fixed: a table's or a browser's fetch that settles after a later one began is dropped, as a calendar's already was. Before, the slower response of two landed last, whichever was asked for last, and the first to settle cleared `loading` while the other was still out. A dropped fetch lands nothing and emits no `updated`; its rejection still reaches its caller. A refresh that comes back after a fetch began and failed is dropped too.

## 0.1.12

## 0.1.11

### Patch Changes

- [`a365fe4`](https://github.com/zoobzio/foundation/commit/a365fe4a423c09e6ec11aaaaea1cd46fa0c8e7c6) Thanks [@zoobzio](https://github.com/zoobzio)! - Version bump.

## 0.1.10

## 0.1.9

## 0.1.8

## 0.1.7

## 0.1.6

## 0.1.5

## 0.1.4

## 0.1.3

### Patch Changes

- [`4d53efc`](https://github.com/zoobzio/foundation/commit/4d53efcc827acf43f31378d48d4695a7dbc581ad) Thanks [@zoobzio](https://github.com/zoobzio)! - Add `@zoobzio/prose`, the text of the design system: every label, placeholder and notice the components render by default, authored as FormatJS messages and built by `@prosary/kit` into a typed contract and a bundle per locale. The kit's new `Text` type is what a service or a component carries wherever it carried a label: `string`, until a layer widens it by merging into `TextMap`. The packages and the vue components change in type alone, and render text as they did. `wrap` of `@zoobzio/vue` takes a `props` map, laid under the consumer's props on each render; the bulk-action bars, the column manager and the editor's tools gain a slot around their text, and the date filters' context carries its step and apply. The Nuxt layer loads `@prosary/nuxt` with the prose build as its `prosary.build`, widens `Text` to the app's whole contract, and resolves every message at its boundary: its wrappers resolve the data they are handed and supply the components' defaults from the contract through `pt`, slots and `props`; its factories resolve the labels of a service's columns, actions and fields as the service is built; and its `locale` plugin reloads the app on a switch. The error page, the request defaults and the app's fallback notification read from the contract too.

## 0.1.2

## 0.1.1

## 0.1.0

## 0.0.15

## 0.0.14

## 0.0.13

### Patch Changes

- [`bf27e77`](https://github.com/zoobzio/foundation/commit/bf27e77fa3b8344d7999acd2f1a4f9ee53cad802) Thanks [@zoobzio](https://github.com/zoobzio)! - Version bump.

## 0.0.12

### Patch Changes

- [`0c7ba4d`](https://github.com/zoobzio/foundation/commit/0c7ba4db69e3457c90cbe296e1132fb65cdfdce4) Thanks [@zoobzio](https://github.com/zoobzio)! - Re-release after failed publish.

## 0.0.11

## 0.0.10

## 0.0.9

## 0.0.8

## 0.0.7

## 0.0.6

## 0.0.5

### Patch Changes

- [`8834379`](https://github.com/zoobzio/foundation/commit/8834379594010041bc4bb272c4a87add3ba97265) Thanks [@zoobzio](https://github.com/zoobzio)! - feat: headless rich text editor service over tiptap with json, html, and hast codecs; codec and compose in the kit

## 0.0.4

## 0.0.3

## 0.0.2

## 0.0.1

### Patch Changes

- [`00314f2`](https://github.com/zoobzio/foundation/commit/00314f2819555e2681b5739510aaa7ecb3c4c356) Thanks [@zoobzio](https://github.com/zoobzio)! - Initial alpha release: the headless services (`kit`, `query`, `browser`, `form`, `table`), the Vue components, and the Nuxt layer.
