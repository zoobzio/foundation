# @zoobzio/vue

Vue 3 components for the foundation design system. Every framework symbol
is imported from `vue`, and the package ships its source (`src/`) through
subpath exports, the same way the layer ships `app/`.

Each core component composes [reka-ui](https://reka-ui.com) primitives and
semantic HTML into one unstyled widget (`f-*` classes), and exposes its
interactive parts through one **passthrough** system: a part manifest
(`XPassthrough`), the consumer's deep-partial `pt` prop, and the resolved
`settings` the template binds. A single `ctx` view model serves both
`defineExpose` and the ctx-scoped slots. The full contract is documented in
the [components README](./src/components/README.md);
`select.vue` is the reference implementation there and the first component
here.

## Usage

```ts
import Select from "@zoobzio/vue/components/select.vue";
import { defineSelect } from "@zoobzio/vue/definitions/select";
import type { SelectProps } from "@zoobzio/vue/types/components/select";
```

```vue
<script setup lang="ts">
const picker = defineSelect({
  options: [
    { value: "a", label: "Apple" },
    { value: "b", label: "Banana" },
  ],
  "onUpdate:modelValue": (option) => console.log(option.value),
});
</script>

<template>
  <Select v-bind="picker" />
</template>
```

## Layout

```
src/
  components/        — interactive components (34) plus the stateless data components: the table (table.vue and its table-* parts), the form (form.vue, form-field.vue, and form-group.vue), the browser (browser.vue and its browser-* parts), the explorer (explorer.vue, over tree.vue), the editor (editor.vue), the code editor (code.vue), the PDF viewer (pdf.vue), the calendar (calendar.vue), the timeline (timeline.vue), the gallery (gallery.vue), the saved views (views.vue), the blocks (blocks.vue, its block-* renderers, and block-editor.vue), and the page (page.vue, and the layouts page-frame.vue, page-stack.vue, and page-split.vue)
  composables/       — usePassthrough, useForward, useModel, useContext, useSelection, useSearch, useScroller, useTocSpy, useDrag, useKeywords, usePaginate, useServiceRefs, useServiceEmits, useSync, useEditor, useCode, usePdf, useCalendar, useTimeline, useGallery, useBlocks, useBlockWriter, useBlockWriters, usePage
  definitions/       — define<Name>(definition | source) constructors
  types/             — common, events, passthrough (Passthrough, Rendered, PT), forward, slots, context, definition, wrap; per-component types in core/
  utils/             — passthrough merge, forward render, part (renders a Rendered part's `as`), wrap (a component with a pt layer and slot defaults), define runtime, date, file, keywords, paginate, table, browser, explorer, sync, editor, code, pdf, calendar, timeline, gallery, blocks, toc, page
  constants/         — constants by domain: date, filter, pagination, popper, scroll, selection, form, table, browser, explorer, sync, editor, code, pdf, calendar, timeline, gallery, views, blocks, toc
tests/               — vitest + happy-dom, mirroring src/ path-for-path
```

Items that can navigate carry an optional `link` (`LinkTarget`: `to`,
`target`) and render through a `link` part: a reka `Primitive` whose
recipe is a plain anchor. The part takes `LinkProps` (`as`, `asChild`, and
the anchor attributes), so `pt.link` swaps the element for a component
such as a router link, which receives the same `href` and `target`.

```vue
<Menu :groups="groups" :pt="{ link: () => ({ as: NuxtLink }) }" />
```

A part that renders one of the package's own components (the table's
`pagination`, a form's `field` and a form field's `select`, a row's
`actionsMenu`, a pagination control's `first`) is typed `Rendered`
(`RenderedIter` per item): the component's props, plus `as`, the
component rendered. The recipe names the component, and the template
renders the part through the package's own `Primitive`
(`components/primitive.vue`), which hands the parent's slots on whole,
named ones included, where reka's `Primitive` would forward the default
alone. A part the parent must hand its own slot record to (the form's
`field`) renders through `useForward` instead, whose part form takes the
component from the getter's `as`. Either way `pt` reaches into a nested
component the same way it reaches an anchor: `pt.pagination.pt.first` is
the pagination's own part, and `pt.pagination.as` renders another
pagination in its place, such as a framework layer's wrapper of it.

A framework layer that wants that on every instance wraps the component
with `wrap` (`utils/wrap`): a `pt` layer laid under the consumer's, and
slot defaults that fill in where the consumer renders no slot of that
name. The result is typed as the component itself, with its props, emits,
slots, and `ctx`, so it stands in for the component wherever the
component's name is served. The consumer's `pt` composes with the layer's
per key as `usePassthrough` lays a layer; a nested manifest is laid where
it sits by passing `pt` as a function of the consumer's. The option types
are read from the component, so a default takes the slot's own scope.

```ts
import Menu from "@zoobzio/vue/components/menu.vue";
import { wrap } from "@zoobzio/vue/utils/wrap";

export default wrap(Menu, {
  pt: { link: () => ({ as: RouterLink }) },
  slots: { itemLabel: ({ item }) => [h("b", item.label)] },
});
```

Where an icon belongs beside content, a component has a `prepend` and an
`append` slot around it rather than an icon slot: `itemPrepend` and
`itemAppend` around a menu item's label, `triggerPrepend` and
`triggerAppend` around a select's display, `prevPrepend` and `prevAppend`
around a date grid's previous control, and so on. Each receives the scope
of the content it sits beside. The Fab is one item, so it has one default
slot in place of its label text, and a component that renders a Fab as a
part has one slot that replaces the part (a table's `refresh`, a row's
`actions`, the column manager's `columns`, the pagination's `first`); the
slot's scope carries `settings`, so a replacement renders the part's
props through `Primitive` with its own content.

The item types a component takes (`MenuItem`, `TabsOption`,
`BreadcrumbItem`, `DirectoryItem`, `CommandOption`, the query's `Field`
and `Option` behind the autocomplete, …) are interfaces, so a layer may
widen one by declaration merging, and the widened field then reaches the
layer's slot defaults through the slot's scope. `TreeNode` is
the exception: it stays a type alias to satisfy reka's record bound.

## Data components

`table.vue` renders a headless `@zoobzio/table` service. The component owns
no feature state: it renders from the service's TanStack table
(`service.table`: its header groups, rows, and visible cells), writes
through it, and relays the service's `updated` and `filtered` events as
emits. The service's state container must be reactive for the table to
update.

```ts
import { reactive } from "vue";
import { TableService, createTableState } from "@zoobzio/table";
import Table from "@zoobzio/vue/components/table.vue";

const config = { columns, getRowId: (row) => row.id };
const state = reactive(createTableState(config));
const service = new TableService("users", config, state, { fetch });
service.init();
```

```vue
<Table :service="service" @updated="onUpdated" />
```

A slot of the head receives its `column`, and a cell slot its `cell`,
`row`, `column`, and `value`, as TanStack Table holds them: a column's
label and type are on `column.columnDef.meta`, and a row's record is
`row.original`. Cell slots cascade: `cell:<id>` for one column, then
`cell:<type>`, then `cell`.

A header whose column sorts is a button over the column's own sort
handler: a click sorts, a click with Shift held adds the column to the
sorts, and a third click clears it. The `th` carries
`f-data-table-sortable`, `f-data-table-sorted` while sorted, and
`aria-sort`. The checkbox column renders while the table's
`enableRowSelection` is on, which a config with bulk actions turns on; the
head's checkbox selects the rows of the page.

Where the service has a `sync` (its wiring names a `refresh`), the refresh
button is the trigger of a menu, the `syncMenu` part, in place of fetching
itself: its first item refreshes now, and the rest set the interval the
table keeps its page alive on, off and each one the sync offers, the one it
is on carrying `data-current`. The `syncPrepend`, `syncLabel`, and
`syncAppend` slots reach each item. The table watches the sync while it is
mounted and the document is visible (`useSync`), and polls at once when
the document comes back into view. Its root carries `f-data-table-live`
while an interval is set and `f-data-table-syncing` while a poll is out.

The table renders what the service's `permissions` grant, and follows a
reactive record as it changes. Without `search`, `hide`, or `refresh` the
toolbar has no search, column manager, or refresh; without `sort` a header
is plain text; without `reorder` a header has no drag handle and does not
drag; without `pin`, or on a column with `enablePinning: false`, it has
no pin menu; without `resize`, or on a column with `enableResizing: false`, it
has no resizer; without `pageSize` the pagination has no size picker
(`pagination.vue` takes `sizable: false`); and without `select`,
`bulkActions`, or `actions` the checkbox and actions columns are gone.

A column that names a route (`meta.link: (row) => string`) renders each of
its cells through the body's `link` part, an anchor to the route around the
content the cell would otherwise render: the type's formatting or a
`cell:<type>` slot. A `cell:<id>` slot still replaces the whole cell. A
`url` column without a route keeps its own link, to the value in a new tab.
`pt.body.link` swaps the anchor for a router link, which receives the same
`href`.

Every column's header carries a resizer on its trailing border, a
`span.f-data-table-resizer` that is the last child of the `th`, outside
the `header` slot so a replaced header keeps it. A drag writes the
column's size to the table's `columnSizing` as the pointer moves, starting
from the column's size; the left and right arrow keys step it by 16
pixels, and a double click or Enter restores the size the column declares.
The table holds a size at the column's `minSize` and `maxSize`. The `th`
carries `f-data-table-resizing` for the length of a drag. The resizer is a
focusable `separator` named for its column (`Resize Name`), with the size
as its value; `pt.head.resizer` builds its attributes per column.

The table renders the sizes by value: a `colgroup` with one `col` per
rendered column, each data column's `col` carrying its size as an inline
`width`, but the last visible unpinned one, which carries none. The `table`
element carries the total of the sizes as an inline `min-width`. Under
`table-layout: fixed` and `width: 100%`, which the stylesheet sets, every
column then holds exactly its size, the last takes what the table has left
while it is wider than its columns, and once they outgrow it the table
widens and scrolls. A resize of the last column starts from the width it
is rendered at. The total counts the data columns, and past them the two
custom properties the stylesheet may set on the root for the columns that
are its own: `--f-data-table-start-inset`, the width of the select column,
on `.f-data-table-selectable`, and `--f-data-table-end-inset`, the width
of the actions column, on `.f-data-table-actionable`. Where it sets
neither, their width comes out of the last column's. The package ships no
styles, so the stylesheet also places
the resizer on the border (an absolutely positioned strip on the `th`'s
inline end, with `cursor: col-resize` and `touch-action: none`).

A column pins to the start or the end of the table (TanStack's
`columnPinning`, `{ start, end }`: left and right in a left-to-right
layout), where it stays while the others scroll beneath it. The head, the
rows, and the `colgroup` lay the columns out pinned to the start, then
unpinned, then pinned to the end. A pinned column's `th` and `td` carry
`f-data-table-pinned`, `f-data-table-pinned-start` or
`f-data-table-pinned-end`, `f-data-table-pinned-edge` on the column that
borders the unpinned ones, and where they stick as an inline
`inset-inline-start` or `inset-inline-end`: the sizes of the pinned
columns before them, past the inset property of that side. The stylesheet
makes the class stick (`position: sticky`, a `z-index`, and an opaque
background, so a row's tints must be mixed into the surface on a pinned
cell). The actions column always carries the pinned classes of the end,
and the select column those of the start once a column is pinned there;
the stylesheet sticks them at `0`. Each header whose column pins
(`column.getCanPin()`: the `pin` permission, and no `enablePinning: false`
on the column) holds a menu of the sides the column is not on and, once
pinned, `Unpin`, opened by a `button.f-data-table-pin` named for the
column (`Pin Name`). `pt.head.pinMenu` and `pt.head.pinTrigger` build them
per column, the `pin` slot replaces the button, and `pinPrepend` and
`pinAppend` sit beside an item. A drag moves a column within its region:
among the unpinned ones it writes the column order, among the ones pinned
to a side that side's pinning order, and across regions nothing.

The `table` element renders within a scroller, `.f-data-table-scroller`,
a horizontal `scroller.vue` between the toolbar and the pagination, so
columns resized past the space the table has scroll within it, and the
toolbar, the bulk actions, and the pagination keep their width.
`pt.scroller` configures it or swaps it through `as`. The stylesheet bounds
the scroller rather than the table: where the root is a grid or a flex
container its track must be free to shrink
(`grid-template-columns: minmax(0, 1fr)`, or `min-width: 0` on the
scroller), or the root grows with the table and nothing scrolls. The
table's frame (border, radius, clipping) belongs on the scroller, and the
scrollbar is the scroller's own `.f-scroll-area-scrollbar` and
`.f-scroll-area-thumb`.

`form.vue` renders a headless `@zoobzio/form` service the same way: one
`form-field.vue` per config field, each resolved to the control its `type`
names (`input`, `textarea`, `select`, `multiSelect`, `checkbox`, `radio`,
`datePicker`, `tagsInput`, `fileInput`, `imageInput`, `richText`), with the lifecycle
events (`initialized`, `submitted`, `rejected`, `restored`, `reset`,
`failed`) relayed as emits. The form's own submit recipe catches the
service's rejection, so a failed submit action reaches the consumer as the
`failed` emit and never as an unhandled rejection. Field passthrough is
keyed by payload key under `pt.fields`; a field slot given to the form
overrides that region in every field.

A `group` field renders `form-group.vue`: a `<fieldset>` spanning the
group's `colspan`, with the group's label as its `<legend>`, its `hint`,
and a grid of its own for the fields under it, each written through
`service.scope(key)` so the payload is nested as it is edited. Groups nest
to any depth, and a `disabled` group disables the fieldset and every field
in it. Group passthrough is keyed by group key under `pt.groups`; each
entry is that group's `pt`, with `root`, `legend`, and `grid` for its own
elements and `fields` and `groups` for what it holds. The `legend`,
`legendText`, `groupHint`, `groupHintText`, and `groupError` slots replace
a group's regions; like the field slots, one given to the form reaches
every depth. A slot is typed by the form's payload; under a group its
context is the group's, with `form` the group's scope.

Each field renders its label, its control, its `hint` when the config sets
one, and its error once the field is touched and invalid, wired together by
ids derived from the form id, each group key above the field, and the
field key (`ctx.ids`), so two groups may hold the same key: the label's
`for` targets the control, a grouped control (radio, date picker, rich text)
names the label through `aria-labelledby`, and the control lists the hint
and the error in `aria-describedby` while each renders. A `label`, `hint`,
or `error` slot override keeps the association by reusing the ids.

A `file` or `multi-file` field renders `file-input.vue`: a native file
input with the picked files listed beneath it, each with a remove button.
The model is the list of files; a pick replaces it, as the native input
does, and a form reset clears the native list too. An `image` field
renders `image-input.vue`: a preview of the image, or a placeholder while
there is none, with a native file input, a `pick` label that opens it, and
a `remove` button. The model is the stored image's URL, a picked `File`,
or undefined; the component previews a picked file through an object URL
it revokes when the model moves on or it unmounts. The native input is
`required` only while there is no image, as a stored image leaves it
empty. The package ships no styles, so the stylesheet hides the native
input behind the label and frames the preview (`f-image-input-root`,
`-preview`, `-placeholder`, `-input`, `-pick`, `-remove`); the
`placeholder` slot takes an avatar in its place, and `placeholderContent`
an icon inside it. A `richtext` field
renders `rich-text.vue`: a v-model over the document as an HTML string,
with an `@zoobzio/editor` service the component owns behind it, rendered
through `editor.vue`. The field's `features` are the editor's config, an
edit writes the document through the `html` codec (`""` when empty), and a
model write from outside (a reset, a restore) replaces the document. Its
`pt` is the editor's manifest, laid under the component's own layer, and
the editor's slots relay.

```ts
import { reactive } from "vue";
import { FormService, createFormState } from "@zoobzio/form";
import Form from "@zoobzio/vue/components/form.vue";

const config = { title, fields, schema, defaults };
const state = reactive(createFormState(config));
const service = new FormService("profile", config, state, { submit });
```

```vue
<Form
  :service="service"
  :pt="{ fields: { name: { input: { autofocus: true } } } }"
  @submitted="onSubmitted"
/>
```

`browser.vue` renders a headless `@zoobzio/browser` service. Its toolbar
holds the search (the autocomplete over the service's `query`, as the
table's is, hidden by `searchable: false`), the sort menu (the service's
`sortableColumns` behind a Fab; an item sorts by its column, and again
flips the direction; the sorted item carries `data-current` and
`data-direction`), and the refresh, which is the trigger of the sync menu
where the service has a `sync`, as the table's is, with the same part,
slots, and `f-data-browser-live` and `f-data-browser-syncing` on the
root. Under it is one table. Its head
(`browser-head.vue`) is a single row attached to the listing: the
select-all checkbox where the rows are selectable, then one cell with the
breadcrumb over the service's `trail` and, once the first fetch settles,
the listing's counts (`summary`). The folder rows (`browser-folders.vue`)
sit above the file rows (`browser-files.vue`), each a `tbody` of its own,
and both render a cell per column, so a folder's values line up with the
files'. A folder's label fills the first column; the other
cells format the folder's `values` as a file's are, empty where it carries
none. Where the service is selectable a folder row has a checkbox as a
file row does (`pt.folders.rowCheckbox`), and the bulk actions bar counts
both. Folder clicks `open`, crumb clicks `navigate` (the search
stands through either, and is asked of the folder moved to); a crumb
whose folder carries a `link` (or the root crumb under `rootLink`) renders
as an anchor to it and still calls `navigate` on click, row and
folder menus dispatch by key through `runAction` and `runFolderAction`, and
the bulk actions bar runs `runBulkAction` over the selection. The
`updated`, `navigated`, and `filtered` events relay as emits. Cell slots
cascade as the table's do (`cell:<key>`, `cell:<type>`, `cell`), and a
folder's the same way under `folderCell` (`folderCell:<key>`,
`folderCell:<type>`, `folderCell`), with the `folder` slots filling the
label's cell;
`crumbPrepend` and `crumbAppend` sit around a crumb's label, `sort`
replaces the sort trigger and `sortPrepend` and `sortAppend` sit around
its items; `noFiles` fills the empty file section, and `empty` fills the
one row the body becomes, under the head, once a folder settles with
neither folders nor files: `Empty folder`, or `No matches` under a search.
The head's parts take passthrough under `pt.head` (`breadcrumb`,
`selectAllCheckbox`).

