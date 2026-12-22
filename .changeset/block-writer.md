---
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
---

`useBlockWriter` is the writing of a block's rich text where it is drawn, taken out of the hero block: the editor that opens over the text while the block is `editing`, `write` and `done`, which open and close it, and `opener`, what the text's element carries, so it is pressed or entered to open and closes on Escape or a press outside. A renderer of an app's own that is `editable` writes its text with it. `BlockWriter` is the editor's service, which `BlockHeroEditor` now names, and `BlockWriterSurface` what draws it. The hero block is as it was.
