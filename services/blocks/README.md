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
that draws), and state storage (the container).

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
- `fetch(payload)`: answers the payload with the renderer's props. It may
  answer at once; a value is awaited as a promise is.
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

## Fetching

`init()` fetches every block once, and does nothing over a container that
was initialized: a container filled as a page is built carries to the
visitor, and nothing is fetched again. `fetch()` fetches them all anew, and
`fetch(id)` one. Every adapter's fetch is called before anything is
awaited, and each answer lands as it comes.

A block stands as `idle` (never fetched), `pending`, `ready`, or `failed`.
A block fetched again keeps its props until the new ones land. An answer
that a later fetch of the same block overtook, or whose block was
removed, is dropped.

A block fails where its `type` names no adapter, its payload does not
pass the schema, or its fetch throws. It is marked `failed` with the
failure's message, its props are dropped, and `failed` is emitted with
the stage and the cause.

`refresh(id?)` fetches only the blocks whose payload is not the one they
were last fetched with. It is what a watcher calls: the service's own
`update` and `insert` call it for a watched block, and the layer that
draws the blocks calls it when a payload built over reactive state
changes.

## The list

- `load(blocks)` replaces the list. A block that stays, by id, keeps what
  was fetched for it.
- `insert(draft, index?)` adds a block, at the end without an index, and
  names one that has no id.
- `move(id, index)`, `remove(id)`, and `update(id, patch)`, where the
  patch is any of `payload`, `draw`, and `settings`.

Nothing is stored: the app reads `blocks` and saves it where it keeps it.

## The state container

`createBlocksState(blocks)` builds the plain initial container:

```ts
{
  blocks, // Block[]
  entries, // Record<string, Entry>: by block id, { status, props, error }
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
