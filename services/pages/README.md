# @zoobzio/pages

Headless pages service. Pure TypeScript, no framework dependency.

A site is a tree of pages, and a page is a small record,
`{ kind, config, regions }`, data that survives JSON: `kind` names the
**variant** the page is made as, `config` is that variant's own settings,
and `regions` is its blocks, a list under the name of each part of the
page that holds one, as [`@zoobzio/blocks`](../blocks/) holds a list.
Owns: the tree, the page that is open, a draft of what it is made of,
whether the draft has moved off what was saved, and the lifecycle around
them. Delegates: every read and write (the actions of the wiring), what a
block is and how it is fetched (the blocks service), the layout of a
kind (a component, in the layer that draws), and state storage (the
container).

The service is what an admin edits a site through. A site that only
draws a page it was handed needs no service: [`readPage`](#reading-a-page)
reads one through its kind.

## Usage

```ts
import { PagesService, createPagesState, defineKind } from "@zoobzio/pages";
import { z } from "zod";

// One kind of page: blocks one under another.
const stack = defineKind({
  label: "Stack",
  schema: z.object({}),
  regions: ["main"],
});

declare module "@zoobzio/pages" {
  interface Kinds {
    stack: typeof stack;
  }
}

const pages = new PagesService("site", { kind: "stack" }, createPagesState(), {
  kinds: { stack },
  tree: () => api.getPages(),
  fetch: (id) => api.getPagesById(id),
  create: (draft) => api.postPages(draft),
  update: (id, body) => api.putPagesById(id, body),
  write: (id, write) => api.putPagesByIdContent(id, write),
  publish: (id) => api.putPagesByIdPublished(id),
  unpublish: (id) => api.deletePagesByIdPublished(id),
  move: (id, move) => api.putPagesByIdPosition(id, move),
  remove: (id) => api.deletePagesById(id),
});

await pages.init(); // the tree
await pages.open(pages.at("/about")!.id);
pages.fill("main", blocks); // edit the draft
pages.drifted; // true
await pages.save();
```

The actions are those of an API over the pages, and the endpoints of
[`@zoobzio/operations`](../../packages/operations/#pages) answer in the
shapes they take: the tree nested, a page whole.

## Kinds

`Kinds` names the app's kinds by the `kind` a page uses. It is empty
here, and the app extends it by declaration merging. With it declared,
`Content` and `Page` are unions the `kind` discriminates: a config of the
wrong shape and a `kind` the app has none of are each a type error.

`defineKind` infers the schema and the names of the regions. A kind is:

- `schema`: a Zod schema of the page's config.
- `regions`: the names of the parts of the page that each hold a list of
  blocks, in the order a builder lists them.
- `label`, `description`: what a builder lists the kind by, each
  optional. Display only.

A kind lays nothing out. The layer that draws pairs each key with a
component, which is handed the config and a list for each region.

`roster` is the kinds on offer, each under its `key`, in the order the
service was handed them. The list and each offer are frozen, so a
reactive proxy never wraps a kind's schema.

### Framed kinds

`frameKind` frames a kind: the kind as given, with a `header` region
before its own and a `footer` after them. Each is a region as any other,
a list of blocks, and nothing says what blocks it holds. The two names
are the same under every framed kind, so a page recast from one to
another keeps what its header and its footer hold.

```ts
import { frameKind } from "@zoobzio/pages";

const trio = frameKind({
  label: "Trio",
  schema: z.object({}),
  regions: ["start", "main", "end"],
});
trio.regions; // ["header", "start", "main", "end", "footer"]
```

Two framed kinds come with the package, for an app to register under
the keys it chooses:

| Kind        | Regions                             | Config                                |
| ----------- | ----------------------------------- | ------------------------------------- |
| `stackKind` | `header`, `main`, `footer`          | none                                  |
| `splitKind` | `header`, `main`, `aside`, `footer` | `side`: `start` or `end`, the default |

```ts
import { splitKind, stackKind } from "@zoobzio/pages";

declare module "@zoobzio/pages" {
  interface Kinds {
    stack: typeof stackKind;
    split: typeof splitKind;
  }
}
```

[`@zoobzio/vue`](../../integrations/vue/) has the layout of each, and
the frame an app's own layout stands in.

## Reading a page

```ts
import { readPage } from "@zoobzio/pages";

const reading = readPage(kinds, page);
if (reading.ok) {
  reading.kind; // the kind, under its key
  reading.config; // through the kind's schema
  reading.regions; // a list for each region the kind draws, in its order
  reading.held; // the lists it does not draw
} else {
  reading.stage; // "kind" or "config"
  reading.cause;
}
```

A page whose `kind` names none the app has, or whose `config` does not
pass the kind's schema, is not drawn, and the reading says which. A
region the kind names and the page holds no list for is drawn empty. A
list under a name the kind does not have is `held`: kept in the page,
and not drawn.

`reading` on the service is the draft read this way, and `unread` holds
`{ stage, error }` while it cannot be read: the page still opens, so its
kind can be put right. `failed` is emitted when a draft stops being
readable, with the stage and the cause.

## The tree

`tree` is the root, a node with its `children` in their order, each a
node in turn, as the API answers with it. A node is what a page is known
by and where it stands: `{ id, parentId, slug, position, path, title,
description, nav, status, kind, revision }`.

- `nodes`: every node, in the order of the tree.
- `find(id)`, `at(path)`: one node. A slash at the end of a path is not
  part of it.
- `match(path)`: the node an address answers to, and the
  [parameters](#parameters) read off it.
- `trail(id)`: the nodes from the root down to a page.
- `live(id)`: whether a page is on the site: it and every page above it
  are published.

`init()` loads the tree once, and does nothing over a container that
was initialized. `load()` reads it again.

Each of these calls its action and holds the answer:

| Method                          | Then                                                       |
| ------------------------------- | ---------------------------------------------------------- |
| `create(draft)`                 | reads the tree again. The kind is the config's without one |
| `update(id, body)`              | reads the tree again: a slug is in every path under it     |
| `move(id, { parentId, index })` | reads the tree again                                       |
| `remove(id)`                    | closes the page where it is open, and reads the tree again |
| `publish(id)`, `unpublish(id)`  | writes the node's status in the tree, and reads nothing    |

Where the page is the one open, `page` follows it: its path, its title,
its status. Its draft and the revision it was read at stay as they are.

### Parameters

A page whose slug is a parameter, `:id`, stands for every address that
has one segment there: one stored page at `/people/:id` is drawn at
`/people/ada` and at `/people/grace`. `at` finds a page by the path it
is stored at, and `match` by an address a visitor is at:

```ts
pages.match("/people/ada");
// { node: <the page at /people/:id>, params: { id: "ada" } }
```

The address is walked down from the root, a segment to a level. A page
of that very slug is taken before a parameter, so `/people/new` is its
own page where there is one, and the parameter is tried where the pages
under the first do not answer the rest of the address. A parameter is
one segment, never none and never several. The segments are read as they
are given: hand it an address decoded, as a router holds one.

What was read off the address is the layer's to hand on, as the
[context](../blocks/#context) the page's blocks are fetched in.

- `matchPage(tree, path)`: the same over a tree, with no service.
- `paramOf(slug)`, `paramsOf(path)`: the parameter a slug names, and
  those a path holds: a page with any stands at no one address, and a
  menu leaves it out.
- `fillPath(path, params)`: the address of such a page for the values it
  is given, each encoded, or nothing where one is missing.

## The open page

`open(id)` reads a page whole and starts a draft from it. `page` is the
page as it was last read or saved, and `draft` is what it is made of as
it is being edited. `drifted` is whether the two differ, by their data:
a draft edited back to what was saved has not drifted.

- `fill(region, blocks)` writes the list of one region.
- `edit({ kind, config, regions })` writes any of the three, each whole.
- `recast(kind)` makes the draft another kind. Every region is kept,
  those the new kind does not draw among them, so a recast back loses
  nothing. The config starts over.
- `revert()` puts the draft back to what was saved.

`open` and `close` leave things as they are while the draft has drifted,
and return `false`: the app asks its user, and calls again with
`{ force: true }`. An answer that a later `open`, or a `close`, overtook
is dropped.

## Saving

`save()` stores the draft over the revision the page was read at, and
resolves to whether it was stored.

- A draft its kind cannot read is not stored: `unread` says why.
- A page that has been written since is not stored either. The `write`
  action answers `{ stale: true, revision }` in place of a page,
  `conflict` holds the revision the page has come to, and `stale` is
  emitted. The draft is kept.

A conflict is settled one of two ways: `save({ overwrite: true })`
stores the draft over whatever is held, and `refresh()` reads the page
again and starts the draft over from it.

An edit made while a save is out stays in the draft, over what was just
saved.

An action that throws is rethrown to the caller, after `failed` is
emitted with its stage.

## The state container

`createPagesState(tree?)` builds the plain initial container:

```ts
{
  tree, // Node | null
  page, // the open page, as last read or saved
  draft, // { kind, config, regions }, as it is being edited
  unread, // { stage, error } while the draft cannot be read
  conflict, // the revision a stale save found
  loading, // while the tree is read
  opening, // while a page is read
  saving, // while any write is out
  initialized,
}
```

The service replaces each member as a whole, so a reactive proxy tracks
every change, and `drifted`, `reading` and `nodes` read under one are
reactive. Everything in it survives JSON.

## Middleware

The fifth constructor argument takes per-field middleware over reads and
writes of the container, as every service of the kit does.

## Events

| Event                      | When                                                    |
| -------------------------- | ------------------------------------------------------- |
| `change`                   | Any field of the container was written.                 |
| `initialized`              | The tree loaded for the first time.                     |
| `loaded`                   | The tree was read, the first time or again.             |
| `opened`, `closed`         | The open page changed.                                  |
| `edited`                   | The draft was written.                                  |
| `reverted`                 | The draft was put back to what was saved.               |
| `saved`                    | The draft was stored.                                   |
| `stale`                    | A save found the page written since, with its revision. |
| `created`, `updated`       | A page was made, or what it is known by was written.    |
| `moved`, `removed`         | A page changed place, or was taken out.                 |
| `published`, `unpublished` | A page was let onto the site, or taken off it.          |
| `failed`                   | Something failed, with the `stage` and the `cause`.     |

`on(event, listener)` subscribes and returns the function that removes
the listener.
