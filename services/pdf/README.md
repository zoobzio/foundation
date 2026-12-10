# @zoobzio/pdf

Headless PDF viewer service. Pure TypeScript, no framework dependency;
built on [EmbedPDF](https://www.embedpdf.com) and PDFium.

Owns: one document, the feature set it is viewed with, the commands, and
the snapshot a view reads (status, pages, page, zoom, rotation, tool,
search, outline, annotations). Delegates: the document's form (`read` and `write`), the
engine, what the place it runs in lends it (`host`), any EmbedPDF plugins
beyond the feature set (`plugins`), and state storage (the container). The
viewer builds and runs with no DOM: it opens, walks, searches, and saves a
document with nothing drawn, and a view draws the pages through
`context.kernel`.

## Usage

```ts
import { PdfService, createPdfState, url } from "@zoobzio/pdf";
import { localEngine } from "@embedpdf/engine";

const engine = localEngine(); // one for the whole app

const viewer = new PdfService("contract", { print: false }, createPdfState(), {
  ...url,
  engine,
});

await viewer.load("/files/contract.pdf"); // an address, through the reader
viewer.go(3); // pages are counted from one
viewer.next();
viewer.scale("fit-width"); // a fit mode
viewer.scale(1.5); // or a level
viewer.zoomIn();
viewer.rotate(); // the view, a quarter clockwise; the document is untouched
viewer.use("pan"); // the pointer's tool: `pointer` or `pan`
await viewer.find("indemnity", { word: true }); // the number of hits
viewer.hit("next"); // moves to it and brings it into view
await viewer.contents(); // reads the outline into `outline`
viewer.follow(viewer.outline[0].key);
viewer.use("highlight"); // an annotation tool: the pointer now makes one
viewer.pick(viewer.annotations[0].key); // selects it and brings it into view
await viewer.note(viewer.annotations[0].key, "Check this"); // its text
await viewer.erase(); // the ones selected, or one by key
viewer.can.next(); // false on the last page
const file = await viewer.save(); // bytes, through the writer
await viewer.close();
await viewer.destroy(); // the kernel; the engine stays up
```

## The engine

The engine is EmbedPDF's, and the consumer's to create: `localEngine()`
from `@embedpdf/engine`, once for the app. Creating it does nothing; it
starts PDFium on the first `load`, in a Web Worker in a browser and in the
process itself in Node, where the service runs just the same. The service
borrows the engine and never destroys it, so one serves every viewer.

## Config

Pure data: which features the viewer offers. Every feature is on unless
turned off.

| Key           | Off removes                                         |
| ------------- | --------------------------------------------------- |
| `selection`   | selecting the document's text                       |
| `search`      | search; `find()` answers zero                       |
| `links`       | the document's own links                            |
| `outline`     | the table of contents; `contents()` answers `false` |
| `annotations` | the annotation tools and the list of annotations    |
| `print`       | printing; `print()` is refused                      |
| `save`        | taking the document out; `save()` rejects           |

Pages, zoom, rotation, and the pointer's tools are not features: they are
the viewer.

## Readers and writers

The viewer opens EmbedPDF's own source (bytes, or an address it
downloads) and saves bytes. A **reader** turns a source in the consumer's
form into the first; a **writer** turns the second into the consumer's
form. Both are synchronous, and both receive the viewer's `context`: its
kernel and plugins.

```ts
type Reader<I> = (source: I, context: Context) => Source;
type Writer<O> = (document: Uint8Array, context: Context) => O;
```

The package carries two codecs:

| Codec   | Reads                            | Writes |
| ------- | -------------------------------- | ------ |
| `bytes` | a `Uint8Array` or `ArrayBuffer`  | bytes  |
| `url`   | an address, downloaded on `load` | bytes  |

The kit's `compose` chains the consumer's own steps before or after one:

```ts
import { compose } from "@zoobzio/kit";
import { bytes, url } from "@zoobzio/pdf";

const read = compose((file: Attachment) => file.href, url.read);
const write = compose(bytes.write, (data) => new Blob([data]));
```

What is opened and what is saved differ in form, so this codec is the
package's own pair of steps, not the kit's `Codec`, which turns around
one form.

## Loading

`load` is asynchronous, as opening goes through the engine. It resolves
`true` once the document shows, or waits for its password (`status` is
then `locked`, and `unlock(password)` opens it), and `false` where it
failed or was overtaken. A failure does not reject: it lands in `status`
and `error` and emits `failed`, since a view shows it either way. Only the
reader's own throw reaches the caller.