```ts
import { reactive } from "vue";
import { BrowserService, createBrowserState } from "@zoobzio/browser";
import Browser from "@zoobzio/vue/components/browser.vue";

const config = {
  columns,
  fileKey: "id",
  actions: { download: { label: "Download" } },
};
const state = reactive(createBrowserState());
const service = new BrowserService("assets", config, state, {
  fetch,
  actions: { download: (file) => save(file) },
});
service.init();
```

```vue
<Browser
  :service="service"
  :pt="{ files: { actionsTrigger: { label: 'More' } } }"
  @navigated="onNavigated"
>
  <template #folderLabel="{ folder }"><b>{{ folder.label }}</b></template>
</Browser>
```

`explorer.vue` renders a headless `@zoobzio/explorer` service: the same
data a browser walks a folder at a time, shown as one tree that expands
and collapses in place. Its toolbar is the browser's (the search over the
service's `query`, the sort menu, the refresh or the sync menu behind it),
with `f-explorer-live` and `f-explorer-syncing` on the root. Under it is
`tree.vue`, as the `tree` part: the service's `nodes` as its items and the
service's `expanded` as its open keys. The explorer holds no open state of
its own. A click on a folder, or the arrow keys on it, calls `expand` or
`collapse` on the service, which fetches the branch a folder opens; a row
whose branch is out carries `data-pending`, and every row `data-kind`
(`folder` or `file`). Activating a node emits `select` with it, which is
where a consumer opens a file. The name of a file the config's `link`
names a route for is an anchor to it, as that of a folder with a `link`
is: the tree's `link` part, which a consumer swaps through
`pt.tree.pt.link`, for a router link, say. The file keeps its actions
menu beside it.

