---
"@zoobzio/pdf": patch
"@zoobzio/vue": patch
"@zoobzio/nuxt": patch
"@zoobzio/prose": patch
"@zoobzio/icons": patch
---

A PDF viewer, built on EmbedPDF.

`@zoobzio/pdf` is a new headless service: one document over an EmbedPDF kernel and the engine the consumer lends (`localEngine()` of `@embedpdf/engine`, one for the app). Its config is a feature set (`selection`, `search`, `links`, `outline`, `print`, `save`), each on unless turned off. `load(source)` opens through the reader and resolves once the document shows, waits for its password, or failed, which `status` and `error` then say; `save()` gives the document through the writer; the `bytes` and `url` codecs come with it. `go`, `next`, `previous`, `scale`, `zoomIn`, `zoomOut`, `rotate`, and `use` walk the view, `find` and `hit` search it, and `contents`, `expand`, and `follow` read and walk the outline. The state container holds what a view reads (status, pages, page, zoom, mode, rotation, tool, search, outline), written only where the kernel's own state moved, and `can` mirrors the commands. It runs with no DOM, in Node as in a browser.

`@zoobzio/vue` gains `pdf.vue`, `usePdf`, `definePdf`, and `utils/pdf` (`pdfTools`, `pdfGroups`, `pdfHost`, `pdfDownload`): a toolbar grouped as a viewer's is, a pager, a zoom readout, a search, the outline's panel, and the pages, drawn by `@embedpdf/vue` over the service's kernel, in a browser, once a document shows.

`@zoobzio/nuxt` gains `createPdf`, `accessPdf`, the `pdf:loaded`, `pdf:failed`, and `pdf:closed` hooks, and the `Pdf` wrapper, whose tools are icons named in the visitor's locale. `@zoobzio/prose` gains the `pdf.*` messages, and `@zoobzio/icons` the aliases `download`, `fit-page`, `fit-width`, `outline`, `pan`, `pointer`, `print`, `rotate`, `zoom-in`, and `zoom-out`.
