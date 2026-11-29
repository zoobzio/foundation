---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
"@zoobzio/prose": patch
---

`block-editor.vue` edits the list of a blocks service. A panel lists a card per block beside the blocks themselves, drawn from the list as it stands. The button over the cards opens a dialog listing the service's `roster`, and picking an adapter opens the form of a new block of its type; a card's buttons edit and remove its block, and its grip drags it to another place through `useDrag`. A block is added and edited in a dialog, through a form `createFormConfig` derives from its adapter's schema, as a group over the block's `payload`, and its renderer's `draw` schema, as a group over the block's `draw`. Nothing is stored until the form is saved; the block is then inserted or updated and fetched, so the preview draws it. The editor owns no list and stores nothing: the app saves `service.blocks`. `defineBlockEditor` creates its definition, and `blockFormConfig`, `blockFormData`, `blockPatch`, and `blockDraft` in `utils/blocks` are the form of a block on its own.

The Nuxt layer adds the wrapped `BlockEditor`: the layer's `Blocks`, `Dialog`, and `Form` behind its parts, the `drag` icon on a card's grip, an adapter's `icon` in the picker, and its text from the contract. `@zoobzio/prose` adds the `blockEditor` messages.
