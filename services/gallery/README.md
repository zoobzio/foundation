# @zoobzio/gallery

Headless gallery service. Pure TypeScript, no framework dependency:
records as cards, the first of them leading the rest, loaded a page at a
time and added to. A sermon archive, a staff directory, a catalogue.

Owns: the records loaded so far, the count of all the search leaves, how
many pages of them are held, the sort, and the query over the config's
columns. Delegates: data loading (`fetch`) and state storage (the
container). A record is the consumer's own: the service reads its key by
the property the config names, and carries the rest as it found it. What
stands where on a card is a view's to say, not the service's.

It reads what a [table](../table/) reads, the same fetch and the same
[records dataset](#datasets), and holds it another way: a table holds
one page and moves between them, and a gallery adds each page to the
ones it holds.

## Usage

```ts
import { GalleryService, createGalleryState } from "@zoobzio/gallery";

type Sermon = { slug: string; title: string; speaker: string; given: string };

const config = {
  key: "slug",
  pageSize: 7,
  columns: [
    { key: "title", label: "Title", sortable: true },
    { key: "speaker", label: "Speaker", type: "enum" },
    { key: "given", label: "Given", type: "date", sortable: true },
  ],
  sort: { field: "given", direction: "desc" },
} as const;

const sermons = new GalleryService<Sermon>(
  "sermons",
  config,
  createGalleryState(config),
  { fetch: (params) => api.sermons(params) }, // { data, rowCount }
);

await sermons.init(); // fetches the first page
sermons.records; // the first of them is the one a view leads with
sermons.more; // whether a page follows

await sermons.loadMore(); // adds the next page to the records
sermons.sortBy("title"); // sorts, and starts over from the first page
await sermons.fetch(); // starts over from the first page
```

## Config

Plain data, except that a column's `values` may be a provider.

| Key              | Default     | Meaning                                                              |
| ---------------- | ----------- | -------------------------------------------------------------------- |
| `columns`        | required    | What the gallery sorts by, searches on, and reads a value's type of  |
| `key`            | `id`        | The property that tells one record from another                      |
| `pageSize`       | `10`        | How many records a page holds                                        |
| `sort`           | none        | The sort it starts on: `{ field, direction }`, `asc` without one     |
| `literals`       | the query's | The literals of the query; the `text` literal is the fetch's `query` |
| `initialClauses` | none        | The clauses the query starts from                                    |
| `searchable`     | `true`      | Whether a view renders the search                                    |
| `sync`           | off         | The sync's config: its `intervals`, and the `interval` it starts on  |
| `locale`         | `en-US`     | The locale a view formats in                                         |
| `currency`       | `USD`       | The currency a view formats in                                       |
| `timeZone`       | `UTC`       | The zone a view formats dates in, and a date column's today          |

## Columns

A column is a property of a record the gallery knows something of:

```ts
{ key: "given", label: "Given", type: "date", sortable: true }
```

- `key`, `label`: the property, and what it is called in the sort menu
  and the search.
- `type`: how a view writes what a record holds under it: `text`,
  `number`, `date`, `datetime`, `boolean`, `enum`, `currency`,
  `filesize`, `url`, `image`, or `action`.
- `sortable`, `sortKey`: whether the records sort by it, and what the
  fetch is told they sort by, its key without one. `sortableColumns` is
  what a view lists as its sort options.
- `filterable`, `operators`, `defaultOperator`, `values`: its field of
  the query, below.

A card draws no column of itself. A view is told which property stands
where on a card, and reads `column(key)` for how the value is written.
`GalleryColumn` is an interface, so a layer may widen it by declaration
merging (an icon).

## Pages

The fetch is handed what a table's is, member for member, so an endpoint
that answers a table answers a gallery:

```ts
type FetchParams = {
  pagination: { pageIndex: number; pageSize: number };
  sorting: { id: string; desc: boolean }[]; // the one sort, or none
  query: string; // the committed free text
  filters: Filter[]; // the committed column filters
};

type FetchResult<T> = {
  data: T[]; // the page, in the order the sort gives
  rowCount: number; // every record the search leaves
  since?: string; // the mark the page is whole as of, for the sync
};
```

- `init()` fetches the first page once.
- `fetch()` fetches the records anew, from the first page: the pages
  added after it are let go. A sort, a change to the search, a restored
  snapshot, and a refresh all do the same.
- `loadMore()` fetches the page after the records held and adds it to
  them, `appending` while it is out. It does nothing where `more` is
  `false`, before the first fetch, or while a fetch or another page is
  out. A page that comes back after the records were fetched anew is
  dropped, and a record already held is left out of it.
- `load(result)` replaces the records with a result, as the first page,
  with no fetch.

`more` is whether the pages held are fewer than `rowCount` fills. The
first record of `records` is the first in whatever order the sort gives,
or the fetch's own with none: it is the one a view leads with.

## Sort

`sortBy(field)` sorts by a field from the first up, or the other way
where the records sort by it already, fetches anew from the first page,
and emits `sorted`. `sortField` and `sortDirection` are the sort as it
stands; `sortFieldFor(column)` and `isSorted(column)` read a column
against it.

## Search

`gallery.query` is a [`@zoobzio/query`](../query/) service over the
filterable columns: one field per column, keyed by its key, with the
label, operators, default operator, and values the column declares. A
column is filterable as its `filterable` says, and by default unless it
is an `action` or an `image` one. The gallery supplies no operators, as
it gives an operator no meaning, and values for a `date` or `datetime`
column alone: the days the query's `dateValues` generates. The fetch is
handed the committed free text as `query` and the committed filters as
`filters`. A change to the query's clauses fetches the records anew,
from the first page, and emits `filtered`.

## Datasets

A gallery with no backend behind it reads a **records dataset**: records
and their columns, built once into a file an app serves beside its
pages. The dataset is [`@zoobzio/dataset`'s](../dataset/#records), which
defines it and builds it; a [table](../table/#datasets) reads the same
one. The gallery opens it:

```ts
import { buildRecordsDataset, defineRecordsDataset } from "@zoobzio/dataset";
import { openGalleryDataset } from "@zoobzio/gallery";

// As the app is built.
const bundle = await buildRecordsDataset(
  defineRecordsDataset<Sermon>({
    load: () => api.sermons(), // in the order a gallery with no sort shows them
    key: "slug",
    columns: [
      { key: "title", label: "Title", sortable: true },
      { key: "given", label: "Given", type: "date", sortable: true },
    ],
  }),
);

// In a browser.
const dataset = openGalleryDataset(bundle);
const config = { ...dataset.config, pageSize: 7 };
const sermons = new GalleryService(
  "sermons",
  config,
  createGalleryState(config),
  dataset.actions,
);
```

`openGalleryDataset` answers with the `config` and the `actions` of a
gallery over the dataset. A record is told by the dataset's `key`, and
each column of the dataset is a column of the gallery, with the
operators and the values its search has. A column sorts where the
dataset says it is `sortable`, and no column the index holds nothing of
sorts or is searched on. Where there is nothing to search by, the config
is not `searchable`. The size of a page and the sort a gallery starts on
are the gallery's own, laid over the opened config.

The fetch is answered from the dataset's index: a page of the records
the free text and the filters leave, in the order the sort gives, as
loaded with none, and the count of all of them. What a search found is
kept until another is asked, so the pages of one search are cut from one
answer. `dataset.search(params)` is the same answer, at once.

It takes the bundle, or the [`DatasetService`](../dataset/) an app
loaded it into: hand a gallery and a table the one service, and both
read one copy of the records.

## Views

`snapshot()` is the gallery as a visitor arranged it,
`{ sortField, sortDirection, clauses, interval }`, and
`restore(snapshot)` puts one in place from the first page, in one fetch:
the pair [`@zoobzio/views`](../views/) reads and applies through. How
many pages were added is not part of it. Before `init`, `restore`
fetches nothing: the first fetch reads what it left.

## Sync

With a `refresh` among its actions the gallery has a `sync`, a
[`@zoobzio/sync`](../sync/) service over its container, and a visitor may
keep the gallery alive on an interval. Without one `service.sync` is
`undefined`.

The refresh is handed what the fetch of the first page is, and `since`,
the mark of the records held. Nothing, or `false`, keeps the records and
the mark; `true` fetches the first page again; a result is the first
page as it now stands. What lands takes the place of the records held,
as a fetch's does, without `loading`: a gallery a refresh changed is
back on its first page, and one it found unchanged keeps the pages a
visitor added.

## The state container

```ts
createGalleryState(config); // plain: tests, Node
reactive(createGalleryState(config)); // Vue
```

The container holds the records, the `rowCount`, the `pages` held, the
fetch flags `loading` and `appending`, the sort, the query's clauses,
draft, and suggestions, and the sync's `interval`, `since`, and
`syncing`. It starts on the config's `sort`, its `initialClauses`, and
its sync's interval. Each member is replaced as a whole, so a reactive
proxy tracks every change, and it is plain JSON, so a server payload
carries it.

## Middleware

`options.get.state.<field>` and `options.set.state.<field>` receive the
value of the field and return the value the service uses. A missing slot
passes the value on.

## Events

`on(event, listener)` subscribes. Listeners run in subscription order,
after the write lands. The return value removes the listener.

- `change`: a field of the container was written. `{ field, before, after }`.
- `loaded`: a fetch settled, success or failure, a result was loaded, or a refresh landed the first page. `{ id, count, rowCount, more }`.
- `appended`: a further page joined the records. `{ id, count, added, rowCount, more }`.
- `sorted`: the sort changed. `{ id, sortField, sortDirection }`.
- `filtered`: the query's clauses changed. `{ id, query, filters }`.
- `restored`: a snapshot replaced the arrangement. `{ id, snapshot }`.