A row reads, in order: `nodeToggle`, the checkbox where the service is
selectable (`rowCheckbox`; a row that is selected carries `data-checked`),
`nodePrepend`, the label (`nodeText`), a folder's `count`, a cell per
column but the one a file is labelled by, the actions menu of the node's
kind (`actionsMenu` for a file, `folderActionsMenu` for a folder, behind
`actionsTrigger`), and `nodeAppend`. A file's cell is its row's value and
a folder's is among its `values`, empty where it carries none; each cell
is an `f-explorer-cell` with `data-column`, so a stylesheet lines the
columns up. Cell slots cascade as the browser's do (`cell:<key>`,
`cell:<type>`, `cell`) for files and folders alike, their scope carrying
the `node`. Every node slot receives the node, its `level`, and
`isExpanded`, `isPending`, and `isSelected`. The checkbox and the actions
menu stop their clicks short of the row, so neither opens nor activates
it. The bulk actions bar runs `runBulkAction` over the selection, files
and folders both, and `empty` fills the explorer once the root settles
with nothing in it: `Nothing here`, or `No matches` under a search. The
`updated`, `toggled`, and `filtered` events relay as emits.

```ts
import { reactive } from "vue";
import { ExplorerService, createExplorerState } from "@zoobzio/explorer";
import Explorer from "@zoobzio/vue/components/explorer.vue";

const state = reactive(createExplorerState());
const service = new ExplorerService("assets", config, state, { fetch });
service.init();
```

```vue
<Explorer :service="service" @select="open">
  <template #nodeToggle="{ node, isExpanded, isPending }">
    <Chevron v-if="node.kind === 'folder'" :open="isExpanded" :busy="isPending" />
  </template>
</Explorer>
```

`editor.vue` renders a headless `@zoobzio/editor` service: a toolbar
grouped as a rich text editor's is (the block type; the marks and the
link; the lists; quote, code block, and rule; the image; then undo and
redo) with a separator between
groups, over a host `div` that shows the document as static HTML. The
block type is one dropdown, the package's Menu, over the paragraph and the
headings the service offers by level; its trigger names the block at the
selection, and a pick applies it. The editor is
off until the user interacts: a pointer or keyboard focus on the host, or
a toolbar click, mounts the service's editor over the host in place, so
the content is readable from the first paint (server-rendered and hydrated
untouched) and turns editable with no visible change. The static copy
follows `load` while the editor is off.

The toolbar is reka's: one tab stop, with the arrow keys moving between
the controls, the dropdown's trigger among them. Each tool is a Fab
rendered through `Primitive`, with the
tool's label as its accessible name and, by default, its text; a
`toolLabel` slot that draws an icon makes the button icon-only with the
name intact. A press keeps focus in the document, so the selection the
command applies to stays where it is. A toggle (a mark, a block) reports
`aria-pressed` from the service's `active`; an action (undo, redo, rule)
never does. A tool is disabled where the service's `can` says its command
would not apply: a mark inside a code block, undo with nothing to undo.

The link and the image are prompts: the button opens the package's
Popover over a small form, and the tool runs with what was typed. The
link asks for an address and links the selection, or changes the link
the caret is in; it opens on that link's address, with a button that
removes it, and an address typed away removes it too. The image asks for
an address and an alternative text and inserts the image at the caret, or,
with an image selected, opens on its values and replaces them. A prompt's
button is never pressed: `data-active` says its link or image is at the
selection. Applying or removing hands focus back to the document;
dismissing changes nothing. `pt.prompt` is the Popover's props, built per
tool, and `pt.form`, `pt.field`, `pt.submit`, and `pt.clear` reach the
form, each input, and the two buttons; the `prompt` slot replaces the form of
every prompt and `prompt-<key>` that of one tool alone (`prompt-image`,
`prompt-link`), the tool's own winning; each receives the tool, its
`fields`, the `values` typed so far, and `submit` and `clear`, and
`fieldLabel`, `submitLabel`, and `clearLabel` fill the default form. The
editor stores an image's address only: an app that takes uploads fills
`prompt-image` with its own picker, which sets `values.src` to the address
it gets back and calls `submit`, and the link's form stays as it is.
The `loaded`, `updated`, `mounted`, and `unmounted` events relay as
emits; `data-mounted` on the root says the editor is on. `pt.tool` is
built per tool, `pt.separator` per group, and `pt.block` is the Menu's
props; the `tool` slot receives its tool, `separator` its group, and
`block` replaces the dropdown, whose trigger and items `blockLabel`,
`blockAppend`, and `blockItemLabel` fill; `toolbar` replaces the whole
bar, and its context carries `tools`, `groups`, `blocks`, `block`, and
`activate` for a custom bar to turn the editor on.

