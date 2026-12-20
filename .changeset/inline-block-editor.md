---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

The block editor edits the blocks in place, under a bar of actions over each.

`block-editor.vue` no longer draws a panel of cards beside a preview. It draws the blocks themselves, each row with a bar over it: the grip the block is dragged by, what it is called, and its `edit` and `remove` buttons. The row is what is dragged and dropped on, and the add button stands under the blocks. The dialogs, the form of a block, and what is stored are as they were.

Breaking, for a consumer that reached the old layout:

- The parts `panel`, `cards`, `card`, and `preview` are gone. `row` is a block's row and `bar` its bar; a `pt` handed to the `blocks` part is laid over the editor's rows.
- The slot `card` is `bar`, and `header` is `footer`.
- The classes `f-block-editor-panel`, `f-block-editor-cards`, `f-block-editor-card`, and `f-block-editor-preview` are gone, for `f-block-editor-row`, `f-block-editor-bar`, and `f-block-editor-footer`. A stylesheet floats the bar over its row.

`blocks.vue` gains `editing`: the root carries `data-editing` while it is set, which the editor sets.

`@zoobzio/nuxt`'s `BlockEditor` follows: the layer's `Blocks` are what is edited.
