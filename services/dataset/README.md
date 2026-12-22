# @zoobzio/dataset

Headless dataset service. Pure TypeScript, no framework dependency.

A **dataset** is records, fetched once as an app is
built and served as a file beside its pages, with what a search asks of
each read off them ahead: a service with no backend behind it reads one.
`DatasetService` owns one of them in a browser: the load of its file,
once, for every service that reads it; the search over it, a
[`@zoobzio/search`](../search/) restored from the snapshot the file
carries; and the query's config over that. It shows nothing and holds no arrangement: the service over it
holds its own.

There are three [kinds](#the-kinds) of dataset, each what is true of its
records and nothing of how they are shown, so the services that show
records of a kind read one dataset of it:

| Kind        | Is                 | Read by                                                                                    |
| ----------- | ------------------ | ------------------------------------------------------------------------------------------ |
| `records`   | Records in columns | [`@zoobzio/table`](../table/#datasets)                                                     |
| `directory` | Records in folders | [`@zoobzio/explorer`](../explorer/#datasets), [`@zoobzio/browser`](../browser/#datasets)   |
| `series`    | Records in time    | [`@zoobzio/timeline`](../timeline/#datasets), [`@zoobzio/calendar`](../calendar/#datasets) |

A dataset is defined and built here. A service opens one: its
`open…Dataset` answers with its own config and its own fetch over the
dataset, and what it shows of the records is its own to say.

Building ahead is this service's choice, not the search's: a dataset is
a [`@zoobzio/search`](../search/) whose records were loaded as the app
was built, with its snapshot served beside them. The fields are those of
a [`@zoobzio/query`](../query/).

## Usage

```ts
import {
  DIRECTORY_DATASET,
  DatasetService,
  createDatasetState,
} from "@zoobzio/dataset";
import { openBrowserDataset } from "@zoobzio/browser";
import { openExplorerDataset } from "@zoobzio/explorer";

const assets = new DatasetService(
  "assets",
  DIRECTORY_DATASET, // { kind: "directory", version: 1 }
  createDatasetState(), // or a reactive proxy around it
  { fetch: () => fetch("/_datasets/assets.json").then((file) => file.json()) },
);

await assets.init(); // loads the file, once
const tree = openExplorerDataset(assets); // an explorer's config and fetch
const folders = openBrowserDataset(assets); // a browser's, over the same records
```

`new DatasetService(id, config, state, actions, options?)`: `config` is
the `kind` of dataset it reads and the `version` of the kind's form;
`actions` are the `fetch` that answers with the bundle, and `now`, the
clock a date field reads today from. One dataset serves any number of
services, each with a container of its own.

## Loading

| Method         | Does                                                                               |
| -------------- | ---------------------------------------------------------------------------------- |
| `init()`       | Loads the bundle, once: every call while the fetch is out waits on the same one    |
| `fetch()`      | Fetches the bundle, again where one is held; an earlier fetch still out is dropped |
| `load(bundle)` | Holds a bundle the consumer was handed, with no fetch                              |

A fetch that rejects leaves `error` saying why, emits `failed`, and
rejects to its caller; the next `init` asks again. A bundle of another
kind, or of another version of its kind's form, is not loaded: a build
writes a bundle anew, so nothing is carried between versions.

## What it holds

| Member    | Is                                                                                         |
| --------- | ------------------------------------------------------------------------------------------ |
| `ready`   | Whether a bundle is loaded                                                                 |
| `bundle`  | The bundle, `null` until one is loaded                                                     |
| `records` | Its records, in their order                                                                |
| `index`   | The open index, [`@zoobzio/search`](../search/)'s                                          |
| `query`   | The part of a service's config the dataset answers for: `fields`, `literals`, `searchable` |

`query.fields` are the fields the bundle labels, each with the operators
the index holds for it and the values its value stage suggests: what the
definition said, or the values the records hold for a `text` or a `path`
field, and days, through the query's `dateValues`, for a `date` or a
`datetime` one. `literals` is empty where the dataset holds no words, so
the query takes no free text, and `searchable` is whether there is
anything to search by.

## Searching

```ts
const found = orders.search({ text, filters }, sort); // places among the records
orders.read(found.slice(0, 20)); // the records at them: a page
orders.branch(["media"], found); // { records, folders }: a branch of a tree
```

`search(params, order)` answers as the search does, with the places of
the records the free text and the filters leave, in the order asked for:
a dataset's records have no key in the index, so each is known by its
place. The search keeps what it found until another is asked, so a service that
asks page after page, or every open branch of a tree, under one search
searches once. `read(places)` is the records at them. `branch(path,
found)` cuts one branch of the dataset's tree from what a search found,
and searches nothing: the records in the folder at the path, and the
folders right under it that the rest are in or under, each with its
count.

## State

`createDatasetState()` builds the container: `loading`, whether a fetch is
out; `initialized`, whether the first was asked for; `built`, the instant
the bundle held was built at, `null` until one is loaded; and `error`,
why the last fetch loaded nothing. The bundle is no part of it: a dataset
is large and never written to, so the service holds it beside the
container, where no reactive proxy walks it. `ready` reads `built`, so a
view tracks it.

The service reads and writes the container through the `options`
middleware, `{ get: { state }, set: { state } }`, as every service does.

## Events

- `change`: a field of the container was written.
- `loaded`: a bundle was loaded. `{ id, built, size }`.
- `failed`: a fetch rejected, or answered with a bundle that is not read. `{ id, error }`.

## The kinds

A dataset is defined, as a file of an app says it, and built, as the app
is: `define…Dataset` marks a definition with its kind, and
`build…Dataset` runs its `load`, indexes what it answers, and gives
back the bundle, plain JSON. All of a definition runs in the build,
never in a browser, and a bundle holds none of its functions. Every kind
takes a `timeZone` and a `locale`, `UTC` and `en-US` without them, which
its records are read, searched, and sorted in and its `load` is handed;
`search`, the words of a record the free text is looked for in; and
`stopWords`. `RECORDS_DATASET`, `DIRECTORY_DATASET`, and
`SERIES_DATASET` are each kind's `{ kind, version }`, as a
`DatasetService` and `openDataset` are told of one.

### Records

Records and the columns they are shown in.

```ts
const orders = defineRecordsDataset<Order>({
  load: () => api.orders(),
  key: "id",
  columns: [
    { key: "id", label: "Order" },
    { key: "total", label: "Total", type: "currency", sortable: true },
    { key: "placed", label: "Placed", type: "datetime", sortable: true },
  ],
});
const bundle = await buildRecordsDataset(orders);
```

| Key        | Meaning                                                                      |
| ---------- | ---------------------------------------------------------------------------- |
| `load`     | Fetches every record, in the order they are shown in with no sort            |
| `key`      | The property a record is told by                                             |
| `columns`  | The columns: each a field of the search where it is filtered on or sorted by |
| `currency` | The currency a `currency` column is shown in                                 |

A column is `{ key, label, type, align, sortable, sortKey, filterable,
operators, defaultOperator, values, read }`: the property it shows, what
it is called, and how it is [searched](#columns). By default the free
text is looked for in what the `text` columns, and the columns of no
type, hold. The bundle's `config` is `{ key, columns, locale, currency,
timeZone }`, the columns without their `read`.

### A directory

Records in folders: a records dataset, and where each record is.

```ts
const assets = defineDirectoryDataset<Asset>({
  load: () => api.assets(),
  path: (asset) => asset.folder, // "media/logos", or ["media", "logos"]
  key: "id",
  label: "name",
  link: "url", // "/assets/an-id", as the load wrote it
  columns: [
    { key: "name", label: "Name", sortable: true },
    { key: "size", label: "Size", type: "filesize", sortable: true },
  ],
  folders: { media: { label: "Media", link: { to: "/media" } } },
});
const bundle = await buildDirectoryDataset(assets);
```

| Key       | Meaning                                                                                    |
| --------- | ------------------------------------------------------------------------------------------ |
| `path`    | The folder a record is in, from the root down; a record with none is in the root           |
| `label`   | The property a record is called by                                                         |
| `link`    | The property that holds where a record leads: an explorer draws its name as a link         |
| `folders` | What is said of a folder beyond its key, under its path as written: a `label` and a `link` |

and a records dataset's `load`, `key`, `columns`, and `currency`. The
tree is the folders the records are in: a folder with no record in it or
under it is not in it, and a folder is shown by its key unless `folders`
says otherwise. The [path](#a-path) is indexed, and
[`treeOf`](#a-path) reads the tree of an open one, a branch at a time.

### A series

Records in time.

```ts
const news = defineSeriesDataset<Post>({
  load: () => api.posts(),
  key: "slug",
  at: "published",
  label: "title",
  link: "url", // "/news/a-slug", as the load wrote it
  fields: {
    author: { label: "Author", read: (post) => post.author },
  },
});
const bundle = await buildSeriesDataset(news);
```

| Key      | Default | Meaning                                                                |
| -------- | ------- | ---------------------------------------------------------------------- |
| `load`   |         | Fetches every record, in any order                                     |
| `key`    | `id`    | The property a record is told by                                       |
| `at`     | `at`    | The property that holds its time                                       |
| `end`    | none    | The property that holds the time it ends at, for a record that lasts   |
| `label`  | its key | The property it is called by, and where the free text looks by default |
| `link`   | none    | The property that holds where it leads: a reader draws it as a link    |
| `fields` | none    | The [fields](#the-definition) the query filters on                     |

A time is an ISO 8601 date-time, a count of milliseconds since the
epoch, or a `Date`. The build puts the records in the order of their
times, the earliest first, records of one time as they were loaded, and
a record whose time does not read as one after the rest; the bundle's
`timed` is how many have one. A reader runs them either way from there.

A series says nothing of what a record is beyond that, so a record may
be anything with a time: a post, a commit, or a JSCalendar entry, read
by `uid`, `start`, and `title`, which a calendar takes as the entry it
is, what it recurs by among it.

## For a service that reads one

A service's own `open` is a few lines over these, and so is a kind's
`build`.

### The definition

`Searching<R>` is the part of a dataset's definition that says how it is
searched, and a service's definition carries it among its own members:

| Key         | Default       | Meaning                                                             |
| ----------- | ------------- | ------------------------------------------------------------------- |
| `search`    | the service's | The words of a record the free text is looked for in; `false`, none |
| `stopWords` | English's     | The words left out of the search; `false` leaves none out           |
| `fields`    | none          | The fields the query filters on, keyed by the identity of a filter  |
| `path`      | none          | Where each record is in a tree, for a dataset of records in folders |

A `Field<R>` is a field of the query, and how the index reads it off a
record:

```ts
fields: {
  author: { label: "Author", read: (post) => post.author },
  published: {
    label: "Published",
    match: "date",
    read: (post) => post.published,
    operators: ["on", "before", "after"],
  },
}
```

`label` is what the query calls the field. `read`, `match`, `operators`,
and `defaultOperator` are [the index's](../search/#the-definition): the
value of a record, one, many, or none, and the matcher, `text`, `number`,
`date`, `datetime`, or `path`, that gives the operators their meaning. `values`
is what the query's value stage suggests: by default a `text` field
suggests every value the records hold, and a `date` or `datetime` field
days; `false` leaves the value free entry, and a list is suggested as
given. All of a definition runs as the app is built, never in a browser.

### A path

A dataset of records in folders says where each is:

```ts
path: (file) => file.dir, // ["media", "logos"], or "media/logos"
path: { label: "Folder", read: (file) => file.dir },
```

It is indexed as a field of [the index's `path` matcher](../search/#paths),
under the key `DATASET_PATH`, which is what `branch` cuts by. `pathOf`
and `trailOf` are the index's, handed on: a path as it is written, and
its folders read back.

With a `label` the path is a field of the query too, with `operators`,
`defaultOperator`, and `values` as any field's, and suggests the folders
the records are in: a visitor filters by folder. Without one the query
offers nothing of it. A dataset with a path has no field keyed
`DATASET_PATH` of its own: `buildDataset` throws for one.

A service that shows its records in folders reads the tree through
`treeOf(opened, { columns, folders, locale })`, a branch at a time:
`search({ path, sortField, sortDirection, query, filters })` answers
`{ folders, files }`, the files in the folder that the search leaves, in
the order the sort gives, and the folders right under it that lead to
one, each with its label, its `count`, and its `link`, in the order of
their labels. Every branch of one search is cut from the one answer the
dataset keeps. It gives back the `columns` with the operators and the
values the search has of each, and whether anything is `searchable`.
`foldersAt(folders)` writes a definition's folders under their paths as
the index holds them. The explorer and the browser are both this, over
one fetch.

### Columns

A service that shows its records in columns defines no fields: its
columns are them. `columnsOf(columns)` reads them as a dataset is searched
by them, and answers with the `fields` and the `words` a build takes:

```ts
const { fields, words } = columnsOf([
  { key: "name", label: "Name" },
  { key: "size", label: "Size", type: "filesize" },
  { key: "thumb", label: "Preview", type: "image" }, // no matcher: no field
  { key: "notes", label: "Notes", indexed: false }, // neither filtered nor sorted
]);
```

A column is matched as its `type` is, by `DATASET_MATCHES`, `text` with
none; it reads the property it is keyed by where it names no `read`, text
and a number as they are, a boolean and a `Date` as the text of one. The
words of a record are what its columns of text hold.

### Building

`buildDataset(records, definition, options)` answers with the bundle, as
plain JSON:

```ts
type Bundle<K, R, C> = {
  kind: K; // what a build tells its datasets apart by
  version: number; // of the kind's form
  built: string; // the instant it was built at
  fields: Record<string, Label>; // what the query calls each field
  index: Index; // a @zoobzio/search snapshot, over the records in their order
  config: C; // what the kind fixes for every service that reads it
  records: R[];
};
```

`options` are the `kind` and the `version`, the `words` the free text is
looked for in where the definition names none, the `timeZone` and the
`locale`, the `config`, and `now`. The records are indexed in the order
they are given, so a search answers with their places in it: a kind
orders its records first. It throws where a field names an operator its
matcher has none of.

### Opening

`openDataset(source, config, options?)` is what a service's own `open`
starts from, and answers with `{ dataset, bundle, index, query }`. Handed
a bundle, it loads it into a dataset service of its own; handed a dataset
service an app made and loaded, it reads the bundle that one holds. Either
way the service's fetch asks `dataset.search`, and cuts its answer from
what that found. It throws for another kind or version, and for a dataset
service that has loaded nothing.
