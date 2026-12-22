---
"@zoobzio/gallery": patch
"@zoobzio/timeline": patch
"@zoobzio/calendar": patch
"@zoobzio/browser": patch
"@zoobzio/explorer": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A plain search, and a refresh a block opts into. `text-search.vue` is a debounced input over a query's free text: the table, the gallery, the timeline, the calendar, the explorer, and the browser draw it in place of the autocomplete under `searchMode="text"`, through their `searchText` part. The gallery, the timeline, the calendar, the browser, and the explorer take a `refreshable` config, as the table takes its `refresh` permission, and draw no refresh without it. A dataset block's `draw.search` is now `{ show, mode }`, where it was a boolean, which is still read as `show`; its `draw.refresh` is whether the refresh is drawn, and is off by default.
