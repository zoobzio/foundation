# @zoobzio/browser

Headless data browser service. Pure TypeScript, no framework dependency.

Owns: the folder trail (open a folder, jump to a crumb), the file sort,
the selection of files and folders, the query over its columns, and the join of action
descriptors to their handlers.
Delegates: data loading (`fetch`) and state storage (the container).
Folders list above files; the order of each is the fetch's.

The package defines its own column and action shapes (`BrowserColumn`,
`ActionDescriptor`, `FileAction`, `FolderAction`, `BulkAction`,
`SortDirection`); its query is a [`@zoobzio/query`](../query/) machine.

## Usage

```ts
import { BrowserService, createBrowserState } from "@zoobzio/browser";

const config = {
  columns: [{ key: "name", label: "Name", sortable: true }],
  fileKey: "id",
  actions: { download: { label: "Download" } },
};

const browser = new BrowserService("assets", config, createBrowserState(), {
  fetch: async (params) => api.assets(params), // { folders, files }
  actions: { download: (file) => save(file) },
});

await browser.init();
browser.open({ key: "media", label: "Media" }); // descend, refetch
browser.navigate(0); // back to the root
browser.sortBy("name"); // asc, then desc on repeat
browser.toggleRow("1");
browser.toggleFolder("media");
browser.runAction("download", file); // dispatch a file action by key
browser.runBulkAction("purge"); // a bulk action over the selection
```

## Folders

A folder is `{ key, label, count?, values? }`. Its label renders in the
first column, and `values` is what it shows in the others, keyed by column and formatted as a file's value is: a total in
bytes under a `filesize` column, a latest change under a `date` one. A
column the folder carries no value for is an empty cell. `count` is a
badge beside the label.

```ts
fetch: async (params) => ({
  folders: [{ key: "media", label: "Media", values: { size: 48_200_000 } }],
  files,
});
```

Folders render in the order the fetch returns them, as files do. The
fetch is handed the sort, so it can order the folders by it too, by label
under the first column and by their `values` under the others.

## Selection

Declaring a bulk action is what makes the rows selectable (`isSelectable`),
folders and files alike. The file keys are in `selected` (`toggleRow`,
`isRowSelected`), the folder keys in `selectedFolders` (`toggleFolder`,
`isFolderSelected`): two sets, as a folder's key and a file's may be the
same. `toggleAll`, `selectAllState`, `hasSelection`, `selectionCount`, and
`clearSelection` read and write both, and a bulk handler is handed both:

```ts
bulkActions: {
  purge: (selected, folders) => api.purge([...selected], [...folders]),
}
```

The selection is the current listing's. `open` and `navigate` drop it, and
each fetch that settles keeps only the keys it still lists, so a bulk
action never reaches a row a search or a refresh took out of view. A fetch
that fails leaves it as it stands.

## The trail

`trail` is the breadcrumb from the root: the root crumb (`rootLabel`,
default `Home`) followed by one crumb per step of `path`. Each crumb's key
is its joined path prefix, so keys stay unique when one folder key recurs
at several depths, and a crumb's index in `trail` is what `navigate` takes.

```ts
browser.trail; // [{ key: "", label: "Home" }, { key: "media", label: "Media" }]
browser.navigate(browser.trail.findIndex((c) => c.key === "media"));
```

A crumb can carry a `link` (`{ to, target? }`), which a view renders as an
anchor instead of a button. The root crumb takes it from `rootLink` in the
config, and every other crumb from the `link` of the folder it was opened
from. The link is data for the view only: the browser does not read the
URL, so landing on a folder's link is the consumer's to seed through the
initial `path`.

## The search

`query` is a query machine over the filterable columns: one field per
column, with the `operators`, `defaultOperator`, and `values` the column
declares, as a table's columns do. Every column is filterable but an
`action` or `image` one, unless its `filterable` says otherwise. A change
to the query's clauses refetches the current folder and emits `filtered`;
the fetch is handed the committed free text as `query` and the column
filters as `filters`, beside the `path` the browser stands in.

```ts
browser.query.add({ kind: "literal", key: "text", value: "logo" });
// fetch({ path: ["media"], sortField, sortDirection, query: "logo", filters: [] })
```

