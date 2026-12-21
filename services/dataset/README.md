# @zoobzio/dataset

Headless dataset service. Pure TypeScript, no framework dependency.

A **dataset** is the records of one service, fetched once as an app is
built and served as a file beside its pages, with what a search asks of
each read off them ahead: a service with no backend behind it reads one.
`DatasetService` owns one of them in a browser: the load of its file,
once, for every service that reads it; the search over it, a
[`@zoobzio/search`](../search/) restored from the snapshot the file
carries; and the query's config over that. It shows nothing and holds no arrangement: the service over it
holds its own.

Each service that reads a dataset has a kind of its own,
[`@zoobzio/calendar`](../calendar/#datasets),
[`@zoobzio/timeline`](../timeline/#datasets),
[`@zoobzio/table`](../table/#datasets), and
[`@zoobzio/explorer`](../explorer/#datasets) so far, which says how its
records are loaded and how its fetch is cut from what a search found.
The rest is here.

Building ahead is this service's choice, not the search's: a dataset is
a [`@zoobzio/search`](../search/) whose records were loaded as the app
was built, with its snapshot served beside them. The fields are those of
a [`@zoobzio/query`](../query/).

## Usage

```ts
import { DatasetService, createDatasetState } from "@zoobzio/dataset";
import {
  TABLE_DATASET_KIND,
  TABLE_DATASET_VERSION,
  openTableDataset,
} from "@zoobzio/table";

const orders = new DatasetService(
  "orders",
  { kind: TABLE_DATASET_KIND, version: TABLE_DATASET_VERSION },
  createDatasetState(), // or a reactive proxy around it
  { fetch: () => fetch("/_datasets/orders.json").then((file) => file.json()) },
);

await orders.init(); // loads the file, once
const { config, actions } = openTableDataset(orders); // a table's, over it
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

## For a service that reads one

A service's own `build` and `open` are a few lines over these.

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
  config: C; // the part of its service's config the dataset fixes
  records: R[];
};
```

`options` are the `kind` and the `version`, the `words` the free text is
looked for in where the definition names none, the `timeZone` and the
`locale`, the `config`, and `now`. The records are indexed in the order
they are given, so a search answers with their places in it: a service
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