`useEditor(service, host)` is the component's view model on its own, for a
consumer that renders the editor its own way: `markup`, the document as
static HTML that follows `load` while the editor is off and freezes at
mount; `tools`, the toolbar as data, `groups`, the same by group, `blocks`,
the block types, and `block`, the one at the selection; and `activate`,
which mounts the editor over the host in place. Bind `markup` to the host's `innerHTML`,
`activate` to its `pointerdown` and `focus`, and give the host a
`tabindex`. The editor unmounts with the scope.

```ts
import { reactive } from "vue";
import { EditorService, createEditorState, hast } from "@zoobzio/editor";
import Editor from "@zoobzio/vue/components/editor.vue";

const config = { headings: [1, 2, 3] };
const state = reactive(createEditorState());
const service = new EditorService("body", config, state, hast);
service.load(tree);
```

```vue
<Editor
  :service="service"
  :pt="{ tool: (tool) => ({ title: tool.label }) }"
  @updated="onUpdated"
/>
```

`code.vue` renders a headless `@zoobzio/code` service: a host `div` that
shows the text static in a `pre`, and a status line that reports the
cursor as a line and a column. The editor is off until the user interacts:
a pointer or keyboard focus on the host mounts the service's CodeMirror
view in the host, in place of the static copy, so the text is readable
from the first paint (server-rendered and hydrated untouched) and turns
editable with the same text under a different DOM. A pointer places the
caret where it pressed; keyboard focus starts at the top. The static copy
follows `load` while the editor is off. The component decides nothing
about the look of the code: the language, the theme, the highlight style,
and the gutters are the service's extensions, the consumer's own. The
`loaded`, `updated`, `mounted`, and `unmounted` events relay as emits;
`data-mounted` on the root says the editor is on. The `status` slot
replaces the status line, and its context carries `activate`.

`useCode(service, host)` is the component's view model on its own, for a
consumer that renders the editor its own way: `markup`, the text in a
`pre` that follows `load` while the editor is off and freezes at mount;
and `activate`, which mounts the view in the host. Bind `markup` to the
host's `innerHTML`, `activate` to its `pointerdown` and `focus`, and give
the host a `tabindex`. The editor unmounts with the scope.

```ts
import { reactive } from "vue";
import { CodeService, createCodeState, text } from "@zoobzio/code";
import { markdown } from "@codemirror/lang-markdown";
import Code from "@zoobzio/vue/components/code.vue";

const state = reactive(createCodeState());
const service = new CodeService("readme", {}, state, {
  ...text,
  extensions: [markdown(), myTheme],
});
service.load(source);
```

```vue
<Code
  :service="service"
  :pt="{ status: { hidden: true } }"
  @updated="onUpdated"
/>
```

