---
"@zoobzio/vue": patch
---

The block editor offers the settings of a block over a dataset. Its form had the `draw` of a prose, a hero, a cards, a list, and an embed block alone, so a calendar, a timeline, a table, an explorer, or a browser block had no "Appearance" group, and saving one cleared the `draw` it stored. The blocks and the editor now read one list, `BLOCK_DRAW_SCHEMAS`, so a renderer the blocks draw is one the editor edits.

`BLOCK_TABLE_DRAW_SCHEMA` takes a `pageSize` that is a count alone: a block that stores none has the dataset's own, and `"default"` is no longer stored.
