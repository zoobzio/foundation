# @zoobzio/table

Headless data table service: a [TanStack Table](https://tanstack.com/table)
(`@tanstack/table-core`) over a state container, for rows a server filters,
sorts, and pages. Pure TypeScript, no framework dependency.

Owns: the container the table's state lives in, the loading of its rows,
the query over its columns (`@zoobzio/query`), and row and bulk actions.
Delegates: every table feature (paging, sorting, selection, column order,
visibility, and sizing) to TanStack Table, data loading to `fetch`, and
state storage to the container.

## Usage

```ts
import { TableService, createTableState } from "@zoobzio/table";

const config = {
  columns: [{ accessorKey: "name", meta: { label: "Name" } }],
  getRowId: (user) => user.id,
};

const users = new TableService("users", config, createTableState(config), {
  fetch: async (params) => api.users(params),
});

await users.init();
users.table.getColumn("name")?.toggleSorting();
users.query.add({ kind: "filter", key: "status", value: "active" });
```

## The table

`service.table` is the TanStack table: its columns, header groups, rows,
and cells, and the APIs of every registered feature. There is no second API
over it. A view renders from it (`getHeaderGroups()`, `getRowModel()`,
`row.getVisibleCells()`) and writes through it (`setPageIndex`,
`column.getToggleSortingHandler()`, `row.toggleSelected()`,
`setColumnOrder`, `column.toggleVisibility()`, `setColumnSizing`).

The config is the table's options as TanStack takes them: `columns`,
`getRowId`, `initialState`, `defaultColumn`, `maxMultiSortColCount`, and
any other but the ones the service sets itself (`features`, `data`,
`state`, `atoms`, `rowCount`, `pageCount`, `manualPagination`,
`manualSorting`) and the table-wide switches its `permissions` answer for
(`enableSorting`, `enableMultiSort`, `enableHiding`,
`enableColumnResizing`, and `enableRowSelection` as a boolean). Beside
them sit the service's own: `actions`, `bulkActions`, `permissions`,
`literals`, `initialClauses`, `locale`, `currency`, and `timeZone`.

The registered features are `features`, exported with its type `Features`:
row pagination, row sorting, row selection, column ordering, column
visibility, column sizing, and column resizing. An option, a state slice, or an API of a
feature exists once the feature is listed there. `TableInstance<T>`,
`TableColumnDef<T>`, `TableColumn<T>`, `TableHeader<T>`, `TableRow<T>`,
and `TableCell<T>` are TanStack's types bound to them.

What the defaults are is TanStack's to say. The ones a view meets first:

- A page is 10 rows.
- Every column that reads a value sorts; `enableSorting: false` on a
  column turns it off. The first sort of a column runs ascending for
  strings and descending for anything else, by the rows loaded. A third
  sort clears it. A sort with Shift held adds to the list.
- A column is 150 pixels wide, no narrower than 20, unless it or
  `defaultColumn` says (`size`, `minSize`, `maxSize`).
- Rows select when the config names bulk actions; `enableRowSelection`,
  a predicate over the row, says which. A selection outlives the page it
  was made on.
- A column with `enableHiding: false` stays visible, and one with
  `enableResizing: false` keeps its size.

## Permissions

`permissions` is the one gate over what a visitor may do with the table: a
record of booleans and nothing else, so the answers of whatever permission
model the app has drop straight in. `true` grants, `false` takes away, and
a permission left out is granted (`TABLE_DEFAULT_PERMISSIONS`).

```ts
const config = {
  columns,
  permissions: {
    bulkActions: user.can("orders.write"),
    hide: user.can("orders.arrange"),
    reorder: user.can("orders.arrange"),
  },
};
```

| Permission    | Without it                                                                        |
| ------------- | --------------------------------------------------------------------------------- |
| `search`      | A view renders no toolbar search. The query stays live.                           |
| `sort`        | No column sorts: `column.getCanSort()` is `false`.                                |
| `multiSort`   | A sort replaces the sort: `column.getCanMultiSort()` is `false`.                  |
| `select`      | No row selects: `row.getCanSelect()` is `false`.                                  |
| `actions`     | `service.actions` is empty and `runAction` runs nothing.                          |
| `bulkActions` | `service.bulkActions` is empty, `runBulkAction` runs nothing, and no row selects. |
| `hide`        | No column hides: `column.getCanHide()` is `false`.                                |
| `reorder`     | A write of the column order through the table is dropped.                         |
| `resize`      | No column resizes: `column.getCanResize()` is `false`.                            |
| `pin`         | No column pins: `column.getCanPin()` is `false`.                                  |
| `pageSize`    | A change of the page size through the table is dropped.                           |
| `refresh`     | A view renders no refresh, and no sync menu. `fetch()` itself always fetches.     |

`service.can(permission)` is the check, and the table's own answers follow
it, so a view that renders from `getCanSort()` or `getCanHide()` needs
nothing more. A permission only takes away: a column's own
`enableSorting: false` stands under a granted `sort`, and rows select only
with `select`, `bulkActions`, and bulk actions to run.

The service reads the record on every check and never copies it, so a
reactive record, or one whose members are getters, is followed as it
changes. A permission taken away stops the interaction and leaves the
state as it is: a sort already in place stays, and `restore` puts a
snapshot in place whatever the permissions say, so a saved view reads the
same for every visitor. The gate is over the interface only. What a
visitor must not see or do is the server's to refuse.

### The server's part

The server filters, sorts, and pages, so the table holds one page and
renders its rows as fetched. The fetch is handed the `pagination` and
`sorting` slices as the table holds them, and the search:

```ts
fetch({ pagination, sorting, query, filters }) {
  // pagination: { pageIndex: 0, pageSize: 10 }
  // sorting:    [{ id: "placed", desc: true }, { id: "total", desc: false }]
  // query:      "acme"
  // filters:    [{ key: "status", value: "Active" }]
  return { data: rows, rowCount: 137 };
}
```

`sorting` is an ordered list, as an `ORDER BY` is; an `id` is a column's
id. `rowCount` is the count of every row the search leaves, which the
table reads its page count from.

A write of `pagination` or `sorting` refetches, unless it changes nothing.
A sort stays on the page it was made on. A change of page size keeps the
top row in view. A change of the query's clauses goes to the first page.

### Columns

A column is a TanStack column definition. What the service and its views
read beyond it sits on the column's `meta`:

```ts
const columns = [
  {
    accessorKey: "name",
    size: 240,
    meta: {
      label: "Name",
      type: "text",
      link: (row) => `/users/${row.id}`,
      operators: ["contains", "is"],
      defaultOperator: "contains",
    },
  },
  { accessorKey: "created", meta: { label: "Created", type: "date" } },
  { accessorKey: "owner", meta: { label: "Owner", values: owners.search } },
];
```

- `label`: the column's name, in its header and on its query field. Without
  one the column goes by its id.
- `type`: how a view renders the column's cells.
- `align`.
- `link`: the route of the column's cells. A view renders each cell of the
  column as a link to the route, with the cell's content inside.
- `filterable`, `operators`, `defaultOperator`, `values`: the column's
  query field, below.

`meta` is TanStack's `ColumnMeta` interface, widened by declaration
merging, so a layer may widen it further (an icon).

## Query

`service.query` is a query service over the filterable columns: one field
per column, keyed by its id, with the label, operators, default operator,
and values its `meta` declares. A column is filterable if it reads a value
and is not an `action` or an `image` one, or as its `meta.filterable` says. The table supplies no operators, as it gives an operator no
meaning: the consumer reads it from the filters its fetch is handed, so the
consumer names the vocabulary. A column that declares nothing is a bare
field, free entry and no operator stage, except a `date` or `datetime`
column, whose values default to the days the query's `dateValues` generates. Any view drives it: `add`, `remove`, `clear`,
or the draft a text view composes through. Free text is the query's
`text` literal, quoted in the draft, `"acme"`, and the field panel leads
with the option that opens the quote, labelled `Search`; the config's
`literals` replace the query's, so the option can be relabelled or a
literal added beside it. A change to its clauses goes to the
first page, refetches, and emits `filtered`. The fetch params carry its
`text` as `query` and its `filters`. `initialClauses` in the config are the
clauses it starts from.

```ts
users.query.add({ kind: "filter", key: "status", value: "Active" });
users.query.setDraft("Amount: over 40");
users.query.submit();
users.query.filters; // [{ key: "status", value: "Active" }, { key: "amount", op: "over", value: "40" }]
```

A property of a column's `meta` beyond the ones the table and its views
read is carried onto its field, so the search draws the field as the
column does; its `link` stays off the field.

### Date values

A `date` or `datetime` column that declares no `values` suggests days,
`YYYY-MM-DD`, generated from the term by the query's `dateValues`, so a
visitor filtering on a date always has an option as long as the term is
date syntax. Today is read in the config's `timeZone`. A column's own
`values` replace the days; `dateValues` is exported by `@zoobzio/query`,
so a column can wrap it. The generation rule is the query's to document.

A column's `values` may also be a provider that asks an API and gives its
values a page at a time; the query's README documents the contract. The
query emits `failed` when one throws or rejects: `users.query.on("failed", …)`.

## Datasets

A table with no backend behind it reads a **dataset**: its rows, built
once into a file an app serves beside its pages, with what a search and
a sort ask of each read off it ahead. A dataset is defined, built, and
opened:

```ts
import {
  buildTableDataset,
  defineTableDataset,
  openTableDataset,
} from "@zoobzio/table";

// As the app is built.
const orders = defineTableDataset<Order>({
  load: () => api.orders(),
  key: "id",
  columns: [
    { accessorKey: "id", size: 112, meta: { label: "Order" } },
    { accessorKey: "status", meta: { label: "Status", type: "enum" } },
    {
      accessorKey: "total",
      meta: { label: "Total", type: "currency", operators: ["over", "under"] },
    },
    { accessorKey: "placed", meta: { label: "Placed", type: "datetime" } },
  ],
  initialState: { sorting: [{ id: "placed", desc: true }] },
});
const bundle = await buildTableDataset(orders); // plain JSON

// In a browser.
const dataset = openTableDataset(bundle);
const table = new TableService(
  "orders",
  dataset.config,
  createTableState(dataset.config),
  dataset.actions,
);
```

The definition is how the rows are had, and all of it runs in the build:
`load` fetches every one of them, in the order a table with no sort shows
them, and the dataset fixes the `key` a row is told by, the `columns`,
the `initialState`, and the `locale`, the `currency`, and the `timeZone`
of every table over it. The bundle holds none of the definition's
functions, only what they gave. The rows are served as JSON, so a `Date`
reaches a browser as the text of one.

A column of a dataset is a column of the table as plain data: the
`accessorKey` it reads a row by, which is its id, TanStack Table's
`size`, `minSize`, `maxSize`, `enableSorting`, `enableHiding`,
`enablePinning`, and `enableResizing`, and its `meta`, but for a `link`,
which is a function. A cell is drawn by the column's `type`.

Over a backend the server gives a filter, an operator, and a sort their
meaning. Here the dataset does, through
[`@zoobzio/search`](../search/), which indexes the rows as
the dataset is built and answers the search in a browser. What every kind
of dataset has in common, and the form of its bundle, is
[`@zoobzio/dataset`'s](../dataset/). Each column that is
filtered on or sorted by is a field of the index, compared by
[the matcher](../search/#matchers) of its `type`,
`TABLE_DATASET_MATCHES`:

| `type`                           | Matcher    | Filters by                    | Sorts by             |
| -------------------------------- | ---------- | ----------------------------- | -------------------- |
| `text`, `enum`, `boolean`, `url` | `text`     | Words, case and accents aside | The dataset's locale |
| `number`, `currency`, `filesize` | `number`   | Amounts                       | Amount               |
| `date`                           | `date`     | Days                          | Day                  |
| `datetime`                       | `datetime` | Days                          | Instant              |
| `image`, `action`                | none       | Nothing                       | Nothing              |

A column of no type is matched as `text`. The `operators` of a column's
`meta` are its matcher's, and a filter with none is read as the matcher's
default. `values` is what the value stage suggests: by default every
value the rows hold of a column matched as text, and days of a date;
`false` leaves the value free entry, and a list is suggested as given. A
column's `read` gives what the search holds of a row in place of the
property itself, one value, many, or none: a boolean read as `Yes` and
`No`, say. A cell shows the property whatever `read` gives.

A column the index holds nothing of does not sort: one of a type with no
matcher, and one that turns off both `meta.filterable` and
`enableSorting`. `search` names the words of a row the free text is
looked for in, by default what its `text` columns and its columns of no
type hold, and `false` leaves the dataset with none; `stopWords` are the
words left out of it, English's by default for an English locale. Where
there is nothing to search by, the opened config grants no `search`.

An open dataset answers a fetch from its index, a page at a time: the
rows the free text and the filters leave, in the order the `sorting`
gives, each sort breaking the ties of the one before it, and the count of
all of them. With no sort they are in the order they were loaded. What a
search found is kept until another is asked, so the pages of one search
are cut from one answer. `dataset.search(params)` is the same answer, at
once.

The bundle is `{ kind, version, built, fields, index, config, records }`, as [`@zoobzio/dataset`](../dataset/#building) builds one.

`openTableDataset` takes the bundle, or the [`DatasetService`](../dataset/) an
app loaded it into, which holds the bundle and keeps what a search found.
Open a dataset once and hand it to each table over it: each has a
container of its own, and all of them read one copy of the rows. A
dataset has no `refresh`, so a table over one has no sync, and it names
no actions: a table lays its own over the opened config and its wiring.

## Sync

A table refreshes by `fetch`. With a `refresh` in its wiring it also has
a `sync`, a [`@zoobzio/sync`](../sync/) service over its container, and a
visitor may keep the page alive on an interval. Without one
`service.sync` is `undefined`.

The refresh is the sync's poll. It is handed what the fetch is, and
`since`, the mark of the page the table holds, and answers one of three
ways:

```ts
// One round trip: the endpoint the fetch asks, with `since`. It answers
// nothing where nothing changed, and the page as it now stands where
// something did.
refresh: async (params) => (await api.users(params)) ?? null,

// A cheap probe: `true` and the table fetches again itself.
refresh: ({ since }) => api.usersChanged(since),
```

Nothing, or `false`, keeps the page and the mark. A page lands as a
fetch's does, without `loading`, so a table kept alive does not flicker,
and emits `updated`. One that comes back to a table that has moved on
since (a fetch began, or landed) is dropped.

Every page that lands marks the sync: with the result's own `since`
where it names one (the server's reading of its clock, a version), and
otherwise with the visitor's clock as the request was made. So `fetch` may
return `{ data, rowCount, since }` and the next refresh is asked from exactly there.

`config.sync` is the sync's config: the `intervals` a visitor may pick
from and the `interval` the table starts on, off by default. The sync
polls only while a view watches it; see its README for the loop.

```ts
const synced = { ...config, sync: { interval: 30_000 } };
const table = new TableService("table", synced, createTableState(synced), {
  fetch,
  refresh,
});
const stop = table.sync?.watch();
```

## The state container

The service reads and writes the `state` container, and so does the table:
each slice of TanStack's state sits in it under TanStack's name
(`pagination`, `sorting`, `rowSelection`, `columnOrder`, `columnPinning`,
`columnVisibility`, `columnSizing`), beside the fetched page (`data`,
`rowCount`), `loading`, `initialized`, the query's clauses, draft, and
suggested values, and the sync's `interval`, `since`, and `syncing`. The table holds no state of its own: every read of a
slice is a read of the container, so a write from anywhere (a hydrated
payload, another service over the same container) is what the table
renders next. The container can be a plain object or a reactive proxy.
Each member is replaced as a whole, so a proxy tracks every change, and it
is plain JSON, so a server payload carries it.

```ts
createTableState(config); // plain: tests, Node
reactive(createTableState(config)); // Vue
useState(`table-${id}`, () => createTableState(config)).value; // Nuxt, shared by id
```

`createTableState` starts each slice from TanStack's default under the
config's `initialState`, which is also what the table's resets
(`resetColumnOrder()`, `resetColumnSizing()`, `resetSorting()`) restore,
and the sync on the config's `sync.interval`.

## Snapshot and restore

`snapshot()` is the table as a visitor arranged it, as plain data: the
`sorting`, `columnOrder`, `columnPinning`, `columnVisibility`, and
`columnSizing` slices,
the `pageSize`, the query's `clauses`, and the sync's `interval`. The page index, the selection,
the rows, and the draft are not part of it. `restore(snapshot)` puts one
in place from the first page, in one fetch, where writing the slices one
at a time through the table would fetch per write. Before `init` it
fetches nothing, and the first fetch reads what it left.

The `interval` is the sync's, so a saved view carries how it keeps itself
up to date: restoring one sets the interval through the sync, which starts
its wait over, and an interval the sync does not offer is left out. A
service with no sync keeps the interval its container holds.

```ts
const saved = table.snapshot();
table.table.setSorting([{ id: "total", desc: true }]);
table.restore(saved); // one fetch
```

The pair is what [`@zoobzio/views`](../views/) reads and applies a saved
view through. A restore gives back what it was given, with one exception:
the clauses go through the query, so a clause it rejects is left out, and
a filter on a column with operators takes the default operator when it
names none. Save a filter with its operator.

## Middleware

`options.get.state.<field>` and `options.set.state.<field>` receive the value
of the field and return the value the service uses. A missing slot passes the
value on.

```ts
new TableService(id, config, state, wiring, {
  set: { state: { draft: (draft) => draft.trim() } },
});
```

## Events

`on(event, listener)` subscribes. Listeners run in subscription order, after
the write lands. The return value removes the listener.

- `change`: a field of the container was written, by the service or
  through the table. `{ field, before, after }`, narrowed by `field`.
- `updated`: a fetch settled, or a refresh landed a page. `{ id, rowCount }`.
- `filtered`: the query's clauses changed. `{ id, query, filters }`.
- `restored`: a snapshot replaced the arrangement. `{ id, snapshot }`.

```ts
const off = table.on("change", (change) => {
  if (change.field === "pagination") track(change.after.pageIndex);
});
```
