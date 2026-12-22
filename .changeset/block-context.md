---
"@zoobzio/blocks": minor
"@zoobzio/vue": minor
"@zoobzio/nuxt": minor
---

Blocks are fetched in a context. A blocks service takes a `context` action, what was captured of where its blocks are drawn, and an adapter names what it reads of it in a `context` schema: its `fetch` is handed what the schema yields as a second argument, a block drawn where the context has not what its adapter reads fails at the new `context` stage, and `refresh()` fetches a block again when what its adapter reads has moved. `Context` is a registry an app extends by declaration merging, as `Renderers` is.

What a block was last fetched with is held in its entry, as `asked`, and no longer by the service that fetched it: a service over a container another one filled, the visitor's over a server's, refreshes only what moved, where it fetched every block before. `init()` over an initialized container fetches the blocks that were fetched in another context, and a block fetched in another context holds no props while the fetch is out.

`Page` takes a `context` and hands it to each region's service through the seed, `Blocks` fetches a block again as what its adapter reads of the service's context changes, and `createBlocks` fetches in what the layer captures of the route, `{ path, params, query }`, with a `context` of its options laid over it.
