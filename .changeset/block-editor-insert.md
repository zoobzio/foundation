---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

The block editor adds a block anywhere in the list: between a block and the next stands an insert button, which opens the picker for a block that goes there, and the button under the blocks still adds at the end. The vue editor gains the `insert` passthrough part, the `between` and `insertLabel` slots, whose scope carries the `index`, an `index` on `BlockEditing`, and a place for `ctx.pick(index?)`. The Nuxt layer draws both buttons as the `add` icon, with the label as each button's accessible name and its `title`.
