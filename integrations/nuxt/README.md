# @zoobzio/nuxt

Nuxt layer for the foundation design system. It carries the Nuxt-only
wiring over [`@zoobzio/vue`](../vue/) and the headless services in
`services/`: `useState`-backed stores, hook-bus factories, and the app shell.

## Usage

Extend the layer from your app's `nuxt.config`:

```ts
export default defineNuxtConfig({
  extends: ["@zoobzio/nuxt"],
});
```

Nothing is injected implicitly: no directory is scanned for components
or composables, and bare component tags do not resolve. The registries
behind Nuxt's two virtual modules stay live, filled only by
`modules/imports/`, so a consumer imports from them explicitly:

- `#components` carries the components of `@zoobzio/vue`. The ones that
  hold links come as the layer's own wrappers, which render every link
  through `NuxtLink` (see [Components](#components)). It also carries
  `Icon`, from `@icon-sheets/nuxt` (see [Icons](#icons)).
- `#imports` also carries `useUntheme`, `useUnthemeRenderer`, and
  `useUnthemeCatalog`, from `@untheme/nuxt` (see [Theme](#theme)).
- `#imports` carries the `define*` constructors of `@zoobzio/vue` and the
  layer's own surface: the composables, factories, stores, and constants
  as values, and everything under `types/` as types. It also carries the
  types of `@zoobzio/vue` a consumer writes against: the component
  contracts (`SelectProps`, `TableSlots`, …), the shared item types
  (`Option`, `Link`, …), and the `define*` and `pt` vocabulary
  (`Definition`, `PT`, …). Where the layer widens a vue item type, as
  `MenuItem` with its `icon`, `#imports` serves the layer's under the
  vue name.

A consumer never depends on `@zoobzio/vue` itself. The package's
composables are not registered, nor are the types behind them (`forward`,
`refs`, `service`, `events`, `slots`, `context`); they build the
components and are not a consumer surface. Nor are the layer's `utils/`,
which are the factories' plumbing.

```ts
import { Autocomplete, Select, Table } from "#components";
import { defineAutocomplete, defineSelect } from "#imports";
import { createTable, useHooks, useLogger } from "#imports";
import type { TableOptions } from "#imports";
import type { Option, SelectProps } from "#imports";
```

The same files also ship through subpath exports, the same way
`@zoobzio/vue` ships `src/`, for code outside the Nuxt build:

```ts
import { createTable } from "@zoobzio/nuxt/factories/table";
```

## Components

The components of `@zoobzio/vue` render links through a `link` passthrough
part whose recipe is a plain anchor, and leave their icons to slots. The
layer wraps each component that holds a `link` part, draws an icon, or
renders another wrapped component through a part (thirty of them, listed
in `WRAPPED` of `modules/imports/constant.ts`) in `app/components/`. A
wrapper lays `NuxtLink` under the `link` part, so navigation goes through
the router with no setup, and fills the icon slots from the contract (see
[Icons](#icons)). `#components` serves the wrapper under the vue
component's name; the vue component itself is not registered.

A wrapper is one call to `wrap` of `@zoobzio/vue`: the vue component, a
`pt` layer, and the slot defaults of [Icons](#icons). It is typed as the
vue component itself, so it is the same contract (props, emits, slots,
and `ctx`) the `@zoobzio/vue` types on `#imports` describe. A consumer's
`pt.link` composes with the layer's, so an override keeps `NuxtLink`
unless it sets `as` itself. A disabled item has no `href`, and `NuxtLink`
renders it as an inert anchor.

```vue
<script setup lang="ts">
import { Breadcrumb } from "#components";
import type { BreadcrumbItem } from "#imports";

const items: BreadcrumbItem[] = [
  { key: "home", label: "Home", link: { to: "/" } },
  { key: "docs", label: "Docs" },
];
</script>

<template>
  <!-- "Home" renders as <NuxtLink href="/">; `pt.link` adds a class -->
  <Breadcrumb :items="items" :pt="{ link: () => ({ class: 'crumb' }) }" />
</template>
```

`Table` and `Browser` lay the part under their nested manifests (`pt.body`
and `pt.files`), so a consumer's part at the same path composes the same
way. Where a vue component renders another of its own as a part, the
wrapper names the layer's wrapped component through the part's `as`, so
nested components navigate through `NuxtLink` and draw their icons
without the consumer reaching in: the table's row actions and the
browser's file and folder actions and its sort options render through the
layer's `Menu`, the browser's trail through its `Breadcrumb` (under
`pt.head`), the explorer's tree through its `Tree` and its actions,
sort options and checkboxes as the browser's are, its search through the layer's `TableSearch`, the table's pagination, column
manager command, and checkboxes through its `Pagination`, `Command`, and
`Checkbox`, a form's fields through its `FormField` (and its groups
through `FormGroup`, at every depth) and that field's
controls through its `Select`, `MultiSelect`, `Checkbox`, `DatePicker`,
`TagsInput`, `FileInput`, `ImageInput`, and `RichText`, and the facets', keywords', and
date filters' popover contents through its `Command`, `TagsInput`,
`SegmentedControl`, `DateGrid`, and `DateRangeGrid`.

## Icons

The components of `@zoobzio/vue` draw no icons. Where one belongs beside
content, the component has a `prepend` and an `append` slot around it
(`itemPrepend`, `triggerAppend`, `prevPrepend`, …), so an icon can lead,
trail, or both; where a button is one item (a `Fab`), the component has
one slot that replaces it (`refresh`, `actions`, `first`, …). The layer
loads
[`@icon-sheets/nuxt`](https://github.com/zoobzio/icon-sheets) with the
foundation contract from [`@zoobzio/icons`](../../packages/icons/) as its
default `iconSheets` option, so an app that extends the layer gets the
sprite inlined on every page and `<Icon name="…" />` on `#components`
with no setup. `IconAlias` on `#imports` is the alias union the app
compiles against.

An app with its own icons package passes it the usual way, and Nuxt
merges it over the layer's: the app's aliases join the foundation's, and
an alias the app declares again is rebound. See the icons package for the
contract and the merge.

```ts
export default defineNuxtConfig({
  extends: ["@zoobzio/nuxt"],
  iconSheets: { ...config, sets, prefix },
});
```

A wrapper fills those slots from the contract by default through the
`slots` option of `wrap`: the consumer's slot wins whenever it renders
one, and the wrapper's default fills in while it does not. A fixed role
draws its alias: `expand` after a select's, multi select's, or
accordion's trigger and as a tree branch's toggle; `prev` and `next` on
the date grids and pickers and `calendar` on a picker's trigger; `search`
before a command's filter and before an autocomplete literal option that
names no icon of its own (the text literal, the one that opens the quote
free text is typed in); `remove` on a tag's, a file's, and an image
input's remove button, `image` in an image input's placeholder and
`camera` before its pick label; `remove` also after an autocomplete chip's label; `close` on a toast's; `top` on a scroller's back-to-top; `check`
in a checkbox, and `indeterminate` in its place while the checkbox is neither on nor off, as a table's or a browser's select-all is over some of its rows; the PDF viewer's tools by key (`zoom-in`, `fit-width`, `rotate`, `pan`, `download`, …, see `PDF_TOOL_ICONS`), drawn as the editor's are, with `prev` and `next` on its search's two buttons, `expand` or `next` on a row of its outline that has rows under it, `annotate` on the tool of its annotations' panel, the panel's tools by key (`highlight`, `underline`, `strike`, `squiggly`, `draw`, `text-box`, `note`, `square`, `circle`, `line`), and `remove` on a row's delete; the editor's and rich text's tools by key (`bold`,
`bullet-list`, `undo`, …, see `EDITOR_TOOL_ICONS`), each drawn in place
of the button's text so the toolbar is icon-only, with the tool's label in
the visitor's locale as the button's accessible name and its `title`, the labels of the link's and the image's prompt (see `EDITOR_FIELD_TEXT`) in that locale too, and
`expand` after the block type dropdown's text, which reads in the
visitor's locale as its entries do; the calendar's steps by key (`prev`,
`next`, see `CALENDAR_TOOL_ICONS`), drawn the same way, while today and
the views keep their names as text; and on
the table and browser, `refresh`, `columns`, `actions`, `drag`,
`sort-asc` or `sort-desc` after a sorted header, `pin` as the button of a
column's pin menu (`unpin` once the column is pinned) with `pin-start`,
`pin-end`, and `unpin` before its items, `folder` before a
folder, `folder-open` before the root crumb of the browser's trail and
before a folder of the explorer that stands open, `expand` as the toggle
of an explorer's folder, `sort`
as the browser's sort trigger until its files sort by a column and
`sort-asc` or `sort-desc` from then on, as after that column's item in the
menu, `magic` before the table's and the browser's search, `next` after an autocomplete
option that enters a stage (a field or an operator; a literal option is
terminal and draws none) and
`expand` after the active trail option whose stage is open, and the pagination's `first`,
`prev`, `next`, and `last`; and on the views' menu trigger, `settings`
before its label and `expand` after it. The table's search renders through the
layer's `TableSearch`: its Autocomplete with the `magic` icon in
`inputPrepend` at the front of the field, before its chips, the search
key (`TABLE_SEARCH_KEY`, `/`) as a `kbd` in `inputAppend`, and that key
focusing the input from anywhere on the page the user is not already
typing, through `useFocusKey`. A slot
that replaces a Fab renders the part with the icon as its content, so the
label stays the button's `aria-label` and the visible text goes. The
facets', keywords', and date filters' triggers draw `filter`, `keywords`,
and `calendar` that way.

An item draws its own `icon`. The vue item types (`Option`, which the
tabs, segmented control, accordion, select, and command options extend,
plus `MenuItem`, `BreadcrumbItem`, `DirectoryItem`, and `FacetItem`), the
action descriptors of `@zoobzio/table`, `@zoobzio/browser`, and
`@zoobzio/explorer`, and the
`Field`, `Literal`, and `Option` of `@zoobzio/query` are
interfaces, and `app/app.d.ts` widens each with an optional
`icon: IconAlias` by declaration merging, so the one type the package,
the layer, and the app share carries the field, and the wrapper draws it
in the item's `prepend` slot. A row, file, folder, or bulk action given to
`createTable`, `createBrowser`, or `createExplorer` with an `icon` draws it the same way,
since the layer's `Menu` renders those actions. A query field with an
`icon` draws it before its option in the autocomplete's panel and trail,
and a literal with one before its option in the panel, since the query
service carries it onto the option.

```vue
<script setup lang="ts">
import { Menu } from "#components";
import type { MenuGroup } from "#imports";

const groups: MenuGroup[] = [
  {
    key: "account",
    items: [
      { label: "Profile", link: { to: "/profile" }, icon: "next" },
      { label: "Sign out", icon: "close" },
    ],
  },
];
</script>

<template>
  <!-- each item renders <Icon :name="item.icon" /> before its label -->
  <Menu label="Account" :groups="groups" />
</template>
```

## Text

The components of `@zoobzio/vue` know nothing of translation: each renders
its text as it is, in English by default, as it does outside the layer.
The layer translates over the top, through the same `pt` layers and slot
defaults its wrappers already lay under the components.

Every `label`, `placeholder`, `title`, `description` or `hint` a component
or a service carries is a `Text` of `@zoobzio/kit`: `string`, until a layer
widens it. This layer widens it to the app's messages — a key of the app's
contract, or a key with its values — so a column, an action, a menu item,
a form field or a toast takes a message in place of a string:

```ts
const table = createTable("users", {
  columns: [
    { accessorKey: "name", meta: { label: "users.column.name" } },
    { accessorKey: "role", meta: { label: "users.column.role" } },
  ],
  actions: { remove: { label: "users.action.remove", action: (row) => … } },
});
```

The layer loads [`@prosary/nuxt`](https://github.com/zoobzio/prosary) with
the build of [`@zoobzio/prose`](../../packages/prose/) — the components'
own text, as messages — as its `prosary.build`, the way it loads untheme
with `@zoobzio/theme`. An app that extends the layer gets `$t`, `useT`,
`useLocale` and `useProsary` from the module, one locale per visitor, with
no setup. An app with text of its own ships a prose package of its own — a
kit config that `extends: "@zoobzio/prose/config"`, built with
`prosary build` — and passes it as `build`; the app's option replaces the
layer's:

```ts
export default defineNuxtConfig({
  extends: ["@zoobzio/nuxt"],
  prosary: { build: "@acme/prose" },
});
```

A message resolves at the layer's boundary, before a component sees it, so
what reaches `@zoobzio/vue` is always a string:

- A wrapper resolves each text where the component renders it: every
  component exposes a slot around each label it draws (`itemLabel`,
  `groupLabel`, `triggerLabel`, …), and the wrapper's default for that
  slot is the label as the visitor reads it. A scalar text the component
  hands to an attribute — a placeholder, an accessible name — resolves in
  the wrapper's `props` map instead, as no slot can reach it. The
  component's own defaults (a placeholder, an empty state, a button's
  name) come from the prose contract the same way, through its `pt`
  layer and slot defaults. All of it runs on each render, so it follows a
  locale switch.
- A factory resolves every text of the config it builds a service over —
  the columns, actions, fields and literals — once, when the service is
  built in setup, and lays the contract's messages under the defaults the
  headless packages ship in English: the query's text literal
  (`table.text`, `browser.text`, `explorer.text`) and the browser's root crumb
  (`browser.root`). The
  search then matches a typed prefix against a column's label as the
  visitor reads it. The layer's `locale` plugin reloads the app when the
  visitor switches locale, so a built service never holds a stale one.

`resolveText` and `resolveTexts` are on `#imports`, for code of the app
that renders text outside a wrapper; `AppMessage` is the message type. A string the contract does not declare — a file name, a value —
is data, and renders unchanged.

## Theme

The components of `@zoobzio/vue` read no tokens: they are unstyled, and a
consumer's stylesheet binds them. The layer loads
[`@untheme/nuxt`](https://github.com/zoobzio/untheme) with the foundation
theme from [`@zoobzio/theme`](../../packages/theme/) as its default
`untheme` option, so an app that extends the layer boots the foundation
palette, gets the aurora cascade (`--surface`, `--primary`, `--space-*`,
`--type-*`, …) under `@layer untheme` on every page, and may swap a scheme
or apply one of aurora's themes through `useUntheme()` with no setup. The
module mirrors the selection onto `<html>` as `data-<modifier>` attributes
(`data-color="dark"`), so an app's stylesheet selects on them too.

```vue
<script setup lang="ts">
import { useUntheme } from "#imports";

const untheme = useUntheme();
</script>

<template>
  <button @click="untheme.swap('color', 'dark')">Dark</button>
</template>
```

The theme is also where foundation keeps the tokens it reads itself. The
shell's loading indicator draws `var(--loading-indicator)`, a role of
`@zoobzio/theme` bound to `{primary}`, so it follows the scheme and the
applied theme and a downstream theme rebinds it without touching the shell.
A new token of the shell is one more entry in the theme's `src/roles.json`.

An app with a theme of its own builds it over `@zoobzio/theme` in place of
aurora (`source: "npm:/@zoobzio/theme"` in its kit config), so the shell's
roles come along and its palette takes the base, and passes its package as
the preset. The untheme module takes the closest layer's `untheme` option
as a whole, so the app's preset replaces the foundation's:

```ts
export default defineNuxtConfig({
  extends: ["@zoobzio/nuxt"],
  untheme: { preset: "@acme/theme" },
});
```

The module resolves a preset from the app's root, so an app that keeps the
layer's default lists `@zoobzio/theme` and `untheme` in its own
dependencies. See the theme package for the palette, the roles, and the
extension.

## Stores and factories

The data components of `@zoobzio/vue` (`Table`, `Form`, `Browser`,
`Explorer`, `Editor`, `Code`, `Pdf`) render a headless service through their `service` prop and own no
state of their own. The layer carries that state for Nuxt, split in two tiers:

- **Stores** (`stores/`, `access<Name>`) back one service's state container
  with a `useState` record keyed by id (`table-<id>`). The record's value is
  a reactive proxy, so the service's writes are tracked; every instance
  under the same id shares it, and it survives SSR hydration.
  The editor's record holds its revision and flags, never the document:
  `load` the document on both sides, in setup, so the server's static copy
  and the client's editor hold the same document. The editor component
  renders that copy as HTML on the server and mounts the editor over it
  only when the user interacts, so no `ClientOnly` is needed. The layer's
  `nuxt.config` defines `navigator` for the server build as the runtime's
  own, since Nuxt's default (`undefined`) crashed tiptap as the editor
  was constructed on the server in a production build.
  The code editor's record is the same shape with a cursor in place of the
  active marks; its component renders the text in a `pre` on the server and
  mounts the CodeMirror view in its place when the user interacts.
  The PDF viewer's record holds where the viewer stands (its status, page,
  zoom, search, annotations), never the document: `load` runs in the browser, in
  `onMounted`, since the engine starts there, and the server renders the
  viewer idle, so no `ClientOnly` is needed.
- **Factories** (`factories/`, `create<Name>`) take an id and the options
  and return an id-scoped composable. Call the factory at module scope and
  the composable in setup: each call builds a service over the id's store
  and relays the service's domain events onto the Nuxt hook bus.

```ts
// composables/users.ts
import { createTable } from "@zoobzio/nuxt/factories/table";

export const useUsers = createTable<User>("users", {
  columns: [
    { accessorKey: "id", meta: { label: "ID", type: "number" } },
    { accessorKey: "name", meta: { label: "Name", type: "text" } },
  ],
  getRowId: (user) => user.id,
  fetch: (params) => $fetch("/api/users", { query: params }),
  actions: {
    edit: { label: "Edit", action: (user) => navigateTo(`/users/${user.id}`) },
  },
  initialState: {
    pagination: { pageIndex: 0, pageSize: 50 },
    sorting: [{ id: "name", desc: false }],
  },
});
```

```vue
<script setup lang="ts">
import { Table } from "#components";
import { useUsers } from "~/composables/users";

const users = useUsers();
await users.init();
</script>

<template>
  <Table :service="users" />
</template>
```

The options are the headless config with the behavior joined on. An action
is its descriptor and its handler under one key (`{ label, action }`); the
factory splits them back into the config and the wiring the service takes.
`initial` is the slice of the state container the consumer chooses (for a
table: paging, sort, selection, column order, column widths, committed
query), never what
a fetch fills in. It seeds the `useState` record on first access, so it
must be something Nuxt's payload can carry: plain data, with `Set` and
`Date` allowed (devalue serializes them). A second id with the same
options is a second, independent state.

A table's composable takes the permissions of the visitor it is called
for: a record of booleans, or a ref or a getter of one, which the table
follows as it changes. They stand over the options' own `permissions`, key
by key, and one left out is granted.

```ts
const session = useSession();
const users = useUsers(() => ({
  bulkActions: session.can("users.write"),
  reorder: session.can("users.arrange"),
}));
```

| Factory          | Store            | Hooks relayed                                                                                                                                                                                                                                                 |
| ---------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createTable`    | `accessTable`    | `table:updated`, `table:filtered`, `table:restored`                                                                                                                                                                                                           |
| `createForm`     | `accessForm`     | `form:initialized`, `form:submitted`, `form:rejected`, `form:restored`, `form:reset`, `form:failed`                                                                                                                                                           |
| `createBrowser`  | `accessBrowser`  | `browser:updated`, `browser:navigated`, `browser:filtered`, `browser:restored`                                                                                                                                                                                |
| `createExplorer` | `accessExplorer` | `explorer:updated`, `explorer:toggled`, `explorer:filtered`, `explorer:restored`                                                                                                                                                                              |
| `createEditor`   | `accessEditor`   | `editor:loaded`, `editor:updated`, `editor:mounted`, `editor:unmounted`                                                                                                                                                                                       |
| `createPdf`      | `accessPdf`      | `pdf:loaded`, `pdf:failed`, `pdf:closed`                                                                                                                                                                                                                      |
| `createCode`     | `accessCode`     | `code:loaded`, `code:updated`, `code:mounted`, `code:unmounted`                                                                                                                                                                                               |
| `createCalendar` | `accessCalendar` | `calendar:navigated`, `calendar:loaded`, `calendar:changed`, `calendar:selected`, `calendar:filtered`, `calendar:restored`                                                                                                                                    |
| `createTimeline` | `accessTimeline` | `timeline:loaded`, `timeline:appended`, `timeline:selected`, `timeline:filtered`, `timeline:restored`                                                                                                                                                         |
| `createGallery`  | `accessGallery`  | `gallery:loaded`, `gallery:appended`, `gallery:sorted`, `gallery:filtered`, `gallery:restored`                                                                                                                                                                |
| `createViews`    | `accessViews`    | `views:initialized`, `views:selected`, `views:saved`, `views:renamed`, `views:removed`, `views:reverted`, `views:failed`                                                                                                                                      |
| `createBlocks`   | `accessBlocks`   | `blocks:initialized`, `blocks:loaded`, `blocks:inserted`, `blocks:moved`, `blocks:removed`, `blocks:updated`, `blocks:fetched`, `blocks:failed`                                                                                                               |
| `createPages`    | `accessPages`    | `pages:initialized`, `pages:loaded`, `pages:opened`, `pages:closed`, `pages:edited`, `pages:reverted`, `pages:saved`, `pages:stale`, `pages:created`, `pages:updated`, `pages:moved`, `pages:removed`, `pages:published`, `pages:unpublished`, `pages:failed` |

`createPdf` takes the feature set beside the reader, the writer, and the
`engine`: `localEngine()` of `@embedpdf/engine`, which the app installs and
creates once, at module scope. With no `host` of its own the service is
lent the browser's (`pdfHost()`), so it prints; its kernel is taken down
with the scope the composable was called in, and the engine stays up.

```ts
import { createPdf } from "#imports";
import { url } from "@zoobzio/pdf";
import { localEngine } from "@embedpdf/engine";

const engine = localEngine();
export const useContract = createPdf("contract", { ...url, engine });
```

`createTable`, `createBrowser`, `createExplorer`, `createCalendar`, `createTimeline`, and `createGallery` take a `refresh` beside the `fetch`: with
it the service has a sync, the refresh button opens the sync menu, its
items read in the visitor's locale (`sync.now`, `sync.off`, `sync.seconds`,
`sync.minutes`) with `check` after the interval the sync is on, and a poll
that fails is logged as a warning under the service's id. The interval a
visitor picks lives in the id's shared container, so it outlives the page.

Every relayed payload carries the service's `id`. `useHooks` subscribes
for one instance: each listener fires for events with that id only, and
the subscriptions leave with the calling scope, so call it in setup.

```ts
import { useHooks } from "@zoobzio/nuxt/composables/hook";

useHooks("users", {
  "table:updated": ({ total }) => console.log(total),
  "table:filtered": ({ query }) => console.log(query),
});
```

Each relay is also logged at `debug` under the service's id (see
[Logging](#logging)).

`createViews` builds saved views over another service. Its composable
takes what the views are over, anything with a `snapshot` and a `restore`,
which a table, a browser, an explorer, a calendar, a timeline, and a gallery service each have;
`TABLE_VIEW_SCHEMA`, `BROWSER_VIEW_SCHEMA`, `EXPLORER_VIEW_SCHEMA`,
`CALENDAR_VIEW_SCHEMA`, `TIMELINE_VIEW_SCHEMA`, and `GALLERY_VIEW_SCHEMA` are the Zod schemas of
what each yields, and `TableView`, `BrowserView`, `ExplorerView`,
`CalendarView`, `TimelineView`, and `GalleryView` their types. An explorer's view holds
the folders that stand open beside its sort and search. Each carries the sync's `interval`, off where
a view stored before it names none, so a saved view keeps itself up to
date as it was saved to. Without a `load`, a `save`, and
a `remove` the views live in the store alone.

```ts
import { TABLE_VIEW_SCHEMA } from "@zoobzio/nuxt/constants/views";
import { createViews } from "@zoobzio/nuxt/factories/views";

const all = TABLE_VIEW_SCHEMA.parse({});

export const useUserViews = createViews("users", {
  schema: TABLE_VIEW_SCHEMA,
  views: [
    { id: "all", name: "All users", payload: all },
    {
      id: "newest",
      name: "Newest",
      payload: { ...all, sorting: [{ id: "created", desc: true }] },
    },
  ],
  load: () => $fetch("/api/views/users"),
  save: (view) =>
    $fetch(`/api/views/users/${view.id}`, { method: "PUT", body: view }),
  remove: (view) => $fetch(`/api/views/users/${view.id}`, { method: "DELETE" }),
});
```

```vue
<script setup lang="ts">
import { Table, Views } from "#components";

const users = useUsers();
const views = useUserViews(users);
// The views first: the active one is applied, and the table's first
// fetch reads it.
await views.init();
await users.init();
</script>

<template>
  <Views :service="views" />
  <Table :service="users" />
</template>
```

`Views` draws the views as tabs with the active view's actions in a menu
beside them, marks the active tab once the table moves off it, and asks
before a switch, a discard, or a delete loses anything. A view's name
reads from the app's contract where it is a key of it, so the app's own
views read in the visitor's locale.

`createBlocks` builds a page's blocks: a list of block configs, each
answered by an adapter of the app. The store holds what was fetched, so
`init` inside `useAsyncData` fetches as the page is built and nothing
again once the visitor has it.

```ts
import { createBlocks } from "@zoobzio/nuxt/factories/blocks";

export const useHomeBlocks = createBlocks("home", {
  adapters: { article, sermons },
  // A page built ahead fails its build on a block that fails.
  settings: { failure: "throw" },
});
```

```vue
<script setup lang="ts">
const blocks = useHomeBlocks();
blocks.load(page.blocks);
await useAsyncData("home-blocks", () => blocks.init());
</script>

<template>
  <Blocks :service="blocks" />
</template>
```

`Blocks` draws each block through the layer's own renderers: a link of a
hero, a card, or a list entry is a NuxtLink, the label of a call to action
reads in the visitor's locale, and rich text renders through the `Prose`
`@prosary/nuxt` registers, so the components under the app's
`components/prose/` stand in for the elements they are named for. A prose
block with `toc` in its `draw` lists its headings through the layer's
`Toc`, whose entries are NuxtLinks under a label in the visitor's locale
(`toc.label`). The
renderers are `BlockProse`, `BlockHero`, `BlockCards`, `BlockList`,
`BlockEmbed`, `BlockCalendar`, `BlockTimeline`, `BlockTable`, `BlockGallery`, `BlockExplorer`, and `BlockBrowser`, each usable on its own. A block that fails is logged as a
warning under the service's id.

`BlockEditor` edits the list in place: the vue block editor over the
layer's `Blocks`, so a block is edited as the site draws it, with its
`Dialog` and `Form` behind the picker and a block's form, and its own
text in the visitor's locale. The grip of a block's bar draws the `drag`
icon, and an adapter on offer its own `icon`. Its buttons are icon-only:
the add button under the blocks and the insert button between two draw
`add`, and a bar's edit and remove buttons `edit` and `delete`, each in
place of its text, with the label in the visitor's locale as the button's
accessible name and its `title`. The `addLabel`, `insertLabel`,
`editLabel`, and `removeLabel` slots replace an icon, and the `add`,
`insert`, `edit`, and `remove` parts a name.

```vue
<BlockEditor :service="blocks" />
```

A block is also edited where it is drawn, where its renderer is
`editable` and its adapter has a
[`write`](../../services/blocks/#writing-back): in `BlockEditor`, and in
a `Blocks` or the regions of a `Page` that are `editing`
(`:pt="{ blocks: () => ({ editing: true }) }"` on a `Page`, whose draft
then drifts with each edit). `BlockProse` is, its text written in the
layer's `Editor`, and `BlockHero` is: a press on its words opens
the layer's `Editor` over them, with its icon toolbar, and its picture
opens a popover holding `BlockMediaInput`, which names a picture by its
address, each label in the visitor's locale (`blockMedia.*`). An app
that stores its own pictures puts its own component there, an upload,
say, through the hero's `pt.mediaInput.as`: one that takes a
`modelValue` of `{ src, alt }` and emits `update:modelValue`.
`BlockCards` and `BlockList` are, each plain text written in place and a
rich body in the layer's `Editor`, a card's picture named as the hero's
is. `BlockEmbed` is, by its title and its address, each line named in the
visitor's locale (`blockEmbed.*`).

An adapter's `label` and `description` take a message of the app's
contract and resolve as the service is built, so `roster` reads in the
visitor's locale. An adapter also takes an `icon`, an alias of the app's
icons, for a builder to draw beside its label.

The [context](../../services/blocks/#context) the blocks are fetched in
is what the layer captures of where the composable is called: the route's
`path`, `params`, and `query`, each as the router holds it, the
`origin` and the `host` the app is asked at, and the visitor's
`locale`. An adapter names what it reads of them, and a block of it is
fetched again as that changes, and where a store another address filled
is read:

```ts
// pages/people/[id].vue draws the blocks of every person.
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

A `context` of the options, a function, is laid over what was captured,
member by member: `context: () => ({ params })` takes the place of the
route's parameters and leaves the rest.

What an app reads of a request beyond that, a header or a cookie, it adds
for every blocks service at once, a `Page`'s regions among them, through
the `blocks:context` hook. Each service calls it as its context is asked
for, with what the layer captured, and a listener writes the app's own
members onto it; a `context` of the options stands over those too.

```ts
// plugins/tenant.ts
declare module "@zoobzio/blocks" {
  interface Context {
    tenant: string;
  }
}

export default defineNuxtPlugin((nuxt) => {
  // Read once where the page is built, and carried to the visitor.
  const tenant = useState("tenant", () => useCookie("tenant").value ?? "main");
  nuxt.hook("blocks:context", (context) => {
    context.tenant = tenant.value;
  });
});
```

The hook is called at once, not awaited, and where no setup is running:
a listener reads what it took hold of as it was registered, and calls no
composable. What it writes is data that survives JSON, and reads the same
on a server and in a browser: a block whose context has moved by the
time a visitor has the page is fetched again there. That is why the
layer captures no header and no cookie itself, and why `origin` and
`host` are for an app whose server is asked at the address its visitors
are, or is told it by its proxy.

A block whose fetch throws a Nuxt error ends the page with it, as
`showError` does, so an adapter that finds nothing at the address
answers with a 404. Any other failure marks the block, and the rest of
the page is drawn.

```ts
fetch: async (_payload, { params }) => {
  const person = await api.person(params.id);
  if (!person) throw createError({ statusCode: 404, statusText: "Not Found" });
  return { title: person.name };
},
```

`createPages` builds a site's pages: the tree, the page that is open,
and a draft of what it is made of, over the actions of an API. The store
holds the tree and the open page, so `init` and `open` inside
`useAsyncData` read as the page is built and nothing again once the
visitor has it. A kind's `label` and `description` resolve as an
adapter's do. A failure is logged as a warning under the service's id,
and so is a save that found the page written since.

```ts
import { createPages } from "@zoobzio/nuxt/factories/pages";

export const useSite = createPages("site", {
  kind: "stack",
  kinds: { stack, split },
  tree: () => api.getPages(),
  fetch: (id) => api.getPagesById(id),
  write: (id, write) => api.putPagesByIdContent(id, write),
  // create, update, publish, unpublish, move, remove
});
```

```vue
<script setup lang="ts">
const site = useSite();
// The page the address answers to, and the parameters read off it: a
// page stored at `/people/:id` is the one at `/people/ada`.
const { data: params } = await useAsyncData(`site-${path}`, async () => {
  await site.init();
  const found = site.match(path);
  if (!found) return null;
  await site.open(found.node.id, { force: true });
  return found.params;
});
</script>

<template>
  <Page
    v-if="params"
    :service="site"
    :layouts="{ stack: Stack, split: Split }"
    :adapters="adapters"
    :context="{ params }"
  />
</template>
```

`Page` draws the draft of the open page through the layout of its kind,
and each region through the layer's `Blocks`. A region's blocks service
is built as `createBlocks` builds one, over the store
`blocks-page-<page id>-<region>`: what a server fetched for a region
comes to the visitor with the page, its events are on the hook bus under
`page-<page id>-<region>`, and a block that fails is logged under that
id. The store holds what was fetched and no list: a region's list is
held in the draft alone, in the pages store, and the region's service
reads it there. The blocks are fetched as `Page` is set up, with nothing for the page
to await. They are fetched in what the layer captures of the route, with
the page's `context` laid over it, member by member: a site whose pages
are all drawn by one route hands the page the parameters the service's
`match` read off the address, `:context="{ params }"`, in place of the
route's own.

The hook names and payloads are declared on `RuntimeNuxtHooks` in
`app/app.d.ts`; the option, initial-state, and hook types live in
`types/<name>`.

## Datasets

A site built ahead has no API for a calendar, a timeline, a table, a gallery, an explorer, or a browser to ask. A
**dataset** is the records an interactive block reads, fetched once as the app is built and
served as a file of the app's own. The layer's `datasets` module builds
them: every file of the app's `datasets/` folder defines one, named as
the file is.

```ts
// datasets/events.ts: runs in the build, never in a browser
import { defineSeriesDataset } from "@zoobzio/dataset";

export default defineSeriesDataset<JSCalendar.Entry>({
  load: () => $fetch("https://api.example.com/events"),
  key: "uid",
  at: "start",
  label: "title",
  timeZone: "Europe/Amsterdam",
  fields: {
    group: {
      label: "Group",
      read: (entry) => Object.keys(entry.categories ?? {}),
    },
  },
});
```

There are three kinds of dataset, each
[`@zoobzio/dataset`'s](../../services/dataset/#the-kinds), and the module
tells them apart by what defined them:

| Defined by               | Is                 | Read by                         |
| ------------------------ | ------------------ | ------------------------------- |
| `defineSeriesDataset`    | Records in time    | A calendar and a timeline block |
| `defineRecordsDataset`   | Records in columns | A table and a gallery block     |
| `defineDirectoryDataset` | Records in folders | An explorer and a browser block |

A dataset says what is true of its records and nothing of how they are
shown, so one dataset is drawn two ways by the blocks that read its
kind. The module
runs each `load` as the app is built, in a build and in a dev server, and
writes what it answers to `/_datasets/<name>.<hash>.json`. A load that
fails fails the build. In a dev server a change to a definition builds
the datasets again. `nuxi prepare` loads nothing. The folder is the
module's one option:

```ts
export default defineNuxtConfig({
  extends: ["@zoobzio/nuxt"],
  datasets: { dir: "content/datasets" }, // from the app's root
});
```

`#datasets` is what the app was built with: `datasets`, each dataset by
its name with its `kind` and the `path` it is served at, and the type
`Datasets`, each as its file defines it, so a name is checked.

A calendar block reads one. `defineCalendarBlock` defines its adapter: a
block's payload is `{ dataset, heading }`, the name of one of the app's
series datasets, and a name the app has none of fails the block where
its page is built.

```ts
import { defineCalendarBlock } from "#imports";

const calendar = defineCalendarBlock({ label: "Calendar" });

// The same dataset as another type of block: its search starts narrowed.
const youth = defineCalendarBlock({
  label: "Youth calendar",
  draw: { view: "agenda" },
  clauses: [{ kind: "filter", key: "group", value: "Youth" }],
});

// A stored block: { id, type: "calendar", payload: { dataset: "events" } }
```

Its options are an adapter's `label`, `description`, and `draw`,
`datasets`, the names a block of the type may take, and `clauses`, what
the search of every such block starts from. Any number of blocks, on any
number of pages, name one dataset: the file is fetched once a visit, by
the first block on screen that reads it, whatever draws it, and each
block has a service of its own over it. A page carries the name alone, so its payload holds no records, and a
page built ahead draws the block as pending until a browser opens it.

A timeline block reads a series the same way, through
`defineTimelineBlock`: the same options and the same datasets, with the
`timeline` renderer's `draw`. A series a calendar block draws may be
listed by a timeline block beside it.

```ts
const news = defineTimelineBlock({ label: "News", draw: { limit: 8 } });
const notices = defineTimelineBlock({
  label: "Notices",
  draw: { group: "month", search: { show: false } },
  clauses: [{ kind: "filter", key: "topic", value: "Notice" }],
});
```

A table block reads a records dataset the same way, through
`defineTableBlock`, with the `table` renderer's `draw`: the block's
search, its sorts, and its pages are answered in the visitor's browser.

```ts
const orders = defineTableBlock({ label: "Orders" });
const refunds = defineTableBlock({
  label: "Refunds",
  draw: { pageSize: 5 },
  clauses: [{ kind: "filter", key: "status", value: "Refunded" }],
});
```

Every dataset block's `draw` has a `search` and a `refresh`. `search` is
`{ show, mode }`: `mode: "text"` draws a plain input that searches the
dataset's free text as it is typed, in place of the autocomplete, which
stays the default. `refresh` draws the refresh button, and is off by
default, as a dataset built ahead has nothing new to fetch.

```ts
const directory = defineTableBlock({
  label: "Directory",
  draw: { search: { mode: "text" } },
});
```

A gallery block reads a records dataset the same way, through
`defineGalleryBlock`, with the `gallery` renderer's `draw`: the records
as cards, the first of them leading, a page added to the ones held at a
time. A records dataset a table block draws may be drawn by a gallery
block beside it. Its `card` is what stands where on a card of every
block of the type, each region under the name of the property of a
record it reads, and `link` the property that holds where a record
leads; without one a gallery reads its card off the dataset's columns.

```ts
const people = defineGalleryBlock({ label: "People" });
const sermons = defineGalleryBlock({
  label: "Sermons",
  card: { eyebrow: "given", title: "title", subtitle: "speaker" },
  draw: { pageSize: 7, columns: "3" },
});
```

An explorer block reads a directory dataset the same way, through
`defineExplorerBlock`, with the `explorer` renderer's `draw`: the
block's tree, its search, and its sort are answered in the visitor's
browser, a folder at a time.

```ts
const assets = defineExplorerBlock({ label: "Assets" });
const images = defineExplorerBlock({
  label: "Images",
  draw: { search: { show: false } },
  clauses: [{ kind: "filter", key: "kind", value: "Image" }],
});
```

A browser block reads a directory dataset too, through
`defineBrowserBlock`, with the `browser` renderer's `draw`: the
directories an explorer block names, a folder at a time, with a search
the visitor carries into the folder they open.

```ts
const library = defineBrowserBlock({ label: "Library" });
// Stored blocks of both types may name the one dataset, "assets".
```

A dataset is read outside a block too, for a view of the app's own.
`loadSeriesDataset(name)`, `loadRecordsDataset(name)`, and
`loadDirectoryDataset(name)` load one of the app's datasets, one loader
to a kind, and answer with its
[dataset service](../../services/dataset/#searching): the records, a
search over them by free text and filters, and the query's fields.

```ts
// The events of the next week, repeats among them, for a list of the app's own.
const events = await loadSeriesDataset<JSCalendar.Entry>("events");
const youth = events.read(
  events.search({
    filters: [{ key: "group", op: "is", value: "Youth" }],
  }),
);
const upcoming = expand(youth, range, "UTC"); // @zoobzio/time
```

There is one dataset service to a dataset, whatever asks for it, a block
among them: the file is fetched once and searched through one index. A
service's own reading of a dataset is its `open` over what a loader
answers with: `openCalendarDataset(events)` and
`openTimelineDataset(events)` for a series, `openTableDataset` and
`openGalleryDataset` for records, `openExplorerDataset` and `openBrowserDataset` for a directory.
`seriesDatasets()`, `recordsDatasets()`, and `directoryDatasets()` name
the ones the app has of each kind. A file is served under
the app's `baseURL` as the build knew it.

## Logging

The layer keeps a log in state: the current level under `log:level`
(default `info`) and the kept lines under `log:backlog`, behind
`accessLogs`. `useLogger(name?)` is a named logger over them with one emit
per level (`trace`, `debug`, `info`, `warn`, `error`); a line is kept when
its level is at or above the current level and dropped otherwise. The level
and the backlog are the shared refs, so any logger may read or change them.
The backlog goes to the visitor with a page a server built, so a line's
data is kept as plain data: an error is kept as its `name` and its
`message`, with its `statusCode`, its `issues`, and its `cause` where it
has them, a function as its name, and an instance of a class as its own
members.

```ts
import { useLogger } from "@zoobzio/nuxt/composables/log";

const log = useLogger("checkout");
log.level.value = "debug";
log.info("Order placed", { id: order.id });
```

`plugins/log` provides the root logger as `nuxt.$log` and the constructor
as `nuxt.$logger`, so code holding the app instance logs without setup
scope. The factories use it: every relayed event is logged at `debug` under
the service's id.

## Requests and errors

`useAppError(code, message, options?)` builds an app error: a Nuxt error with
the code's status text, stamped with when it was built, and carrying the
notification the shell toasts for it. `options` takes the `notification`,
the `cause`, and `fatal`; a fatal error renders the error page instead.

```ts
import { useAppError } from "@zoobzio/nuxt/composables/error";

throw useAppError(404, "No such order", {
  notification: { variant: "warning", title: "Order not found" },
});
```

`useRequest` and `useLazyRequest` wrap `useAsyncData` and
`useLazyAsyncData`: the same arguments, with the request logged under its
key and a failure thrown as an app error rather than left on `error`. The
blocking one runs during SSR and fails fatal by default; the lazy one runs
on the client and fails non-fatal, so the shell toasts it. The `error`
option sets the status, message, and notification of the error thrown.

```ts
import { useLazyRequest } from "@zoobzio/nuxt/composables/request";

const { data } = useLazyRequest("orders", () => $fetch("/api/orders"), {
  error: { status: 502, message: "Orders are unavailable" },
});
```

## App shell

`app.vue` is the layer's root: reka's `ConfigProvider` (ids from Nuxt's
`useId`, so they match across hydration) and `TooltipProvider` around the
loading indicator, the page inside its layout, and the `Toaster`. An
`error.vue` renders the status code and a message, with a control that
clears the error home. An app that extends the layer gets both unless it
provides its own.

Notifications are the one piece of app state the layer owns: a `useState`
list behind `accessNotifications`, and `useNotifications` over it with
`push` (the id is assigned) and `remove`. The shell renders the list as
toasts and dismisses each on close.

```ts
import { useNotifications } from "@zoobzio/nuxt/composables/notification";

const { push } = useNotifications();
push({ variant: "success", title: "Saved" });
```

The layer loads one stylesheet of its own, `app/assets/css/reset.css`: a
Preflight-style reset inside `@layer reset`, so any unlayered stylesheet
(the system's own semantic classes, the app's CSS) wins every
equal-specificity conflict. It uses no tokens, so it applies before and
independently of the theme's cascade, which `@untheme/nuxt` links in under
`@layer untheme` (see [Theme](#theme)).

The shell also wraps the page in a `NuxtErrorBoundary`. An error thrown
under it is toasted rather than replacing the page: when the error's `data`
carries a `notification` (`AppError` in `types/error`), that notification
is pushed as is; otherwise the error's message is pushed under the `error`
variant.

## Layout

```
app/
  app.vue         — the root: reka providers, loading indicator (colored by the theme's `loading-indicator` role), error boundary, toaster
  components/     — the wrapped vue components: wrap(<Core>, { pt, slots }), NuxtLink under link parts, icons in the slots, the layer's components under nested parts; icon.ts is the icon glue they share
  error.vue       — the error page
  app.d.ts        — RuntimeNuxtHooks augmentation for the relayed events; the vue item types and the headless action descriptors widened with `icon`
  constants/      — error page status codes, log levels, the editor's and the calendar's tools' icons and text, the table's search key, the schemas of a table's, a browser's, an explorer's, a calendar's, a timeline's and a gallery's saved view
  assets/css/     — reset.css, loaded by the layer config
  composables/    — useAppError, useFocusKey, useHooks, useLogger, useNotifications, useRequest, useLazyRequest
  factories/      — create<Name>(id, options) → use<Name>(): Service
  plugins/        — log: provides $log and $logger
  stores/         — access<Name>(id, …) → the id's shared state container; accessLogs, accessNotifications
  types/          — per-feature options, initial state, and hook maps; hook, log, notification, error, request; icon (IconAlias)
  utils/          — split (actions → descriptors + handlers), seed (state), editor (a tool's icon by key)
modules/          — local Nuxt modules: imports/ fills #components and #imports (the @zoobzio/vue components, definitions, and types, and the layer's own surface) and references app.d.ts for consumers
tests/            — vitest + happy-dom, mirroring app/ path-for-path
nuxt.config.ts    — layer config (no implicit imports, no component scanning or tag resolution; loads the reset, @icon-sheets/nuxt with the foundation contract, and @untheme/nuxt with the foundation theme)
```
