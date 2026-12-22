# services/

Framework-free headless services. Each one owns a data machine and delegates
data loading and state storage to the caller; the mechanisms they share (the
event emitter, the state container proxy, and their types) live in
[`@zoobzio/kit`](../packages/kit/).

| Package                            | Description                                                                                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`@zoobzio/query`](./query/)       | Query service: committed text and field filters over a field schema, plus a draft that composes them           |
| [`@zoobzio/sync`](./sync/)         | Sync service: a polling interval a visitor sets, the mark of the last sync, the loop that polls since          |
| [`@zoobzio/search`](./search/)     | Search service: records read into an index as they are added, free text and field filters, snapshots           |
| [`@zoobzio/dataset`](./dataset/)   | Dataset service: records built ahead, of three kinds the services share, loaded once, and the search of them   |
| [`@zoobzio/browser`](./browser/)   | Browser service: folder trail navigation, file sort, selection, search, action joins                           |
| [`@zoobzio/explorer`](./explorer/) | Explorer service: a folder tree a branch at a time, expand and collapse, sort, selection, search, datasets     |
| [`@zoobzio/form`](./form/)         | Form service: payload, per-key validation, touched tracking, submit lifecycle                                  |
| [`@zoobzio/table`](./table/)       | Table service: a TanStack Table over a state container, server paging and sort, search filters, datasets       |
| [`@zoobzio/editor`](./editor/)     | Editor service: one rich text document over tiptap, a feature set, commands, json/html/hast codecs             |
| [`@zoobzio/code`](./code/)         | Code service: one text document over CodeMirror, history, the consumer's extensions, text codec                |
| [`@zoobzio/pdf`](./pdf/)           | PDF service: one document over EmbedPDF, pages, zoom, rotation, search, outline, annotations, bytes/url codecs |
| [`@zoobzio/calendar`](./calendar/) | Calendar service: JSCalendar entries over a range, recurrence, occurrences, scoped changes                     |
| [`@zoobzio/timeline`](./timeline/) | Timeline service: records in the order of their time, a batch at a time by cursor, grouped by day              |
| [`@zoobzio/gallery`](./gallery/)   | Gallery service: records as cards, the first leading, a page at a time and added to, sort, search, datasets    |
| [`@zoobzio/views`](./views/)       | Views service: saved payloads over a Zod schema, the active view, drift from it, save and delete               |
| [`@zoobzio/blocks`](./blocks/)     | Blocks service: a list of block configs, each a query its adapter answers with what a renderer draws           |
| [`@zoobzio/pages`](./pages/)       | Pages service: the tree of a site's pages, the open page, its kind and regions, drift, save and move           |

Each service has its own README with usage, the state container contract,
middleware, and events. The editor, the code service, and the pdf service
are the three backed by a dependency: the editor owns a tiptap editor with
no DOM, and its codecs turn the documents a consumer holds into the editor's
and back; the code service owns a CodeMirror state with no view, and the
consumer's own CodeMirror extensions decide language, theme, and keymaps;
the pdf service owns an EmbedPDF kernel over an engine the consumer lends,
opens and saves through its codecs, and leaves the drawing of the pages to
a view. The calendar
holds JSCalendar entries and expands and edits them through
[`@zoobzio/time`](../packages/time/), and searches through a query over the fields its config
declares; the timeline holds the consumer's own records, and searches the same way. The gallery holds the consumer's own records too, read through the fetch a table is, and adds each page to the ones it holds where a table moves between them. The table, the browser, the explorer, the calendar, the timeline, and the gallery keep what they hold alive
through a sync, where their wiring names a `refresh` to poll. The views hold no payload of their own: they sit over a table,
a browser, an explorer, a calendar, a timeline, or a gallery, whose `snapshot` and `restore` they read and
apply through. The blocks hold a list of block configs and what each one's adapter fetched for it: they draw nothing, and name a renderer by its key alone. The pages hold the tree of a site's pages and a draft of the one that is open, whose regions are each a list the blocks hold: they store nothing, and every read and write is an action of their wiring. The table, the
form, the browser, the explorer, the pdf viewer, the calendar, the timeline, the gallery, the views, the blocks, and the pages render through [`@zoobzio/vue`](../integrations/vue/),
and their Nuxt wiring lives in [`@zoobzio/nuxt`](../integrations/nuxt/) as
`stores/<name>.ts` and `factories/<name>.ts`.