The viewer holds one document. A `load` closes the one that was open, and
a `load` or a `close` made while another `load` is out overtakes it: the
last one asked for is the one that shows.

## Annotations

The annotation tools are tools of the pointer, beside `pointer` and `pan`:
`use("highlight")`, `underline`, `strikeout`, and `squiggly` mark the text
that is then selected (they need `selection`); `ink` draws freehand;
`free-text` puts a box of text on the page; `note` pins a note; `square`,
`circle`, and `line` draw shapes; and EmbedPDF's other tools (`polygon`,
`stamp`, `redact`, …) answer to their ids the same way. `can.use(tool)`
says whether one applies, and `can.annotate()` whether the document may be
annotated at all. A view draws them, and takes the pointer, with
`AnnotationLayer` of `@embedpdf/vue/annotation`.

`annotations` lists what the document holds, the file's own and the ones
made here, in drawing order: each with its `key`, its `page` counted from
one, its `kind` as the document names it (`highlight`, `ink`, `free-text`,
`text` for a note), the `text` it carries, its `author`, and whether it is
`selected`. Replies, links, and a form's fields are left out.
`pick(key)` selects one and brings it into view, and `pick(null)` selects
none; `note(key, text)` sets its text; `erase(key)` deletes it with its
replies, and `erase()` the ones selected. Annotations are written into the
document, so `save()` and a download carry them.

Anything further (styles, replies, review states, undo with
`@embedpdf/plugin-history`) is EmbedPDF's own API, reached through
`context.kernel` with `AnnotationToken` of `@embedpdf/plugin-annotation`.
To configure the plugin, turn `annotations` off and pass
`annotationPlugin(config)` in `plugins`; the service's commands then
answer `false`, and the kernel's capability is the consumer's to drive.

## The host

`host` is what the place the viewer runs in lends it: the clock its motion
runs on, the print dialog, the measuring of text, and the fetch a `url`
source downloads through. In a browser these are `browserClock()`,
`browserPrinter()`, and `browserTextMeasurer()` of `@embedpdf/web`;
`@zoobzio/vue` gathers them as `pdfHost()`. With none, motion runs on
timers, nothing prints (`can.print()` is `false`), and the global `fetch`
downloads.

`stage` is EmbedPDF's own settings of the stage (layout, spread, gaps,
alignment, `scrollBehavior`), passed through untouched.

## The state container

The service reads and writes the `state` container: `status` and `error`;
the `revision`, which counts every document shown; `pages` and the current
`page`, counted from one; `zoom`, its `mode`, and the view's `rotation`;
the pointer's `tool`; `selected`, whether text is; the `search` (its
query, status, hits, and the active hit, counted from one); the rows of
the `outline`; and the `annotations`. The document is not in it. The kernel says when anything
of its own changed, and the service writes each field that then differs,
so a change that moved nothing a view reads writes nothing. `can` mirrors
the commands by name (`can.next`, `can.previous`, `can.zoomIn`,
`can.zoomOut`, `can.use`, `can.find`, `can.annotate`, `can.print`,
`can.save`), each
reading the fields its answer follows first, so a toolbar bound to a
reactive container disables a tool as the document moves.

```ts
createPdfState(); // plain: tests, Node
reactive(createPdfState()); // Vue
useState(`pdf-${id}`, () => createPdfState()).value; // Nuxt, shared by id
```

Each service holds its own kernel. Two services over one container would
each write what its own document says, so one viewer per id. `load` must
run where the viewer runs: a status carried across SSR says nothing about
a document on the other side.

The stage lays the pages out in a box it is told. A view's stage tells it
as it mounts and resizes; with no view, `resize({ width, height })` does,
and until then a page asked for is not gone to.

## Middleware

`options.get.state.<field>` and `options.set.state.<field>` receive the
value of the field and return the value the service uses. A missing slot
passes the value on.

## Events

`on(event, listener)` subscribes. Listeners run in subscription order,
after the write lands. The return value removes the listener.

- `change`: a field of the container was written. `{ field, before, after }`, narrowed by `field`.
- `loaded`: a document opened and shows. `{ id, revision, pages }`.
- `failed`: a document could not be opened. `{ id, error }`.
- `closed`: the document was closed, by `close` or `destroy`. `{ id }`.

```ts
const off = viewer.on("change", (change) => {
  if (change.field === "page") remember(change.after);
});
```
