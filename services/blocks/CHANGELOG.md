# @zoobzio/blocks

## 0.1.19

### Patch Changes

- [`7cbe131`](https://github.com/zoobzio/foundation/commit/7cbe13136bbab4f16de4220f96e387edb71a78e9) Thanks [@zoobzio](https://github.com/zoobzio)! - Blocks are fetched in a context. A blocks service takes a `context` action, what was captured of where its blocks are drawn, and an adapter names what it reads of it in a `context` schema: its `fetch` is handed what the schema yields as a second argument, a block drawn where the context has not what its adapter reads fails at the new `context` stage, and `refresh()` fetches a block again when what its adapter reads has moved. `Context` is a registry an app extends by declaration merging, as `Renderers` is.

  What a block was last fetched with is held in its entry, as `asked`, and no longer by the service that fetched it: a service over a container another one filled, the visitor's over a server's, refreshes only what moved, where it fetched every block before. `init()` over an initialized container fetches the blocks that were fetched in another context, and a block fetched in another context holds no props while the fetch is out.

  `Page` takes a `context` and hands it to each region's service through the seed, `Blocks` fetches a block again as what its adapter reads of the service's context changes, and `createBlocks` fetches in what the layer captures of the route, `{ path, params, query }`, with a `context` of its options laid over it.

- [`955547f`](https://github.com/zoobzio/foundation/commit/955547f5db1aebb15b9a8ba615d46dfa7b6feba5) Thanks [@zoobzio](https://github.com/zoobzio)! - A block is edited where it is drawn. An adapter takes a `write`, the other way of its `fetch`: the payload as it is stored and the members that were edited of what the renderer draws, answered with the whole payload; the blocks service gains `write(id, props)`, which stores it as `update` does and answers `false` for an adapter with none. In vue, a renderer registered as `editable` whose block's adapter has a `write` is handed `editing` by blocks that are `editing`, and what it emits as `edit` is written back and fetched again; `BlockView` carries `editable`. The hero block is the first: while `editing`, a press on its body opens the editor over the text, and its picture opens a popover holding the new `block-media-input.vue`, a v-model over `{ src, alt }` that names a picture by its address. It gains the `editing` prop, the `edit` emit, the `editor`, `mediaTrigger`, `mediaPopover`, and `mediaInput` passthrough parts, and the `mediaEmpty` and `mediaInput` slots; an app's own picker, an upload, say, stands in through `pt.mediaInput.as`. The Nuxt layer writes in its own `Editor`, adds `BlockMediaInput`, and reads the labels in the visitor's locale, under the new `blockMedia` messages of the prose contract.

- Updated dependencies []:
  - @zoobzio/kit@0.1.19

## 0.1.18

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.18

## 0.1.17

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.17

## 0.1.16

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.16

## 0.1.15

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.15

## 0.1.14

### Patch Changes

- [`2279a09`](https://github.com/zoobzio/foundation/commit/2279a097e3fc8de7b2cb4d776dd01b93c929170d) Thanks [@zoobzio](https://github.com/zoobzio)! - Blocks describe themselves to a builder. An adapter takes a `label` and a `description`, declared on the `AdapterMeta` interface so a layer adds to them, and the service's `roster` is the adapters on offer, each under its `type`, frozen and in the order given. `Adapter` is now an interface.

  In `@zoobzio/vue` a renderer is held as `{ component, draw }`: the component, and the Zod schema of a `draw` as a block stores it. The `renderers` prop of `blocks.vue` and of `useBlocks` takes entries of that shape where it took components, laid over the package's member by member, so `{ prose: { component: Mine } }` takes the place of the prose block and keeps its schema; `blockRenderers` is that laying over. The schemas of the five renderers are `BLOCK_PROSE_DRAW_SCHEMA`, `BLOCK_HERO_DRAW_SCHEMA`, `BLOCK_CARDS_DRAW_SCHEMA`, `BLOCK_LIST_DRAW_SCHEMA`, and `BLOCK_EMBED_DRAW_SCHEMA`, each of which `createFormConfig` derives a form from. The `columns` of the cards block is `"auto" | "1" | "2" | "3" | "4"`, strings where the counts were numbers. `zod` is a dependency of the package.

  In `@zoobzio/nuxt` an adapter's `label` and `description` resolve through the app's prosary service as `createBlocks` builds the service, and an adapter takes an `icon`.

- [`e755620`](https://github.com/zoobzio/foundation/commit/e7556201b2fac04906e331684bf3546cfdf3f3ae) Thanks [@zoobzio](https://github.com/zoobzio)! - `@zoobzio/blocks` is a new headless service: a page as a list of block configs, drawn as rows. A block is `{ id, type, payload, draw, settings }`, data that survives JSON. `type` names an adapter, `payload` is the query the adapter's `fetch` answers with what its renderer draws, and `draw` is the block's settings over the adapter's, which lie over the renderer's own. An adapter is tied to one renderer and reads its payload through a Zod schema. `Renderers` and `Adapters` are interfaces an app extends by declaration merging, so a block, its payload, and its draw are typed by its discriminator. `init` and `fetch` answer every block together and hold each answer in the state container, keyed by block id, with where the block stands (`idle`, `pending`, `ready`, `failed`); a block that fails is marked and the rest are left, or the fetch rejects where its `failure` setting is `throw`. `load`, `insert`, `move`, `remove`, and `update` edit the list, and a block whose `watch` setting is on is fetched again as its payload changes.

  The Vue `blocks.vue` renders one: a row per block, each drawn by the renderer its adapter names. The package ships five renderers and adds them to `Renderers`: `block-prose.vue` (a hast tree, through `@prosary/vue`), `block-hero.vue`, `block-cards.vue`, `block-list.vue`, and `block-embed.vue`. A `renderers` prop adds an app's own. `useBlocks` is its view model, `defineBlocks` its definition. The Nuxt layer adds `createBlocks` and `accessBlocks`, the `blocks:*` hooks, and the wrapped `Blocks` and renderers, with NuxtLink under their links and the app's `Prose` under their rich text. What a page fetched as it was built comes to the visitor in the store, and is not fetched again.

- Updated dependencies [[`f290b36`](https://github.com/zoobzio/foundation/commit/f290b364a80242ceefd266f6d97254322eac4fdf)]:
  - @zoobzio/kit@0.1.14
