---
"@zoobzio/blocks": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

Blocks describe themselves to a builder. An adapter takes a `label` and a `description`, declared on the `AdapterMeta` interface so a layer adds to them, and the service's `roster` is the adapters on offer, each under its `type`, frozen and in the order given. `Adapter` is now an interface.

In `@zoobzio/vue` a renderer is held as `{ component, draw }`: the component, and the Zod schema of a `draw` as a block stores it. The `renderers` prop of `blocks.vue` and of `useBlocks` takes entries of that shape where it took components, laid over the package's member by member, so `{ prose: { component: Mine } }` takes the place of the prose block and keeps its schema; `blockRenderers` is that laying over. The schemas of the five renderers are `BLOCK_PROSE_DRAW_SCHEMA`, `BLOCK_HERO_DRAW_SCHEMA`, `BLOCK_CARDS_DRAW_SCHEMA`, `BLOCK_LIST_DRAW_SCHEMA`, and `BLOCK_EMBED_DRAW_SCHEMA`, each of which `createFormConfig` derives a form from. The `columns` of the cards block is `"auto" | "1" | "2" | "3" | "4"`, strings where the counts were numbers. `zod` is a dependency of the package.

In `@zoobzio/nuxt` an adapter's `label` and `description` resolve through the app's prosary service as `createBlocks` builds the service, and an adapter takes an `icon`.