A search is the browser's, not a folder's: `open` and `navigate` leave
its clauses and its draft as they stand, and the one fetch the move makes
asks the folder moved to by them. So a visitor who searches and then
opens a folder is still searching, a layer down. What a folder answers
under a search, its own matches, the folders that lead to one, and
whether a folder is matched by its name, is the fetch's to decide. Under
`isFiltered` a settled `isEmpty` is a search with no match rather than an
empty folder. `searchable: false` hides the search in a view and leaves
`query` live.

`sortableColumns` are the columns that declare `sortable`: what a view
lists as its sort options, each sorting through `sortBy(sortFieldFor(col))`.

## Datasets

A browser with no backend behind it reads a **dataset**: its files,
built once into a file an app serves beside its pages, with the folder
each is in and what a search and a sort ask of each read off them ahead.
A dataset is defined, built, and opened:

```ts
import {
  buildBrowserDataset,
  defineBrowserDataset,
  openBrowserDataset,
} from "@zoobzio/browser";

// As the app is built.
const assets = defineBrowserDataset<Asset>({
  load: () => api.assets(),
  path: (asset) => asset.folder, // "media/logos", or ["media", "logos"]
  fileKey: "id",
  columns: [
    { key: "name", label: "Name", sortable: true },
    { key: "size", label: "Size", type: "filesize", sortable: true },
    { key: "modified", label: "Modified", type: "datetime" },
  ],
  folders: { media: { label: "Media" } },
  rootLabel: "Assets",
});
const bundle = await buildBrowserDataset(assets); // plain JSON

// In a browser.
const dataset = openBrowserDataset(bundle);
const browser = new BrowserService(
  "assets",
  dataset.config,
  createBrowserState(dataset.config),
  dataset.actions,
);
```

The definition is how the files are had, and all of it runs in the build:
`load` fetches every one of them, in the order a folder with no sort
shows them, `path` says the folder each is in, and the dataset fixes the
`fileKey`, the `rootLabel` and the `rootLink` of the root crumb, the
`columns`, and the `locale`, the `currency`, and the `timeZone` of every
browser over it. The bundle
holds none of the definition's functions, only what they gave. The files
are served as JSON, so a `Date` reaches a browser as the text of one.

The tree is the folders the files are in. `path` gives a file's folders
from the root down, as a list or written with a `/` between them, and a
file with none is in the root. A folder is told by its key, the name it
has in a path, and shown by its key unless `folders` says otherwise:
each folder there, under its path as it is written, may have a `label`
and a `link`, which its crumb carries once it is opened. A folder with no file in it or under it is not in the
tree.

