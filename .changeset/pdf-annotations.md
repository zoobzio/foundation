---
"@zoobzio/pdf": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
"@zoobzio/prose": patch
"@zoobzio/icons": patch
---

Annotations in the PDF viewer, over EmbedPDF's annotation plugin.

`@zoobzio/pdf` gains the `annotations` feature, on unless turned off. The annotation tools are tools of the pointer (`use("highlight")`, `underline`, `strikeout`, `squiggly`, `ink`, `free-text`, `note`, `square`, `circle`, `line`, and EmbedPDF's others). The container gains `annotations`, the document's annotations in drawing order (key, page, kind, text, author, selected); `pick(key)` selects one and brings it into view, `note(key, text)` sets its text, `erase(key?)` deletes one or the ones selected, and `can.annotate()` says whether the document may be annotated. Annotations are written into the document, so `save()` carries them.

`@zoobzio/vue`'s `pdf.vue` gains an `annotations` tool in its toolbar, which opens a panel at the far side of the pages from the outline, inside a `Transition` named `f-data-pdf-slide`: the annotation tools, then a row per annotation that picks it, holds its text, and deletes it. The pages draw EmbedPDF's `AnnotationLayer`; Delete and Backspace delete the selection, and Escape hands the pointer back. `usePdf` gains `annotated`, `annotate`, and `markers`, `utils/pdf` gains `pdfMarkers` and `pdfKind`, and `pdfTools` now takes `annotated` and `annotate` in its options.

`@zoobzio/nuxt`'s `Pdf` wrapper draws the panel's tools as icons and reads its text in the visitor's locale, with `PDF_KIND_TEXT` for an annotation's kind. `@zoobzio/prose` gains the `pdf.*` messages of the panel, and `@zoobzio/icons` the aliases `annotate`, `circle`, `draw`, `highlight`, `line`, `note`, `square`, `squiggly`, and `text-box`.
