# @zoobzio/blocks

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
