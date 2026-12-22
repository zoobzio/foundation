# @zoobzio/pdf

## 0.1.19

### Patch Changes

- Updated dependencies []:
  - @zoobzio/kit@0.1.19

## 0.1.18

### Patch Changes

- [`e37c8f2`](https://github.com/zoobzio/foundation/commit/e37c8f2ce53e892591627e7159a5d5327d9aa98f) Thanks [@zoobzio](https://github.com/zoobzio)! - Annotations in the PDF viewer, over EmbedPDF's annotation plugin.

  `@zoobzio/pdf` gains the `annotations` feature, on unless turned off. The annotation tools are tools of the pointer (`use("highlight")`, `underline`, `strikeout`, `squiggly`, `ink`, `free-text`, `note`, `square`, `circle`, `line`, and EmbedPDF's others). The container gains `annotations`, the document's annotations in drawing order (key, page, kind, text, author, selected); `pick(key)` selects one and brings it into view, `note(key, text)` sets its text, `erase(key?)` deletes one or the ones selected, and `can.annotate()` says whether the document may be annotated. Annotations are written into the document, so `save()` carries them.

  `@zoobzio/vue`'s `pdf.vue` gains an `annotations` tool in its toolbar, which opens a panel at the far side of the pages from the outline, inside a `Transition` named `f-data-pdf-slide`: the annotation tools, then a row per annotation that picks it, holds its text, and deletes it. The pages draw EmbedPDF's `AnnotationLayer`; Delete and Backspace delete the selection, and Escape hands the pointer back. `usePdf` gains `annotated`, `annotate`, and `markers`, `utils/pdf` gains `pdfMarkers` and `pdfKind`, and `pdfTools` now takes `annotated` and `annotate` in its options.

  `@zoobzio/nuxt`'s `Pdf` wrapper draws the panel's tools as icons and reads its text in the visitor's locale, with `PDF_KIND_TEXT` for an annotation's kind. `@zoobzio/prose` gains the `pdf.*` messages of the panel, and `@zoobzio/icons` the aliases `annotate`, `circle`, `draw`, `highlight`, `line`, `note`, `square`, `squiggly`, and `text-box`.

- [`4cb1cca`](https://github.com/zoobzio/foundation/commit/4cb1cca126f2fb05b3afe825b59633439e7d4102) Thanks [@zoobzio](https://github.com/zoobzio)! - A PDF viewer, built on EmbedPDF.

  `@zoobzio/pdf` is a new headless service: one document over an EmbedPDF kernel and the engine the consumer lends (`localEngine()` of `@embedpdf/engine`, one for the app). Its config is a feature set (`selection`, `search`, `links`, `outline`, `print`, `save`), each on unless turned off. `load(source)` opens through the reader and resolves once the document shows, waits for its password, or failed, which `status` and `error` then say; `save()` gives the document through the writer; the `bytes` and `url` codecs come with it. `go`, `next`, `previous`, `scale`, `zoomIn`, `zoomOut`, `rotate`, and `use` walk the view, `find` and `hit` search it, and `contents`, `expand`, and `follow` read and walk the outline. The state container holds what a view reads (status, pages, page, zoom, mode, rotation, tool, search, outline), written only where the kernel's own state moved, and `can` mirrors the commands. It runs with no DOM, in Node as in a browser.

  `@zoobzio/vue` gains `pdf.vue`, `usePdf`, `definePdf`, and `utils/pdf` (`pdfTools`, `pdfGroups`, `pdfHost`, `pdfDownload`): a toolbar grouped as a viewer's is, a pager, a zoom readout, a search, the outline's panel, and the pages, drawn by `@embedpdf/vue` over the service's kernel, in a browser, once a document shows.

  `@zoobzio/nuxt` gains `createPdf`, `accessPdf`, the `pdf:loaded`, `pdf:failed`, and `pdf:closed` hooks, and the `Pdf` wrapper, whose tools are icons named in the visitor's locale. `@zoobzio/prose` gains the `pdf.*` messages, and `@zoobzio/icons` the aliases `download`, `fit-page`, `fit-width`, `outline`, `pan`, `pointer`, `print`, `rotate`, `zoom-in`, and `zoom-out`.

- Updated dependencies []:
  - @zoobzio/kit@0.1.18
