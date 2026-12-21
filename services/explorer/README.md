# @zoobzio/explorer

Headless explorer service. Pure TypeScript, no framework dependency: a
folder tree shown in one view, a branch at a time. Where the
[browser](../browser/) stands in one folder and walks a trail, the
explorer holds every open folder at once and expands and collapses in
place.

Owns: the branches held, the folders that stand open, the file sort, the
selection of files and folders, the query over its columns, and the join
of action descriptors to their handlers.
Delegates: data loading (`fetch`, asked once per branch) and state storage
(the container).

The package defines its own column and action shapes (`ExplorerColumn`,
`ActionDescriptor`, `FileAction`, `FolderAction`, `BulkAction`,
`SortDirection`); its query is a [`@zoobzio/query`](../query/) machine and
its sync a [`@zoobzio/sync`](../sync/) one.

## Usage

```ts
import { ExplorerService, createExplorerState } from "@zoobzio/explorer";

const config = {
  columns: [{ key: "name", label: "Name", sortable: true }],
  fileKey: "id",
  actions: { download: { label: "Download" } },
};

const explorer = new ExplorerService("assets", config, createExplorerState(), {
  fetch: async (params) => api.assets(params), // { folders, files }
  actions: { download: (file, path) => save(file) },
});

await explorer.init(); // fetches the root
await explorer.expand("media"); // opens a folder, fetches its branch
await explorer.reveal(["media", "raw"]); // opens every folder of a trail
explorer.collapse("media");
explorer.nodes; // the tree, as a tree view takes it
explorer.sortBy("name"); // asc, then desc on repeat
explorer.toggleRow("1");
explorer.toggleFolder("media/raw");
explorer.runBulkAction("purge"); // a bulk action over the selection
```

## One fetch, shared with the browser

The fetch is handed `{ path, sortField, sortDirection, query, filters }`
and answers `{ folders, files, since? }`: the listing of the one folder
`path` names (`[]` is the root). That is the browser's contract, shape for
shape, so one function answers both and an app can show the same data
either way.

A folder is `{ key, label, count?, values?, link? }`, as the browser's
is. `key` tells it from its siblings and is not empty.

## Ids

One folder key may recur under several parents, so the explorer names a
folder by its **id**: its trail, each key URI-encoded, joined by `/`. The
root's id is `""` (`EXPLORER_ROOT_ID`). `expand`, `collapse`, `toggle`,
`toggleFolder`, and `branch` take ids, `state.expanded` and
`state.selectedFolders` hold them, and `state.branches` is keyed by them.

```ts
import { explorerId, explorerPath } from "@zoobzio/explorer";

explorerId(["media", "raw"]); // "media/raw"
explorerPath("media/raw"); // ["media", "raw"]
```

Files are selected by their `fileKey`, which is theirs across the tree.

## The tree

`nodes` is the tree as nested nodes: a branch's folders, then its files,
in the order the fetch returned each.

```ts
type ExplorerNode<T> =
  | { kind: "folder"; key; label; path; folder; link?; children }
  | { kind: "file"; key; label; path; row };
```

A folder's `key` is its id and its `path` its own trail; `children` is the
branch under it where the folder is open and its listing held, and empty
otherwise. A file's `key` is unique in the tree (its folder's id, `#`, its
own key), its `label` the property `fileLabel` names (the first column's,
by default), and its `path` the trail of the folder it is in. A tree view
takes `nodes` as its items and `expanded` as its open keys.

## Branches

A branch is **in view** where every folder above it stands open.

- A branch is fetched as it comes into view: `expand` asks for the
  folder's own, and for those of the folders under it that were left open.
  A branch held from before shows while its fetch is out.
- Several fetches are out at once, each kept apart from the others:
  `pending` lists the ids a fetch is out for, and `isPending(id)` asks
  after one. A fetch that settles after a later one of the same branch
  began is dropped.
- `collapse` keeps the branches under the folder, and leaves the folders
  under it as they were, so opening it again restores its shape.
- `fetch()`, a sort, and a change of the search ask every branch in view
  again, together, under `loading`, and forget the branches out of view.
