---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
"@zoobzio/prose": patch
---

A table of contents, and the prose block's `toc` setting.

`@zoobzio/vue` gains `toc.vue`, `useTocSpy`, `defineToc`, and `utils/toc` (`tocEntries`, `tocVisible`): `entries` listed flat under a `label`, each an anchor to its heading and carrying `data-depth`, with `data-active` on the entries whose sections are on screen and a marker sized and moved to run beside them. `offset` is how much of the top of the page is covered, the document's `scroll-padding-top` where left out.

The prose block's `draw` gains `toc`, off by default and in `BLOCK_PROSE_DRAW_SCHEMA`, so a builder's form offers it. With it the block draws the table of contents of its tree's headings (`h1` to `h3`, at the top level, each with an `id`) in an `aside` before the text, the text in a `div` of its own, and carries `data-toc` for a stylesheet to set the two side by side. Without it, and for a text with no heading to list, the block draws as it did. `pt.toc` and the `toc` slot reach and replace the table of contents, and `ctx.entries` holds what it lists.

`@zoobzio/nuxt` gains the `Toc` wrapper, whose entries are NuxtLinks under a label in the visitor's locale, and draws the prose block's through it. `@zoobzio/prose` gains the `toc.label` message.
