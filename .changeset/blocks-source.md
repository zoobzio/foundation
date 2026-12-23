---
"@zoobzio/blocks": minor
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A page's draft is the one place a region's list is held. The blocks service takes a `source` among its actions, `{ read, write }`: where it has one it reads its list there on each access, writes every edit of the list there, and keeps no copy, so its container holds what was fetched alone. Asked of every block, `refresh` drops what is held of a block that left the list, as a list a source holds changes under the service.

The page hands each region's service the draft as its source, where it kept the two lists in step both ways: an edit through a region's service is the pages service's `fill`, and nothing is synced. `pageRegionSync` and `pageBlocks` are gone, `pageRegionSource` is the source of a region, and `pageRegionFetch` takes the service alone.

What changes for an app:

- A `blocks` of the app's own, on `Page` or `usePage`, is handed `{ id, name, scope, source, context }`, where it was handed the list as `blocks`: it hands the `source` on to the service it makes, and no longer seeds a container with the list.
- A region's store in the Nuxt layer, `blocks-page-<page id>-<region>`, holds no list. A builder edits a region through the region's own service, on the page's context as `regions[].service`, or through one made over the same `source`; a service made over the store alone edits a list nothing reads.
