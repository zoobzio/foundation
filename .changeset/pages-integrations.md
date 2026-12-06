---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

`@zoobzio/vue` has `Page`, which renders a `@zoobzio/pages` service, and `@zoobzio/nuxt` the store and the factory of one, with `Page` wrapped.

`Page` takes the `service` and draws the draft of the page it has open, through `layouts`, the component that draws each kind. A layout is handed the config, through the kind's schema, and the list of each region, and places a region by rendering the slot of its name. A draft that cannot be drawn renders the `unread` slot, with the stage that failed: `kind`, `config`, or `layout`, for a kind no layout draws. The page relays the service's events as emits.

Each region is a list a blocks service holds. `Page` makes one per region and per page over its `adapters`, keeps it with the list as the draft changes, and fetches what nothing is held for yet, before a server sends the page too. `blocks` makes a region's service where the app holds the state. `usePage` is the view model on its own, and `definePage` the definition.

In the layer, `createPages(id, options)` returns the composable of a pages service over `accessPages(id)`, a `useState` record that carries the tree and the open page to the visitor, with the service's events on the hook bus as `pages:*` and each kind's `label` and `description` resolved in the visitor's locale. The layer's `Page` draws each region through its `Blocks`, over a service built as `createBlocks` builds one, on the store `blocks-page-<page id>-<region>`.