- When a listing no longer names a folder, the folder is closed and
  forgotten with all under it, and a listing that comes back for it is
  dropped.

`expand` and `reveal` reject where a fetch does. The folder stays open
with no branch; closing and opening it asks again. `toggle` is `expand`
or `collapse` for a view to call, and waits for nothing.

## Selection

Declaring a bulk action is what makes the nodes selectable
(`isSelectable`). `selected` holds file keys and `selectedFolders` folder
ids; a bulk handler is handed both. `toggleAll` selects every folder and
file in view, or none where all are. The selection survives a collapse,
and is narrowed as listings land: a file or folder no branch held names
any longer leaves it.

File and folder handlers are handed where the node stands as a second
argument: `(row, path)` with the trail of the file's folder, and
`(folder, path)` with the folder's own.

## The search

`query` is a query machine over the filterable columns, as the browser's
is. Unlike the browser's it belongs to no one folder: it holds across the
tree, and a change to its clauses fetches every branch in view again with
`query` and `filters`. The open folders stay open. What a branch answers
under a search (its matches, the folders that lead to one) is the fetch's
to decide.

## Datasets

An explorer with no backend behind it reads a **dataset**: its files,
built once into a file an app serves beside its pages, with the folder
each is in and what a search and a sort ask of each read off them ahead.
A dataset is defined, built, and opened:

```ts
import {
  buildExplorerDataset,
  defineExplorerDataset,
  openExplorerDataset,
} from "@zoobzio/explorer";

// As the app is built.
const assets = defineExplorerDataset<Asset>({
  load: () => api.assets(),
  path: (asset) => asset.folder, // "media/logos", or ["media", "logos"]
  fileKey: "id",
  columns: [
    { key: "name", label: "Name", sortable: true },
    { key: "size", label: "Size", type: "filesize", sortable: true },
    { key: "modified", label: "Modified", type: "datetime" },
  ],
  folders: { media: { label: "Media" } },
});
const bundle = await buildExplorerDataset(assets); // plain JSON

// In a browser.
const dataset = openExplorerDataset(bundle);
const explorer = new ExplorerService(
  "assets",
  dataset.config,
  createExplorerState(dataset.config),
  dataset.actions,
);
```

The definition is how the files are had, and all of it runs in the build:
`load` fetches every one of them, in the order a branch with no sort
shows them, `path` says the folder each is in, and the dataset fixes the
`fileKey`, the `fileLabel`, the `columns`, and the `locale`, the
`currency`, and the `timeZone` of every explorer over it. The bundle
holds none of the definition's functions, only what they gave. The files
are served as JSON, so a `Date` reaches a browser as the text of one.

The tree is the folders the files are in. `path` gives a file's folders
from the root down, as a list or written with a `/` between them, and a
file with none is in the root. A folder is told by its key, the name it
has in a path, and shown by its key unless `folders` says otherwise:
each folder there, under its path as it is written, may have a `label`
and a `link`. A folder with no file in it or under it is not in the
tree.

