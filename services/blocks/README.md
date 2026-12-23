# @zoobzio/blocks

Headless blocks service. Pure TypeScript, no framework dependency.

A page is a list of blocks, drawn as rows. A block is a small config,
`{ id, type, payload, draw, settings }`, data that survives JSON: `type`
names an **adapter**, `payload` is the query the adapter answers, and
`draw` is how the answer is drawn. An adapter is tied to one **renderer**
and answers a payload with exactly what that renderer draws; many adapters
may share a renderer. Owns: the list, what was fetched for each block, and
where each stands. Delegates: the answer to a payload (the adapter's
`fetch`), the drawing (a renderer is a key here, a component in the layer
that draws), the context the blocks are fetched in (the layer that
captures it), and state storage (the container).

The service knows nothing of pages: where a list is stored, what it is
the page of, and when it is fetched are the app's.

## Usage

```ts
import {
  BlocksService,
  createBlocksState,
  defineAdapter,
} from "@zoobzio/blocks";
import { z } from "zod";

// One type of block: sermons, drawn by the `cards` renderer.
const sermons = defineAdapter({
  renderer: "cards",
  schema: z.object({ limit: z.number() }),
  draw: { columns: 3 },
  fetch: async ({ limit }) => {
    const latest = await api.sermons({ limit });
    return {
      items: latest.map((sermon) => ({
        title: sermon.title,
        subtitle: sermon.speaker,
      })),
    };
  },
});

declare module "@zoobzio/blocks" {
  interface Adapters {
    sermons: typeof sermons;
  }
}

const blocks = new BlocksService("home", {}, createBlocksState(stored), {
  adapters: { sermons },
});

await blocks.init(); // every block's fetch, together
blocks.resolved; // each block as a view draws it
```

`stored` is the list as the app keeps it:

```ts
[
  { id: "a1", type: "sermons", payload: { limit: 3 } },
  { id: "b2", type: "sermons", payload: { limit: 6 }, draw: { columns: 2 } },
];
```

## Renderers and adapters

Both are registries the app extends by declaration merging, so every
block is checked against them.

`Renderers` names what each renderer draws, as `props`, and every setting
it has, as `draw`. It is empty here: `@zoobzio/vue` adds the ones it ships
(`prose`, `hero`, `cards`, `list`, `embed`), and an app adds its own.

```ts
declare module "@zoobzio/blocks" {
  interface Renderers {
    quote: { props: { text: string }; draw: { align: "start" | "center" } };
  }
}
```

`Adapters` names the app's adapters by the `type` a block uses. With it
declared, `Block` is a union the `type` discriminates: a payload of the
wrong shape, a `draw` the renderer has no setting for, and a `type` with
no adapter are each a type error.

`defineAdapter` infers the renderer and the schema, so an adapter's
`fetch` is checked against what its renderer draws, and its argument is
the schema's output. An adapter is:

- `renderer`: the key of the one renderer it is tied to.
- `schema`: a Zod schema of the block's payload.
- `context`: a Zod schema of what the adapter reads of the
  [context](#context), optional.
- `fetch(payload, context)`: answers the payload with the renderer's
  props. It may answer at once; a value is awaited as a promise is.
- `draw`: the adapter's own settings over the renderer's defaults.
- `label`, `description`: what a builder lists the adapter by, each
  optional. Display only.

`roster` is the adapters on offer, each under its `type`, in the order the
service was handed them: what a builder lists to add a block from, and
reads a block's schema and renderer from. The list and each offer are
frozen, so a reactive proxy never wraps an adapter's schema.

```ts
blocks.roster; // [{ type: "sermons", renderer: "cards", label, schema, ... }]
```

A payload is a query. For a block whose content is written in a builder,
the payload is the content, and the fetch hands it back.

## Draw

A renderer declares every setting it has. Each layer is a deep partial of
them, laid over the one before:

1. the renderer's own defaults,
2. the adapter's `draw`,
3. the block's `draw`.

Plain objects merge member by member; an array replaces the one under it.
The service lays the block's over the adapter's as `resolved[].draw`; a
renderer lays that over its own defaults with `merge`, exported here.

## Settings

`settings` is how the service treats a block, whatever draws it. The
defaults are laid under the config's `settings`, and those under a
block's own.

| Setting   | Default     | What it does                                                                                                                    |
| --------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `watch`   | `false`     | The block is fetched again when its payload changes.                                                                            |
| `failure` | `"isolate"` | What a block that fails does to a fetch of them all: `isolate` leaves the rest, `throw` lets them settle and rejects the fetch. |

The config is the app's, not the page's: a site built ahead sets
`failure: "throw"` so a broken block fails the build, and a builder sets
`watch: true` over the same stored list.

## Context

A block is stored once and drawn in many places: the one page at
`/people/ada` and at `/people/grace`. The **context** is what was
captured of where the blocks are drawn, and the service is handed it as
an action, a function read as each block is fetched:

```ts
const blocks = new BlocksService("person", {}, state, {
  adapters: { profile },
  context: () => ({ params: { id: route.params.id } }),
});
```

`Context` is a registry as `Renderers` is, empty here: the layer that
captures a context declares what it holds, and an app adds its own. It is
data that survives JSON.

```ts
declare module "@zoobzio/blocks" {
  interface Context {
    params: Record<string, string>;
  }
}
```

An adapter names what it reads of the context, as a schema, and its
fetch is handed what the schema yields and no more:

```ts
const profile = defineAdapter({
  renderer: "cards",
  schema: z.object({ limit: z.number() }),
  context: z.object({ params: z.object({ id: z.string() }) }),
  fetch: async ({ limit }, { params }) => {
    const books = await api.books({ author: params.id, limit });
    return { items: books.map((book) => ({ title: book.title })) };
  },
});
```

So the schema says three things. A block drawn where the context has not
what its adapter reads, a `profile` on a page with no `id`, fails at the
`context` stage, unfetched. A block is fetched again when what its
adapter reads has moved, and for nothing else the context holds. And a
builder reads off `roster` what a type of block needs of the page it is
put on. An adapter with no `context` is handed `undefined`, and its
blocks are not fetched again as the context changes.

`blocks.context` is the context as it stands. `refresh()` fetches the
blocks whose adapter reads what moved, which is what the layer that draws
the blocks calls as the context changes.

## Fetching

`init()` fetches every block once, and does nothing over a container that
was initialized: a container filled as a page is built carries to the
visitor, and nothing is fetched again. The one exception is a block that
was fetched in another context, what its adapter reads having moved since:
a container filled at one address of a page and read at the next.
`fetch()` fetches them all anew, and
`fetch(id)` one. Every adapter's fetch is called before anything is
awaited, and each answer lands as it comes.

A block stands as `idle` (never fetched), `pending`, `ready`, or `failed`.
A block fetched again keeps its props until the new ones land, where it
is fetched in the context they were answered in; one fetched in another
holds none while the fetch is out, so nothing of another address is
drawn. An answer that a later fetch of the same block overtook, or whose
block was removed, is dropped.

A block fails where its `type` names no adapter, its payload does not
pass the schema, the context does not pass its adapter's, or its fetch
throws. It is marked `failed` with the
failure's message, its props are dropped, and `failed` is emitted with
the stage and the cause.

`refresh(id?)` fetches only the blocks that were never fetched, and
those whose payload, or what their adapter reads of the context, is not
what they were last fetched with. It is what a watcher calls: the
service's own `update` and `insert` call it for a watched block, and the
layer that draws the blocks calls it when a payload built over reactive
state changes, and when the context does. What a block was last fetched
with is held in its entry, so every service over a container agrees on
it, the visitor's over the one a server filled among them.

## The list

- `load(blocks)` replaces the list. A block that stays, by id, keeps what
  was fetched for it.
- `insert(draft, index?)` adds a block, at the end without an index, and
  names one that has no id.
- `move(id, index)`, `remove(id)`, and `update(id, patch)`, where the
  patch is any of `payload`, `draw`, and `settings`.

Nothing is stored: the app reads `blocks` and saves it where it keeps it.

Where the list is held somewhere else already, a region of a page's
draft, say, the service is handed that as its `source`, and keeps no
copy of it:

```ts
const blocks = new BlocksService("main", {}, createBlocksState(), {
  adapters,
  source: {
    read: () => draft.regions.main,
    write: (list) => {
      draft.regions.main = list;
    },
  },
});
```

`blocks`, `resolved`, and `find` read the list off the source on each
access, so a reactive source makes them reactive, and every edit above
writes the whole list to it. The container's own `blocks` is left as it
was made, and holds what was fetched alone. A list that changed under
the service is not fetched for by itself: `refresh()` fetches the blocks
new to it and those whose payload changed, and drops what was held of
the ones that left.

## Writing back

A fetch goes one way: a payload in, what the renderer draws out. An
adapter whose payload holds the content itself can go the other way too,
with a `write`: it is handed the payload as it is stored and the members
that were edited of what the renderer draws, and answers with the whole
payload. A member that is there and `undefined` was taken away.

```ts
const welcome = defineAdapter({
  renderer: "hero",
  schema: z.object({ body: z.string(), image: Image.optional() }),
  fetch: ({ body, image }) => ({ body: rich(body), media: image }),
  write: (payload, props) => ({
    ...payload,
    ...(props.body && { body: toHtml(props.body) }),
    ...("media" in props && { image: props.media }),
  }),
});
```

`write(id, props)` of the service runs it and stores the payload as
`update` does, so the block is `updated`, and fetched again where it is
watched. It answers `false`, and writes nothing, for a block whose
adapter has no `write`: what a query answers with is not what its payload
holds, so such a block is edited through its form alone. This is what a
layer calls for a block that is edited where it is drawn.

## The state container

`createBlocksState(blocks)` builds the plain initial container:

```ts
{
  blocks, // Block[]
  entries, // Record<string, Entry>: by block id, { status, props, error, asked }
  loading, // while a fetch is out
  initialized,
}
```

The service replaces each member as a whole, so a reactive proxy tracks
every change, and `resolved` read under one is reactive. Everything in it
survives JSON, a failure's message in place of the error.

## Middleware

The fifth constructor argument takes per-field middleware over reads and
writes of the container, as every service of the kit does.

## Events

| Event         | When                                              |
| ------------- | ------------------------------------------------- |
| `change`      | Any field of the container was written.           |
| `initialized` | The first fetch of them all settled.              |
| `loaded`      | The list was replaced.                            |
| `inserted`    | A block was added.                                |
| `moved`       | A block changed place.                            |
| `removed`     | A block was taken out.                            |
| `updated`     | A block's payload, draw, or settings changed.     |
| `fetched`     | A block's props landed.                           |
| `failed`      | A block failed, with the `stage` and the `cause`. |

`on(event, listener)` subscribes and returns the function that removes
the listener.