`pdf.vue` renders a headless `@zoobzio/pdf` service: a toolbar, a search,
and the pages, drawn by [EmbedPDF](https://www.embedpdf.com)'s own Vue
components over the service's kernel. The toolbar is grouped as a
viewer's is: the outline's panel and the annotations'; the page before and after, around an
input that reads the page and goes to the one typed; zoom out and in
around a readout, then fit width and fit page; rotate; the pointer's two
tools, select and pan; then download and print. The component owns no
feature state but which panels are open: every tool is `active` and
`disabled` as the service's state and `can` say, so the next page is off
on the last one and print is off where no printer was lent. A feature the
service's config turns off takes its tools, its search, or its layer with
it.

The annotations' tool opens a panel that slides out at the far side of
the pages from the outline. It holds the annotation tools (highlight,
underline, strikethrough, squiggly, draw, text, note, rectangle, ellipse,
line; `PDF_MARKERS`), each a toggle that makes its tool the pointer's and
hands the pointer back when pressed again, and under them the document's
annotations: each row selects its annotation and brings it into view,
holds the text it carries in a field, and deletes it. On the pages,
EmbedPDF's `AnnotationLayer` draws the annotations and their handles;
Delete and Backspace delete the ones selected, and Escape hands the
pointer back and selects none. The panel renders inside a `Transition`
named `f-data-pdf-slide`, so the consumer's CSS decides how it slides;
`data-annotated` on the root says it is open. The `annotations` slot
replaces the panel, and `markerLabel`, `empty`, `annotation`, and
`eraseLabel` fill its parts.

The pages are drawn only in a browser, once a document shows: the server
renders the viewer idle, and `idle`, `loading`, `error`, and `locked` are
the slots of what stands in for the pages meanwhile, the last a form that
asks a locked document's password. The stage lays the pages out in the box
it is given, so `.f-data-pdf-pages` needs a height from the consumer's
CSS. `layers` and `overlay` add to what is drawn on each page and over
them; both render inside EmbedPDF's stage, so the composables of
`@embedpdf/vue` work in them, and any capability is reached through
`service.context.kernel`. `download` saves the document's bytes under
`name`, as the kernel gives them and not through the writer, whose form is
the consumer's. The `loaded`, `failed`, and `closed` events relay as
emits; `data-status` on the root says where the viewer stands.

`usePdf(service, name?)` is the component's view model on its own:
`tools` and `groups`, `outlined` with `outline()` to open and shut the
panel (opening reads the outline), `annotated` with `annotate()` to open
and shut the annotations' panel and the `markers` it offers, and `drawn`,
whether the pages may be drawn. `pdfMarkers(service)` and `pdfKind(kind)`
of `utils/pdf` are the panel's tools and an annotation's kind as a view
reads it. `pdfHost()` of `utils/pdf` is what a browser lends the service: its
clock, its print dialog, and its measuring of text.

```ts
import { reactive } from "vue";
import { PdfService, createPdfState, url } from "@zoobzio/pdf";
import { localEngine } from "@embedpdf/engine";
import { pdfHost } from "@zoobzio/vue/utils/pdf";
import Pdf from "@zoobzio/vue/components/pdf.vue";

const engine = localEngine(); // one for the app

const state = reactive(createPdfState());
const service = new PdfService("contract", {}, state, {
  ...url,
  engine,
  host: pdfHost(),
});
onMounted(() => service.load("/files/contract.pdf"));
onBeforeUnmount(() => service.destroy());
```

```vue
<Pdf :service="service" name="contract.pdf" @failed="onFailed" />
```

`calendar.vue` renders a headless `@zoobzio/calendar` service: a toolbar
over the days of the service's view. The month, week, and day views are one `table`, a row
per week and a cell per day; the agenda view is a list of the days that
hold an occurrence. Each day lists the occurrences that touch it, so one
that spans three days is in each. The component owns no feature state: it
reads the service, calls its methods, and relays its `navigated`, `loaded`,
`changed`, `selected`, `filtered`, and `restored` events as emits.

```ts
import { reactive } from "vue";
import { CalendarService, createCalendarState, json } from "@zoobzio/calendar";
import Calendar from "@zoobzio/vue/components/calendar.vue";

const config = { timeZone: "Europe/Amsterdam" };
const state = reactive(createCalendarState(config));
const service = new CalendarService("team", config, state, { ...json, fetch });
service.init();
```

```vue
<Calendar :service="service" @selected="onSelected" />
```

A day's date is a button that opens the day: it moves the service's date
there, in the day view where the service offers one. An occurrence is a
button that selects it (`service.select`), pressed while it is the
selection. The heading, the weekdays, and the times read in the config's
`locale`, and the times in its `timeZone`. The component is unstyled and
lays nothing out: the root carries `data-view` and `data-loading`, a day
`data-date`, `data-today`, and `data-outside` (a day of the month view
outside its month), and an occurrence `data-key`, `data-type` (`Event` or
`Task`), `data-all-day`, and `data-selected`, for a stylesheet to read.

The toolbar is built from the service as the editor's is: one tool per
command, in groups, each a button inside reka's toolbar, which gives the
controls one tab stop and arrow-key focus. The `navigate` group holds
`today` (off while the calendar is on today), `prev`, and `next`; the
heading stands after it; the `views` group holds one toggle per view the
service offers, pressed while the calendar is in it, and is left out where
the service offers one view. A button carries `f-data-calendar-tool`,
`data-tool` (the tool's key), and `data-group`. The `tool` part and the
`tool`, `toolPrepend`, `toolLabel`, and `toolAppend` slots reach one tool
at a time, so a consumer dresses a button without rebuilding the bar; the
`toolbarPrepend` and `toolbarAppend` slots add controls of the consumer's
own before and after the tools, inside the same toolbar.

Over the toolbar, outside it, stand the controls, a row of their own under
`f-data-calendar-controls`, as a table's and a browser's stand over
theirs: the search, where the service is `searchable` (its config names
`fields` or `literals`, or says so), the autocomplete over `service.query`
under `f-data-calendar-search`; and the refresh, a Fab that fetches the
range again, or where the service has a `sync` the trigger of the sync
menu, as the table's is, with the same `syncMenu` part and `syncPrepend`,
`syncLabel`, and `syncAppend` slots; the root carries `data-live` while an
interval is set and `data-syncing` while a poll is out. The `search` and
`refresh` parts and slots reach each, and
the `controls` slot replaces the row. The toolbar and the view under it
sit together in `f-data-calendar-body`.

The parts are `search`, `refresh`, `syncMenu`, `toolbar`, `separator`, `tool`, `grid`,
`agenda`, `weekday`, `day`, `dayLabel`, and `occurrence`; the slots are
`controls`, `search`, `refresh`, `syncPrepend`, `syncLabel`, `syncAppend`,
`toolbar`, `toolbarPrepend`,
`toolbarAppend`, `separator`, `heading`, `tool`, `toolPrepend`,
`toolLabel`, `toolAppend`, `weekday`, `day`, `dayLabel`, `occurrence`,
`occurrenceTime`, `occurrenceLabel`, and `empty`.
`useCalendar(service)` is the view model on its own (the tools and their
groups, the heading, the weekdays, the days and weeks with their
occurrences, an occurrence's time, and `open`), for a consumer's own
rendering. The
month grids that pick a date are `date-grid.vue` and `date-range-grid.vue`.

`timeline.vue` renders a headless `@zoobzio/timeline` service: records
in the order of their time, a card each, under the day each falls on. The
groups are a list (`f-data-timeline-groups`), each a
`f-data-timeline-group` with its heading, the day as the timeline's locale
reads it, over the list of its records; a record is an `article`,
`f-data-timeline-record`, holding a button that selects it
(`f-data-timeline-record-label`, pressed while it is the selection) and
its time, in the timeline's zone. Under the records stands the button
that loads the next batch (`f-data-timeline-more`), while the service has
`more`. The component owns no feature state: it reads the service, calls
its methods, and relays its `loaded`, `appended`, `selected`, `filtered`,
and `restored` events as emits.

```ts
import { reactive } from "vue";
import { TimelineService, createTimelineState } from "@zoobzio/timeline";
import Timeline from "@zoobzio/vue/components/timeline.vue";

const config = { key: "sha", label: "message" } as const;
const state = reactive(createTimelineState<Commit>(config));
const service = new TimelineService<Commit>("history", config, state, {
  fetch,
});
service.init();
```

```vue
<Timeline :service="service" @selected="onSelected">
  <template #recordAppend="{ item }">
    <code>{{ item.record.sha }}</code>
  </template>
</Timeline>
```

The card is the consumer's to draw. The `record` slot replaces it whole,
given the `item` (its `key`, the `record` itself, its `label`, and its
`time`) and its `group`; `recordPrepend` and `recordAppend` add to the
default card around what it holds, `recordLabel` fills the button that
selects it, and `recordTime` replaces its time. A record's time reads as
the time alone under a day's heading, and with its date where the
timeline groups by the month, the year, or nothing; a timeline that
groups by nothing has no heading.

The component is unstyled and lays nothing out: the root carries
`data-order` (`desc` or `asc`), `data-loading` while the records are
fetched anew, and `data-appending` while a further batch is out; a group
`data-group` (its day, month, or year) and `data-today` while today falls
in it; and a card `data-key` and `data-selected`, for a stylesheet to
read. Over the records stand the controls, the search and the refresh or
sync menu, as over a calendar's, under `f-data-timeline-controls`.

The parts are `search`, `refresh`, `syncMenu`, `groups`, `group`,
`heading`, `record`, `label`, and `more`; the slots are `controls`,
`search`, `refresh`, `syncPrepend`, `syncLabel`, `syncAppend`, `group`,
`heading`, `record`, `recordPrepend`, `recordLabel`, `recordTime`,
`recordAppend`, `empty`, and `more`. `useTimeline(service)` is the view
model on its own, the groups with their records as cards read them, for a
consumer's own rendering.

`gallery.vue` renders a headless `@zoobzio/gallery` service: records as
cards, the first of them leading the rest. The cards are one list
(`f-data-gallery-items`), each entry a `f-data-gallery-item` holding an
`article`, `f-data-gallery-card`; the entry and the card of the first
record carry `data-lead`, which is all that sets them apart, so a
stylesheet gives the leading card a row of its own and lays the rest in
a grid under it. Under the cards stands the button that loads the next
page (`f-data-gallery-more`), while the service has `more`: the page is
added to the cards held, and the one that led still leads. The component
owns no feature state: it reads the service, calls its methods, and
relays its `loaded`, `appended`, `sorted`, `filtered`, and `restored`
events as emits.

```ts
import { reactive } from "vue";
import { GalleryService, createGalleryState } from "@zoobzio/gallery";
import Gallery from "@zoobzio/vue/components/gallery.vue";
import type { GalleryCard } from "@zoobzio/vue/types/components/gallery";

const state = reactive(createGalleryState<Sermon>(config));
const service = new GalleryService<Sermon>("sermons", config, state, {
  fetch,
});
service.init();

const card: GalleryCard<Sermon> = {
  media: "cover",
  eyebrow: "given",
  title: "title",
  subtitle: "speaker",
  body: "summary",
  link: (sermon) => `/sermons/${sermon.slug}`,
};
```

```vue
<Gallery :service="service" :card="card" @appended="onAppended" />
```

The `card` prop is what stands where on a card, typed by the record: each
region, `eyebrow`, `title`, `subtitle`, `body`, and `footer`, the
regions of a cards block, under the property of a record it reads.
`media` is the property that holds where a record's picture loads from,
and `mediaAlt` the one that says what it shows. `link` is where a record
leads, the property that holds it or what answers it for a record, and
the title of a record that leads somewhere is an anchor to it. A region
with no property, or a record that holds nothing under it, is not drawn.
What a property holds is written as its column's `type` says, in the
service's locale, currency, and zone, and as text where the service has
no column of it. Without a `card` the gallery reads one off the service's
columns: the first `image` column is the picture, and the first three of
the rest the title, the subtitle, and the footer.

The first card is the first record in whatever order the service holds
them: the sort's, from the sort menu, or the fetch's own with none. A
sort, a search, and the refresh each start over from the first page, so
the pages a visitor added go, and the first of the new order leads.

The component is unstyled and lays nothing out: the root carries
`data-loading` while the records are fetched anew and `data-appending`
while a further page is out, and a card `data-key` and `data-lead`, for a
stylesheet to read. Over the cards stand the controls, the search, the
sort menu of the sortable columns, and the refresh or sync menu, under
`f-data-gallery-controls`.

The parts are `search`, `sortMenu`, `sortTrigger`, `refresh`,
`syncMenu`, `items`, `item`, `card`, `media`, `link`, and `more`; the
slots are `controls`, `search`, `sort`, `sortPrepend`, `sortAppend`,
`refresh`, `syncPrepend`, `syncLabel`, `syncAppend`, `card`,
`cardPrepend`, `media`, `eyebrow`, `title`, `subtitle`, `body`,
`footer`, `cardAppend`, `empty`, and `more`. The `card` slot replaces a
card whole, given the `item` (its `key`, the `record` itself, whether it
is the `lead`, and what each region holds). `useGallery(service, card)`
is the view model on its own, the records as cards read them, for a
consumer's own rendering.

`blocks.vue` renders a headless `@zoobzio/blocks` service: a list of
block configs as rows, each drawn by the renderer its adapter is tied to.
A row is a `f-blocks-block` carrying `data-block` (the block's id),
`data-type`, `data-renderer`, and `data-status` (`idle`, `pending`,
`ready`, or `failed`); the root carries `data-loading` while a fetch is
out. A row draws its block once props are held for it, and keeps drawing
them while the block is fetched again. The component owns no state: it
reads the service and relays its `initialized`, `loaded`, `inserted`,
`moved`, `removed`, `updated`, `fetched`, and `failed` events as emits.

```ts
import { reactive } from "vue";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import Blocks from "@zoobzio/vue/components/blocks.vue";

const state = reactive(createBlocksState(stored));
const service = new BlocksService("home", {}, state, { adapters });
await service.init();
```

```vue
<Blocks :service="service" :renderers="{ quote: { component: Quote } }" />
```

The package ships six renderers, each a component of its own under the
key an adapter names, and adds them to the `Renderers` of
`@zoobzio/blocks` from `types/components/blocks`, so an adapter's `fetch`
and a block's `draw` are checked against them:

| Key        | Component            | Draws                                                                         | Settings (`draw`)                            |
| ---------- | -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------- |
| `prose`    | `block-prose.vue`    | `{ tree }`: rich text as a hast tree, through `@prosary/vue`                  | `width`, `toc`                               |
| `hero`     | `block-hero.vue`     | `{ body, media, actions }`: rich text, a picture, and calls to action         | `align`, `media`                             |
| `cards`    | `block-cards.vue`    | `{ heading, items, action }`: a card per item                                 | `columns`, `media`                           |
| `list`     | `block-list.vue`     | `{ heading, items, action }`: an entry per row, each with a time              | `ordered`, `time` (locale, zone, date, time) |
| `embed`    | `block-embed.vue`    | `{ src, title }`: a frame, for an `http`, `https`, or same-site address alone | `ratio`, `loading`, `fullscreen`             |
| `calendar` | `block-calendar.vue` | `{ dataset, heading, clauses }`: a calendar over a dataset, by its name       | `view`, `search`, `refresh`                  |
| `timeline` | `block-timeline.vue` | `{ dataset, heading, clauses }`: a timeline over a dataset, by its name       | `group`, `limit`, `search`, `refresh`        |
| `table`    | `block-table.vue`    | `{ dataset, heading, clauses }`: a table over a dataset, by its name          | `pageSize`, `search`, `refresh`              |
| `gallery`  | `block-gallery.vue`  | `{ dataset, heading, card, clauses }`: a gallery over a dataset, by its name  | `pageSize`, `columns`, `search`, `refresh`   |
| `explorer` | `block-explorer.vue` | `{ dataset, heading, clauses }`: an explorer over a dataset, by its name      | `search`, `refresh`                          |
| `browser`  | `block-browser.vue`  | `{ dataset, heading, clauses }`: a browser over a dataset, by its name        | `search`, `refresh`                          |

The last six draw a service over a [dataset](../../services/dataset/)
of `@zoobzio/dataset`, built ahead, and hold the dataset's name alone: a
page carries none of its records. There are three kinds of dataset, and
the blocks over one kind read the same dataset: the calendar and the
timeline block a [series](../../services/dataset/#a-series), the table
and the gallery block [records](../../services/dataset/#records), and the explorer and
the browser block a [directory](../../services/dataset/#a-directory). So
a page may show one dataset two ways.

Each is the same to use. Its `load` prop opens a dataset by name,
`(dataset) => Promise<OpenDataset>` of its service, and is asked once
the block is mounted, so a page built ahead draws the block as
`pending`. Each block has a service and a container of its own, so
blocks over one dataset share its records and nothing of where each
stands. `clauses` are what the search starts from. `search` is
`{ show, mode }`: whether the search is drawn, and what as. A `mode` of
`query`, the default, is the autocomplete over the dataset's fields and
its free text; `text` is `text-search.vue`, a plain input that searches
the free text as it is typed, 250ms after the typing rests or at once on
Enter. Under `text` the clauses are not shown and stand whatever is
typed, and a dataset with no words indexed draws no search. `refresh` is
whether the refresh is drawn, and is off by default: a dataset built
ahead answers a refresh with what it already holds. A `search` stored as
a boolean, as it was before it had a mode, is read as `show`. The root carries `data-status`: `pending`,
`ready`, or `failed`, each of the last two a slot. A `load` reaches the
block through the blocks' `pt.renderer`, or from a layer's wrapper, as
`@zoobzio/nuxt`'s does. `useBlockCalendar`, `useBlockTimeline`,
`useBlockTable`, `useBlockGallery`, `useBlockExplorer`, and
`useBlockBrowser` are each the same over a consumer's own component.

What a block shows of the dataset is the block's `draw`, as the dataset
says nothing of it, and `default` is the service's own:

- The calendar block opens on the visitor's today. `view` is the view it
  opens in.
- The timeline block reads the records a batch at a time, the latest
  first. `group` is what they are grouped under, and `limit` how many a
  batch reads.
- The table block searches, sorts, and pages the rows in the visitor's
  browser, as they were loaded until a visitor sorts them. `pageSize` is
  how many rows a page holds.
- The gallery block draws the records as cards, the first of them
  leading, and adds a page to the ones it holds from the button under
  them. Its content's `card` is what stands where on a card, each region
  under the name of the property it reads, and `link` the property that
  holds where a record leads; without one it is read off the dataset's
  columns. `pageSize` is how many records a page holds, and `columns`
  how many cards stand in a row under the leading one, carried as
  `data-columns` for a stylesheet.
- The explorer block opens, searches, and sorts the tree a branch at a
  time.
- The browser block opens, searches, and sorts the folders a folder at a
  time, and a search goes with the visitor into the folder they open.

A card and a list entry are named regions an adapter maps what it has
onto: `media` (a card) or `time` (an entry), `eyebrow`, `title`,
`subtitle`, `body`, `footer`, and `link`, which makes the title an anchor.
Only the title is required. A `body` is plain text or a hast tree. Each
region is a slot of the same name, given the `item`, and `card` (or
`item`) replaces the whole.

The hero block is three sections and nothing of what is in them: a
`body` of rich text, a hast tree as the prose block's is, in a
`f-block-hero-body`; its `actions`, a list of links, each an anchor
(`f-block-hero-action`) in a `f-block-hero-actions`; and its `media`, a
picture, in a `f-block-hero-showcase` beside the two. Only the body is
required, and a section with nothing to draw is left out. A heading, a
line under it, and a word set apart are the text's own, so a stylesheet
reads them as elements of the body. `pt.body` reaches what renders the
tree, as the prose block's `document` does, `pt.link` the anchor of each
action, and `pt.media` the picture; the slots `body`, `actions`, and
`media` replace a section each, and `actionLabel` the text of one action.

A block is edited where it is drawn, and not through its form alone,
where three things hold: the blocks are `editing`, the block's renderer
is `editable`, and its adapter has a
[`write`](../../services/blocks/#writing-back). The blocks then hand the
component an `editing` prop, and what it emits as `edit`, the members it
changed of its props, each as it draws it, is written to the block's
payload through the service's `write`, and the block fetched again. So
the edit is in the list a builder or a page stores, as an edit of the
form is. A renderer of an app's own is edited the same way: it takes
`editing`, emits `edit`, and is registered with `editable: true`. The
form stays, for what cannot be pressed: a `draw`, a call to action.

The hero block is the first of the package's that is. While `editing`:

- A press on its body, or Enter with the body focused, opens
  `editor.vue` over the text, on, with the caret after it. The body
  is emitted with each change, as the tree it draws. Escape, or a press
  anywhere else, closes it. `pt.editor` reaches the editor, built for
  its service, or another component through `as`.
- Its picture stands in a button (`f-block-hero-media-edit`, with
  `data-empty` while the block has none) that opens a popover holding
  `block-media-input.vue`: a form of where the picture loads from, an
  address or a path, and what it shows. The picture is emitted once the
  form is submitted, and `undefined` where it was removed.
  `pt.mediaTrigger`, `pt.mediaPopover`, and `pt.mediaInput` reach the
  three, and the `mediaEmpty` and `mediaInput` slots replace what stands
  for no picture and what the popover holds.

What the popover holds is the part to replace for an app that stores its
own pictures. Its contract is a v-model over `{ src, alt }`: any
component that takes a `modelValue` and emits `update:modelValue` once
it has a picture, an upload that answers with where the file was stored,
say, stands in through `as`. It reaches the hero through the blocks'
`pt.renderer`, or from a wrapper of the hero registered as the renderer:

```vue
<Blocks
  :service="service"
  editing
  :pt="{
    renderer: (block) =>
      block.renderer === 'hero' ? { pt: { mediaInput: { as: Upload } } } : {},
  }"
/>
```

The prose block is edited the same way. While `editing`, its text
stands in a `div` (`f-block-prose-body`, with `data-editable`) whether
it draws its contents or not, and a press on it, or Enter with it
focused, opens the editor over the text; the tree is emitted with each
change, as `{ tree }`, and Escape or a press anywhere else closes it.
`pt.editor` reaches the editor. The editor writes what its extensions
know, so a heading it wrote has no `id`: an adapter whose blocks draw
their contents gives each heading one in its `fetch`, and the contents
then follow the text as it is written.

The cards block and the list block are edited a text at a time. While
`editing`, the heading and each plain text of a card or an entry, its
eyebrow, title, subtitle, footer, and a body that is plain, is written in
its own element (`contenteditable`, with `data-editable`): the text is
emitted once, as the element is left or on Enter, and Escape leaves it as
it was. A text that was emptied is taken away, but for a title, which is
kept. A title is drawn as text and not as its link while the block is
edited, with `data-linked` where it has one. A body that is a tree opens
the editor over it, as the hero's does, one body at a time, and
`pt.editor` reaches the editor. A card's picture stands in a button
(`f-block-card-media-edit`) that opens the popover of the media input, as
the hero's does, through `pt.mediaTrigger`, `pt.mediaPopover`, and
`pt.mediaInput`, each built for the card, with the `mediaEmpty` slot for
a card with none. Each edit of a card or an entry is emitted as
`{ items }`: every item as the block was handed it, with the one that was
edited changed, so an adapter's `write` stores the list it is handed. A
link, an entry's time, and the call to action are the form's, as is a
text the block does not yet have, and a region a slot replaces.

The embed block, while `editing`, draws its title and the address it was
given before the frame (`f-block-embed-edit`), each a line written in
place as a card's text is, named for a screen reader through `pt.title`
and `pt.address`, and emitted as `{ title }` or `{ src }`. A frame takes
every press in it, so nothing of the frame itself is pressed; an address
no frame loads is still shown, to be written over.

Rich text is written through `useBlockWriter`, which is the editor over
a block's rich text, what opens it, and what closes it, and
`useBlockWriters` where a block draws several, each under a key. A plain
text is written through `blockLine`, in `utils/blocks`, which is what
its element carries, and `blockItems` is a list with one item changed. A
renderer of an app's own is edited with the same.

With `toc` in its `draw`, the prose block draws a table of contents of
its text before it: an `aside` (`f-block-prose-toc`) holding `toc.vue`,
then the text in a `div` (`f-block-prose-body`), and `data-toc` on the
block, for a stylesheet to set the two side by side. The entries are the
headings at the top level of the tree, `h1` to `h3`, that have an `id`
(`tocEntries`, in `utils/toc`); the ids are the tree's own, so whoever
builds the tree gives its headings theirs, and a text with none to list
draws as it does without the setting. `pt.toc` reaches the table of
contents (`label`, `offset`, its own `pt`, or another component through
`as`), and the `toc` slot replaces it.

`toc.vue` stands on its own too: `entries` (`TocLink`: `id`, `text`,
`depth`) listed flat, each an anchor to `#id` through its `link` part and
carrying `data-depth`, under a `label` that is its title and its
accessible name. It follows the page as it scrolls (`useTocSpy`): an
entry whose section is on screen carries `data-active`, and a marker
(`f-toc-marker`) is sized and moved to run beside them. `offset` is how
many pixels of the top of the page a fixed header covers; left out, it
is the document's `scroll-padding-top`.

A renderer is a component handed what the adapter fetched as its props,
and the block's `draw`: the block's own settings over the adapter's. Each
of the package's lays that over its defaults (`BLOCK_PROSE_DRAW` and the
rest, in `constants/blocks`) with `merge` of `@zoobzio/blocks`, and
carries the settings as `data-` attributes for a stylesheet to read.

A renderer is held as `{ component, draw }`: the component, and the Zod
schema of a `draw` as a block stores it, every setting optional at every
depth. The schemas of the package's are `BLOCK_PROSE_DRAW_SCHEMA` and the
rest, in `constants/blocks`, and `createFormConfig` of `@zoobzio/form`
makes the form of a block's settings from one. The `renderers` prop adds
an app's own under their keys, or is laid over one of the package's
member by member, so a `component` alone takes its place and keeps its
schema. `blockRenderers`, in `utils/blocks`, is that laying over.

A block whose `watch` setting is on is fetched again when its payload
changes, by the service's `update` or by a ref the payload was built
over, since the container is reactive.

The parts of the blocks are `root`, `block` (a row, per block), and
`renderer`, whose result is handed to the component that draws a block
over what was fetched: a `pt` of the renderer's own, or a prop no payload
can carry. The slots are `block`, which replaces what a row draws its
block with; `blockPrepend` and `blockAppend`, around it, where a builder
draws its chrome; `pending` and `failed`, both empty by default; and
`empty`. `useBlocks(service, renderers)` is the view model on its own,
with the watch.

The blocks keep each block with the
[context](../../services/blocks/#context) too: as the service's `context`
changes, a block whose adapter reads what changed of it is fetched again,
watched or not, and no other. The `context` action must read a reactive
source for the change to be seen.

`blocks.vue` takes `editing`: the root then carries `data-editing`, for a
stylesheet to make room for a builder's chrome, and the blocks draw as
they do otherwise.

`block-editor.vue` edits the list of a blocks service in place: the
blocks themselves, drawn from the list as it stands and as being edited,
with a bar of actions over each. It owns no list and stores nothing:
every edit is a call of the service, and the app saves `service.blocks`.

```vue
<BlockEditor :service="service" />
```

- A block's bar holds its grip, what it is called (its adapter's `label`,
  or else its type), its `edit` button, which opens the form of the
  block, and its `remove` button, which takes the block out. A block
  whose type names no adapter can be removed and not edited.
- A block is dragged by its grip to another place, through `useDrag`, and
  the service's `move`.
- The button under the blocks opens a dialog that lists `service.roster`,
  each adapter by its `label` and `description`. Picking one opens the
  form of a new block of its type, which goes at the end.
- Between a block and the next stands an `insert` button, which opens
  the same dialog for a block that goes there. The last block has none:
  the button under the blocks adds after it.

A block's form is derived, by `createFormConfig` of `@zoobzio/form`, from
two schemas: its adapter's, as a group over the block's `payload`, and its
renderer's `draw` schema, as a group over the block's `draw`. What the
form holds is nested as the block is, so what it yields is what is stored.
Nothing is stored until the form is saved: the form validates against
both schemas, the block is inserted or updated, and it is fetched for its
new payload, so it is drawn anew whether it is watched or not. A `draw`
whose settings were all emptied is stored as an empty one. Where no form
derives, the dialog says why.

The `renderers` prop is the blocks' own, handed to them and read for the
`draw` schemas. `labels` names the form's two groups, "Content" and
"Appearance" by default. The parts are `root`, `blocks` (the blocks
component, whose own `pt` is laid over the editor's rows), per block
`row`, `bar`, `edit`, `remove`, and `insert`, `add`, `picker` and `offer`,
`dialog`, and `form`. The slots are, per block, `bar`, `handle`,
`cardLabel`, `editLabel`, and `removeLabel`, and `between` and
`insertLabel`, whose scope adds the `index` a block added there goes at; `footer` and `addLabel`;
`empty`; `offer`; `cancelLabel`, `saveLabel`, and `underivable`; and the
blocks' `pending` and `failed`. The editor relays the service's
`inserted`, `moved`, `removed`, `updated`, `fetched`, and `failed`.

The package sets no layout: each row of the blocks is a
`f-block-editor-row` whose first child is its `f-block-editor-bar`, a
`toolbar` named for the block, for a stylesheet to float over the row's
corner. A row carries the blocks' `data-block`, `data-type`, and
`data-status`, and `f-block-editor-dragging`, `f-block-editor-drop-before`,
and `f-block-editor-drop-after` while one is dragged. The insert button
of a row, a `f-block-editor-insert`, stands in a `f-block-editor-between`,
the row's last child, for a stylesheet to set in the gap under the row,
and the add button in a `f-block-editor-footer`.

`page.vue` renders a headless [`@zoobzio/pages`](../../services/pages/)
service: the draft of the page it has open, read through its kind and
laid out by the component the app pairs that kind with. It owns no state,
and relays the service's events as emits. The service's state container
must be reactive for the page to update.

```ts
import { reactive } from "vue";
import { PagesService, createPagesState } from "@zoobzio/pages";
import Page from "@zoobzio/vue/components/page.vue";

const state = reactive(createPagesState());
const service = new PagesService("site", { kind: "stack" }, state, {
  kinds: { stack, split },
  // tree, fetch, write, and the rest of the wiring
});
await service.open(id);
```

```vue
<Page
  :service="service"
  :layouts="{ stack: Stack, split: Split }"
  :adapters="adapters"
/>
```

A layout is the component of one kind. It is handed the page's `config`,
through the kind's schema, and its `regions`, the list of blocks under
each name the kind draws, and it places a region by rendering the slot of
the region's name. `PageLayoutProps<K>` and `PageLayoutSlots<K>`, in
`types/components/page`, are the two for the kind under a key.

```vue
<!-- split.vue -->
<template>
  <div :data-side="config.side">
    <main><slot name="main" /></main>
    <aside v-if="regions.aside.length"><slot name="aside" /></aside>
  </div>
</template>
```

The layouts of the kinds `@zoobzio/pages` ships are here: `page-stack.vue`
draws `stackKind`, and `page-split.vue` draws `splitKind`.

```ts
import PageSplit from "@zoobzio/vue/components/page-split.vue";
import PageStack from "@zoobzio/vue/components/page-stack.vue";

const layouts = { stack: PageStack, split: PageSplit };
```

Both stand in `page-frame.vue`, which places the two regions every
framed kind has: `header` before what the layout lays out, and `footer`
after it. Each is a region as any other, drawn through the slot of its
name, and is left out while it holds no block. The layout of a framed
kind of the app's own stands in it the same way:

```vue
<!-- trio.vue: the layout of frameKind({ regions: ["start", "main", "end"] }) -->
<template>
  <PageFrame :regions="regions">
    <template #header><slot name="header" /></template>
    <div class="trio">
      <slot name="start" />
      <slot name="main" />
      <slot name="end" />
    </div>
    <template #footer><slot name="footer" /></template>
  </PageFrame>
</template>
```

The frame is a `f-page-frame` carrying `data-header` and `data-footer`
while each region holds a block, with the two in a `f-page-frame-header`
and a `f-page-frame-footer`; its parts are `root`, `header`, and
`footer`. The stack adds `f-page-stack` to the frame and draws its
region in a `f-page-stack-main`. The split adds `f-page-split`, with
`data-side` as the config names it and `data-aside` while the narrower
region holds a block, and draws a `f-page-split-body` holding a
`f-page-split-main` and a `f-page-split-aside`, the last left out while
its region is empty; its parts are the frame's, `body`, `main`, and
`aside`. A layout is handed passthrough through the page's `layout`
part: `:pt="{ layout: () => ({ pt: { aside: { ... } } }) }"`. None of
them is styled: the columns are a stylesheet's to lay out.

Each region is a list the draft holds, and the draft is the one place it
is held. The page makes a blocks service per region, under the id
`page-<page id>-<region>`, over the `adapters` and a reactive container
of its own, and hands it the draft as the
[source](../../services/blocks/#the-list) of its list: the service reads
the list off the draft, and holds what was fetched for each block and no
more. As the draft changes each service is asked to refresh: a recast
keeps the services of the regions both kinds draw, a block new to a list
is fetched, and so is one whose payload changed. The services are made
per page, so two pages never share what was fetched. The blocks are
fetched as the page is set up, and before a server sends it. `blocks`
makes a region's service where the app holds what was fetched, such as
in a container a server's fetches are carried to the visitor in: it is
handed `{ id, name, scope, source, context }`, and hands the `source` on
to the service it makes.

`context` is the [context](../../services/blocks/#context) the page's
blocks are fetched in: what was captured of where the page is drawn, the
parameters of its address, say. Each region's service reads it as it
stands, so a block whose adapter reads what changed of it is fetched
again, and no other; a block that reads what the page was not given is
drawn as `failed`. A page drawn over containers another address of it
filled fetches those blocks again as it is set up. A `blocks` of the
app's own hands the seed's `context` to the service it makes.

```vue
<Page
  :service="site"
  :layouts="layouts"
  :adapters="adapters"
  :context="{ params: { id } }"
/>
```

A draft that cannot be drawn renders the `unread` slot, with
`unread: { stage, error }` in its context: the stage is `kind` or
`config`, as the service tells them, or `layout`, for a kind no layout
draws. The root is a `f-page` carrying `data-kind` and `data-status`
(`drawn`, `unread`, or `empty`, with no page open), and a region a
`f-page-region` carrying `data-region`.

The parts are `root`, `layout`, whose result is handed to the layout
over the config and the regions, and per region `region` and `blocks`,
the blocks component, another through `as`. The slots are `region`,
which replaces what a region is drawn with; the blocks' own `pending`
and `failed`; `unread`; and `empty`. The page relays every domain event
of the service. `usePage(service, blocks)` is the view model on its own:
the reading, the regions with their services, and `init`, which resolves
once every block has been fetched.

An edit made through a region's service, an `insert`, a `move`, a
`remove`, or an `update`, is an edit of the draft: the service writes
the list to its source, which is the pages service's `fill` under the
region's name, so the draft has drifted, and `save()` stores it. There
is no second copy to keep in step. A builder edits a region through the
region's own service, which the page serves on its context as
`regions[].service`, or through one of its own made over the same
`source`. A region's source is of one page: once another is open it
reads as empty and writes nothing.

`views.vue` renders a headless `@zoobzio/views` service: the saved views
of a table or a browser as a row of tabs, and the actions of the active
one in a menu beside them. The component owns one piece of state, the name
being typed in a dialog; everything else it renders from the service and
writes through it. It relays the service's `selected`, `saved`, `renamed`,
`removed`, `reverted`, and `failed` events as emits. The service's state
container must be reactive, and so must what its `read` action reads, for
the mark of an edited view to show.

```ts
import { reactive } from "vue";
import { ViewsService, createViewsState } from "@zoobzio/views";
import Views from "@zoobzio/vue/components/views.vue";

const views = new ViewsService(
  "orders",
  config,
  reactive(createViewsState(config)),
  {
    read: () => table.snapshot(),
    apply: (payload) => table.restore(payload),
  },
);
await views.init();
```

```vue
<Views :service="views" />
<Table :service="table" />
```

The tabs are the package's own `tabs.vue`, controlled by the service: a
tab selects its view, and stays where it was while the service holds the
selection. While the active view has drifted the root carries
`f-views-drifted` and its tab an empty `f-views-badge` for a stylesheet to
draw. The menu is `menu.vue` behind a `fab.vue`, and lists `save`,
`saveAs`, `rename`, `revert`, and `remove`, each disabled where the view
does not allow it or there is nothing to do: a view that is not the user's
own offers `saveAs` and, once edited, `revert`.

Two dialogs open from the service's state. The confirmation opens while
the service holds a `pending` intent and settles it: cancel, proceed, and,
for a held selection, save, with a name field where saving makes a new
view. It stays open when the save fails, as the service keeps the intent.
The naming dialog takes the name of a new view or a new name for the
active one.

The parts are `tabs`, `menu`, `trigger`, and, built per kind of intent
and per purpose, `confirm` and `naming`. The slots are `tabPrepend`,
`tabLabel`, `badge`, `trigger`, `actionPrepend`, `actionLabel`,
`actionAppend`, `nameLabel`, `cancelLabel`, `saveLabel`, and
`proceedLabel`.