Over a backend the server gives a filter, an operator, and a sort their
meaning. Here the dataset does, through
[`@zoobzio/search`](../search/), which indexes the files as
the dataset is built and answers the search in a browser; the tree is a
[`path` field](../search/#paths) of the index. What every
kind of dataset has in common, and the form of its bundle, is
[`@zoobzio/dataset`'s](../dataset/). Each column that is
filtered on or sorted by is a field of the index, compared by
[the matcher](../search/#matchers) of its `type`,
`EXPLORER_DATASET_MATCHES`:

| `type`                           | Matcher    | Filters by                    | Sorts by             |
| -------------------------------- | ---------- | ----------------------------- | -------------------- |
| `text`, `enum`, `boolean`, `url` | `text`     | Words, case and accents aside | The dataset's locale |
| `number`, `currency`, `filesize` | `number`   | Amounts                       | Amount               |
| `date`                           | `date`     | Days                          | Day                  |
| `datetime`                       | `datetime` | Days                          | Instant              |
| `image`, `action`                | none       | Nothing                       | Nothing              |

A column of no type is matched as `text`. A column's `operators` are its
matcher's, and a filter with none is read as the matcher's default.
`values` is what the value stage suggests: by default every value the
files hold of a column matched as text, and days of a date; `false`
leaves the value free entry, and a list is suggested as given. A column's
`read` gives what the search holds of a file in place of the property
itself, one value, many, or none. A column that is neither `sortable`
nor filtered on, and one of a type with no matcher, is not in the index.
`search` names the words of a file the free text is looked for in, by
default what its `text` columns and its columns of no type hold, and
`false` leaves the dataset with none; `stopWords` are the words left out
of it. Where there is nothing to search by, the opened config is not
`searchable`.

An open dataset answers a fetch from its index, a branch at a time: the
files in the folder that the free text and the filters leave, in the
order the sort gives, as loaded with none, and the folders right under
it. Under a search a branch answers with its own matches and the folders
that lead to one, so a visitor opens their way down to what was found;
a folder that leads to none is not listed. A folder's `count` is the
files found in it and under it, all of them where nothing is searched
for. The folders are in the order of their labels, whatever the sort,
and a search does not look in a folder's name. What a search found is
kept until another is asked, so every branch of one search is cut from
one answer: an explorer that asks each branch in view again searches the
index once. `dataset.search(params)` is the same answer, at once.

The bundle is `{ kind, version, built, fields, index, config, records }`, as [`@zoobzio/dataset`](../dataset/#building) builds one.

`openExplorerDataset` takes the bundle, or the [`DatasetService`](../dataset/) an
app loaded it into, which holds the bundle and keeps what a search found.
Open a dataset once and hand it to each explorer over it: each has a
container of its own, and all of them read one copy of the files. A
dataset has no `refresh`, so an explorer over one has no sync, and it
names no actions: an explorer lays its own over the opened config and
its wiring.

## Sync

With a `refresh` in the wiring the explorer has a `sync`. A poll asks the
refresh once for each branch in view, with what the fetch is handed plus
`since`, that branch's own mark:

```ts
refresh: ({ path, since }) => api.changedSince(path, since),
```

It answers what the browser's does: nothing or `false` keeps the branch,
`true` fetches it again, and a result lands as a fetch's. A refresh is
quiet: it writes neither `loading` nor `pending`. A branch's mark is its
result's `since`, or the time its request was made.

## The state container

`createExplorerState(config?)` builds it, the query starting from the
config's `initialClauses`; a framework layer wraps it in a reactive proxy. The service replaces each member as a whole.

| Field                          | Holds                                      |
| ------------------------------ | ------------------------------------------ |
| `branches`                     | The listings held, keyed by folder id      |
| `loading`, `initialized`       | Whether a fetch of the whole tree is out   |
| `pending`                      | The ids of the branches a fetch is out for |
| `expanded`                     | The ids of the folders that stand open     |
| `sortField`, `sortDirection`   | The sort every branch is asked with        |
| `selected`, `selectedFolders`  | File keys, folder ids                      |
| `clauses`, `draft`, `suggest`  | The query's slice                          |
| `interval`, `since`, `syncing` | The sync's slice                           |

## Snapshot and restore

`snapshot()` is the arrangement a saved view holds: `{ sortField,
sortDirection, clauses, interval, expanded }`. `restore(snapshot)` puts
one in place in one fetch of the tree, and emits `restored`. Before `init`
it fetches nothing: the first fetch reads what it left.

## Middleware

The fifth constructor argument is the kit's `Options`: a `get` and a `set`
middleware per state field.

```ts
new ExplorerService(id, config, state, wiring, {
  set: { state: { expanded: (ids) => ids.slice(-20) } },
});
```

## Events

| Event      | When                                                   | Payload                        |
| ---------- | ------------------------------------------------------ | ------------------------------ |
| `change`   | Any field of the container was written                 | `{ field, before, after }`     |
| `updated`  | The fetch of a branch settled, or a refresh landed one | `{ id, path, folders, files }` |
| `toggled`  | A folder was expanded or collapsed                     | `{ id, path, expanded }`       |
| `filtered` | The query's clauses changed                            | `{ id, query, filters }`       |
| `restored` | A snapshot replaced the arrangement                    | `{ id, snapshot }`             |

`on(event, listener)` subscribes and returns the function that removes the
listener.
