# examples/nuxt

A fake app that extends the foundation Nuxt layer and renders a page each for
the rich text editor, the calendar, the timeline, the blocks, the pages, the browser, the explorer, the table, and the PDF viewer, with a mock stylesheet
over the layer's tokens. It is where a change to any of them is seen
working in a real app, with real styling, before it ships.

```sh
pnpm example:nuxt   # from the repo root, after pnpm build
```

Then open the printed address. A header shared by every page links to
each demo and switches the color scheme. The first page holds a `RichText` bound to
an HTML string, with the HTML shown beneath as it changes. `/calendar`
holds a `Calendar` over a fake backend, an array in memory dated around
today: recurring events, an occurrence that moved and one that is off,
all-day spans, and a task. Selecting an occurrence shows it as the
JSCalendar object it is, with buttons that rename or remove the one
occurrence, it and every later one, or the whole entry. `/timeline` holds
a `Timeline` over another fake backend, a commit history dated back from
now: a card per commit under the day it was made, the latest first,
twelve at a time, with the button under them loading the next batch. The
search filters by message and by author, and a button pushes a commit to
the backend and reads the history again from the top. `/blocks` holds a
page drawn from stored data: a list of block configs over a fake backend,
each answered by its adapter and drawn by the renderer the adapter is tied
to, a hero, prose, cards, a list, and an embed, and a gallery over the
sermon archive's dataset, the first sermon leading the rest. The blocks are fetched as
the page is built and come to the visitor with it. `/blocks` is the page as a visitor reads it, `Blocks` alone.
`/blocks/edit` holds a `BlockEditor` over the same list, so what is
edited there is what `/blocks` draws, until a reload starts again from
the stored list: the page as it is drawn, with a bar over each block. A
bar's buttons edit and remove its block and its grip drags it to another
place; the button under the page adds a block from the adapters on offer.
A block is added and edited in a dialog, through the form its adapter's
schema and its renderer's derive, and the page is drawn again as the form
is saved. The list as it would be stored is shown beneath. `/site` holds a
site of pages over a fake backend, a few records in memory behind the
actions an API over the pages would answer: a menu of the tree, and the
page at the address, opened and drawn as the page is built, its blocks
with it. `/site/about` and `/site/sermons` are made as a `split`, which
draws two regions, and the rest as a `stack`, which draws one. What is
drawn is the draft of the open page: the bar over it makes the draft the
other kind, which keeps every region, reverts it, saves it over the
revision that was read, and publishes or unpublishes the page, and the
draft as it would be stored is shown beneath. `/site/events` is a draft,
and `/site/about/team` is on the site only while `/site/about` is.
`/browser` holds a
`Browser` over a fake backend, a folder tree in memory: the search and the
sort menu in its toolbar, the trail and the listing's counts as the head of
its table, folders that show their total size and latest change in the
files' columns, file actions that delete and a bulk action that deletes
the selected files and folders. Its `fetch` matches the
search within the current folder alone, and the params the next fetch is
handed are shown beneath: try `"logo"`, `Kind: Image`, or `Size: over 10`
(megabytes), then open a folder and watch the search clear. `/explorer`
holds an `Explorer` over the same fake backend, read through the same
fetch contract: the assets as one tree, where a folder opens in place and
fetches its own branch, several at once. Its search holds across the tree,
and its `fetch` keeps each folder that leads to a match, so a visitor
opens their way to it; file, folder, and bulk actions delete, and what the
explorer holds (the open folders, the branches, the fetches that are out)
is shown beneath. `/table` holds
a `Table` over a fake backend, an array of orders in memory that its
`fetch` narrows, sorts, and pages: the search (the `/` key focuses it), the
column manager and refresh in its toolbar (a menu, as the table has a
`refresh` that answers whether an order changed since its page was read:
refresh now, or pick the interval the table keeps itself up to date on),
headers that sort, drag to
reorder, and resize at their edge, row and bulk actions that refund and
delete, and the pagination beneath. The params the next fetch is handed are
shown under it: try `"hopper"`, `Status: Shipped`, or `Total: over 300`.

## Layout

```
app/layouts/default.vue     — the shared header: the demos and the scheme
app/pages/index.vue         — the editor and its output
app/pages/calendar.vue      — the calendar and the selected occurrence
app/pages/timeline.vue      — the timeline and the selected commit
app/pages/site/[[...path]].vue — the site: its menu, the open page, and its draft
app/pages/browser.vue       — the browser and its fetch params
app/pages/explorer.vue      — the explorer and what it holds
app/pages/table.vue         — the table and its fetch params
app/pages/pdf.vue           — the PDF viewer and its state
app/composables/team.ts     — the calendar's factory and its fake backend
app/composables/history.ts  — the timeline's factory and its fake backend
app/composables/site.ts     — the pages' factory, its two kinds, and its fake backend
app/components/page-*.vue   — the layouts of the two kinds
app/composables/assets.ts   — the browser's and the explorer's factories and their one fake backend
app/composables/orders.ts   — the table's factory and its fake backend
app/composables/manual.ts   — the PDF viewer's factory, its engine, and the manual it writes
app/assets/css/app.css      — the page shell, on aurora's tokens
app/assets/css/editor.css   — the editor: toolbar, tools, separators, content
app/assets/css/calendar.css — the calendar: toolbar, grid, agenda, occurrences
app/assets/css/timeline.css — the timeline: search, groups, cards, load more
app/assets/css/gallery.css  — the gallery: search, sort, the leading card, the grid, load more
app/assets/css/pages.css    — the page, the two layouts, and the demo's menu and bar
app/assets/css/browser.css  — the browser: search, sort, head, rows, checkboxes
app/assets/css/explorer.css — the explorer: toolbar, tree rows, cells, checkboxes
app/assets/css/table.css    — the table: search, columns, headers, rows, pagination
app/assets/css/pdf.css      — the PDF viewer: toolbar, search, outline, the annotations' slide-out, and the stage's height
nuxt.config.ts              — extends @zoobzio/nuxt, loads the stylesheets
```

The layer ships no CSS of its own beyond a reset: every `f-*` class is a
bare hook. `editor.css`, `calendar.css`, `timeline.css`, `gallery.css`, `browser.css`, `explorer.css`, `table.css`, and `pdf.css` are
one way to bind them, and the shape another app would copy and change.