Over a backend the server gives a filter, an operator, and a sort their
meaning. Here the dataset does, through
[`@zoobzio/search`](../search/), which indexes the files as
the dataset is built and answers the search in a visitor's browser; the tree is a
[`path` field](../search/#paths) of the index. What every
kind of dataset has in common, and the form of its bundle, is
[`@zoobzio/dataset`'s](../dataset/). Each column that is
filtered on or sorted by is a field of the index, compared by
[the matcher](../search/#matchers) of its `type`,
[`DATASET_MATCHES`](../dataset/#columns):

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

An open dataset answers a fetch from its index, a folder at a time: the
files in the folder that the free text and the filters leave, in the
order the sort gives, as loaded with none, and the folders right under
it. Under a search a folder answers with its own matches and the folders
that lead to one, and the search goes with the browser into the folder a
visitor opens, so they open their way down to what was found; a folder
that leads to none is not listed. A folder's `count` is the
files found in it and under it, all of them where nothing is searched
for. The folders are in the order of their labels, whatever the sort,
and a search does not look in a folder's name. What a search found is
kept until another is asked, so every folder a visitor opens under one
search is cut from one answer. `dataset.search(params)` is the same answer, at once.

The bundle is `{ kind, version, built, fields, index, config, records }`, as [`@zoobzio/dataset`](../dataset/#building) builds one.

`openBrowserDataset` takes the bundle, or the [`DatasetService`](../dataset/) an
app loaded it into, which holds the bundle and keeps what a search found.
Open a dataset once and hand it to each browser over it: each has a
container of its own, and all of them read one copy of the files. A
dataset has no `refresh`, so a browser over one has no sync, and it
names no actions: a browser lays its own over the opened config and
its wiring.

## Sync

A browser refreshes by `fetch`. With a `refresh` in its wiring it also has
a `sync`, a [`@zoobzio/sync`](../sync/) service over its container, and a
visitor may keep the listing alive on an interval. Without one
`service.sync` is `undefined`.

The refresh is the sync's poll. It is handed what the fetch is, and
`since`, the mark of the listing the browser holds, and answers one of three
ways:

```ts
// One round trip: the endpoint the fetch asks, with `since`. It answers
// nothing where nothing changed, and the listing as it now stands where
// something did.
refresh: async (params) => (await api.assets(params)) ?? null,

// A cheap probe: `true` and the browser fetches again itself.
refresh: ({ since }) => api.assetsChanged(since),
```

Nothing, or `false`, keeps the listing and the mark. A listing lands as a
fetch's does, without `loading`, so a browser kept alive does not flicker,
narrows the selection to it, and emits `updated`. One that comes back to a browser that has moved on
since (a fetch began, or landed) is dropped.

Every listing that lands marks the sync: with the result's own `since`
where it names one (the server's reading of its clock, a version), and
otherwise with the visitor's clock as the request was made. So `fetch` may
return `{ folders, files, since }` and the next refresh is asked from exactly there.

`config.sync` is the sync's config: the `intervals` a visitor may pick
from and the `interval` the browser starts on, off by default. The sync
polls only while a view watches it; see its README for the loop.

```ts
const synced = { ...config, sync: { interval: 30_000 } };
const browser = new BrowserService(
  "browser",
  synced,
  createBrowserState(synced),
  {
    fetch,
    refresh,
  },
);
const stop = browser.sync?.watch();
```

## The state container

The service reads and writes the `state` container: the listing, the load
flags, the trail, the file sort, the selection (`selected` and
`selectedFolders`), the query's `clauses`,
`draft`, and `suggest`, and the sync's `interval`, `since`, and `syncing`. The container can be a
plain object or a reactive proxy. The service replaces each member as a
whole, so a proxy tracks every change.

```ts
createBrowserState(); // plain: tests, Node
reactive(createBrowserState()); // Vue
useState(`browser-${id}`, () => createBrowserState()).value; // Nuxt, shared by id
```

`createBrowserState(config)` starts the sync on the config's
`sync.interval`.

## Snapshot and restore

`snapshot()` is the browser as a visitor arranged it, as plain data:
`sortField`, `sortDirection`, the query's `clauses`, and the sync's
`interval`. The trail, the
listing, the selection, and the draft are not part of it.
`restore(snapshot)` puts one in place in the folder the browser stands in,
in one fetch; before `init` it fetches nothing. The pair is what
[`@zoobzio/views`](../views/) reads and applies a saved view through. The
clauses go through the query, so one it rejects is left out.

The `interval` is the sync's, so a saved view carries how it keeps itself
up to date: restoring one sets the interval through the sync, which starts
its wait over, and an interval the sync does not offer is left out. A
service with no sync keeps the interval its container holds.

## Middleware

`options.get.state.<field>` and `options.set.state.<field>` receive the value
of the field and return the value the service uses. A missing slot passes the
value on.

```ts
new BrowserService(id, config, state, wiring, {
  set: { state: { sortField: (field) => field?.toLowerCase() ?? null } },
});
```

## Events

`on(event, listener)` subscribes. Listeners run in subscription order, after
the write lands. The return value removes the listener.

- `change`: a field of the container was written. `{ field, before, after }`, narrowed by `field`.
- `updated`: a fetch settled, success or failure, or a refresh landed a listing. `{ id, path, folders, files }` — the key trail and section lengths.
- `navigated`: the trail changed through `open` or `navigate`. `{ id, path }`.
- `filtered`: the query's clauses changed. `{ id, query, filters }`.
- `restored`: a snapshot replaced the arrangement. `{ id, snapshot }`.

```ts
const off = browser.on("navigated", ({ path }) => history.push(path));
```
