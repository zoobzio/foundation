---
"@zoobzio/blocks": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
"@zoobzio/prose": patch
---

A block is edited where it is drawn. An adapter takes a `write`, the other way of its `fetch`: the payload as it is stored and the members that were edited of what the renderer draws, answered with the whole payload; the blocks service gains `write(id, props)`, which stores it as `update` does and answers `false` for an adapter with none. In vue, a renderer registered as `editable` whose block's adapter has a `write` is handed `editing` by blocks that are `editing`, and what it emits as `edit` is written back and fetched again; `BlockView` carries `editable`. The hero block is the first: while `editing`, a press on its body opens the editor over the text, and its picture opens a popover holding the new `block-media-input.vue`, a v-model over `{ src, alt }` that names a picture by its address. It gains the `editing` prop, the `edit` emit, the `editor`, `mediaTrigger`, `mediaPopover`, and `mediaInput` passthrough parts, and the `mediaEmpty` and `mediaInput` slots; an app's own picker, an upload, say, stands in through `pt.mediaInput.as`. The Nuxt layer writes in its own `Editor`, adds `BlockMediaInput`, and reads the labels in the visitor's locale, under the new `blockMedia` messages of the prose contract.
