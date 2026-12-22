---
"@zoobzio/kit": patch
"@zoobzio/timeline": patch
"@zoobzio/gallery": patch
"@zoobzio/prose": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

A gallery: records as cards, the first of them leading the rest, a page at a time and added to. `@zoobzio/gallery` is its headless service, read through the fetch a table is and over the records dataset a table reads, `openGalleryDataset` opening one; a sort, a search, and a refresh each start over from the first page. `gallery.vue` draws it, told what stands where on a card by its `card` prop, typed by the record, and `block-gallery.vue` is the `gallery` renderer over a dataset by its name. The layer has `createGallery`, `accessGallery`, `defineGalleryBlock`, and `GALLERY_VIEW_SCHEMA`. The kit's loader has `more`, the further batch of a service that names a `next` and an `append`, which the timeline's `loadMore` now runs on.
