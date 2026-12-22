# @zoobzio/icons

## 0.1.19

### Patch Changes

- [`aa9b68d`](https://github.com/zoobzio/foundation/commit/aa9b68d650d12489a1678174151c520da2c08bf2) Thanks [@zoobzio](https://github.com/zoobzio)! - The Nuxt layer's `BlockEditor` draws the edit and remove buttons of a block's bar as icons: `edit`, a pencil, and `delete`, a trash can, two new aliases of the icon contract. Each button keeps its label, in the visitor's locale, as its accessible name and its `title`. The `editLabel` and `removeLabel` slots still replace the content, and the `edit` and `remove` passthrough parts the name.

## 0.1.18

### Patch Changes

- [`e37c8f2`](https://github.com/zoobzio/foundation/commit/e37c8f2ce53e892591627e7159a5d5327d9aa98f) Thanks [@zoobzio](https://github.com/zoobzio)! - Annotations in the PDF viewer, over EmbedPDF's annotation plugin.

  `@zoobzio/pdf` gains the `annotations` feature, on unless turned off. The annotation tools are tools of the pointer (`use("highlight")`, `underline`, `strikeout`, `squiggly`, `ink`, `free-text`, `note`, `square`, `circle`, `line`, and EmbedPDF's others). The container gains `annotations`, the document's annotations in drawing order (key, page, kind, text, author, selected); `pick(key)` selects one and brings it into view, `note(key, text)` sets its text, `erase(key?)` deletes one or the ones selected, and `can.annotate()` says whether the document may be annotated. Annotations are written into the document, so `save()` carries them.

  `@zoobzio/vue`'s `pdf.vue` gains an `annotations` tool in its toolbar, which opens a panel at the far side of the pages from the outline, inside a `Transition` named `f-data-pdf-slide`: the annotation tools, then a row per annotation that picks it, holds its text, and deletes it. The pages draw EmbedPDF's `AnnotationLayer`; Delete and Backspace delete the selection, and Escape hands the pointer back. `usePdf` gains `annotated`, `annotate`, and `markers`, `utils/pdf` gains `pdfMarkers` and `pdfKind`, and `pdfTools` now takes `annotated` and `annotate` in its options.

  `@zoobzio/nuxt`'s `Pdf` wrapper draws the panel's tools as icons and reads its text in the visitor's locale, with `PDF_KIND_TEXT` for an annotation's kind. `@zoobzio/prose` gains the `pdf.*` messages of the panel, and `@zoobzio/icons` the aliases `annotate`, `circle`, `draw`, `highlight`, `line`, `note`, `square`, `squiggly`, and `text-box`.

- [`4cb1cca`](https://github.com/zoobzio/foundation/commit/4cb1cca126f2fb05b3afe825b59633439e7d4102) Thanks [@zoobzio](https://github.com/zoobzio)! - A PDF viewer, built on EmbedPDF.

  `@zoobzio/pdf` is a new headless service: one document over an EmbedPDF kernel and the engine the consumer lends (`localEngine()` of `@embedpdf/engine`, one for the app). Its config is a feature set (`selection`, `search`, `links`, `outline`, `print`, `save`), each on unless turned off. `load(source)` opens through the reader and resolves once the document shows, waits for its password, or failed, which `status` and `error` then say; `save()` gives the document through the writer; the `bytes` and `url` codecs come with it. `go`, `next`, `previous`, `scale`, `zoomIn`, `zoomOut`, `rotate`, and `use` walk the view, `find` and `hit` search it, and `contents`, `expand`, and `follow` read and walk the outline. The state container holds what a view reads (status, pages, page, zoom, mode, rotation, tool, search, outline), written only where the kernel's own state moved, and `can` mirrors the commands. It runs with no DOM, in Node as in a browser.

  `@zoobzio/vue` gains `pdf.vue`, `usePdf`, `definePdf`, and `utils/pdf` (`pdfTools`, `pdfGroups`, `pdfHost`, `pdfDownload`): a toolbar grouped as a viewer's is, a pager, a zoom readout, a search, the outline's panel, and the pages, drawn by `@embedpdf/vue` over the service's kernel, in a browser, once a document shows.

  `@zoobzio/nuxt` gains `createPdf`, `accessPdf`, the `pdf:loaded`, `pdf:failed`, and `pdf:closed` hooks, and the `Pdf` wrapper, whose tools are icons named in the visitor's locale. `@zoobzio/prose` gains the `pdf.*` messages, and `@zoobzio/icons` the aliases `download`, `fit-page`, `fit-width`, `outline`, `pan`, `pointer`, `print`, `rotate`, `zoom-in`, and `zoom-out`.

## 0.1.17

## 0.1.16

## 0.1.15

## 0.1.14

## 0.1.13

### Patch Changes

- [`c7d52a2`](https://github.com/zoobzio/foundation/commit/c7d52a25032c7ecaaccfdb443189d1cfd067c4c6) Thanks [@zoobzio](https://github.com/zoobzio)! - The editor takes links and images. `@zoobzio/editor` gains `images` in its config, on unless turned off: an inline image node holding a `src`, an `alt`, and a `title`, which `insert({ type: "image", attrs })` adds at the selection. It is inline, as an image is in HTML and in Markdown, so `<p>text <img> text</p>` and `![alt](src)` read and write back as they were. The editor stores the address and nothing else. `link(href)` sets the link over the selection, or over the whole link the caret is in, or, with the caret in plain text, inserts the `href` as the link's text; `link(null)` removes it; an `href` of a protocol the link extension refuses changes nothing. `attributes(name)` reads the attributes of a mark or node at the selection. A click on a link in the editor now places the caret and no longer follows the link.

  A document that held an `<img>` lost it on load; it is now kept, in `rich-text.vue` too. Turn `images` off to drop them as before.

  The Vue `editor.vue` and `rich-text.vue` add two tools, each a `prompt`, a new tool kind: the button opens a Popover over a form and the tool runs with what was typed. `link`, after the marks, asks for an address, opens on the address of the link at the selection, and offers to remove it. `image`, in a new `media` group before history, asks for an address and an alternative text, and over a selected image opens on its values and replaces them. `pt.prompt`, `pt.form`, `pt.field`, `pt.submit`, and `pt.clear` reach the parts; the `prompt` slot replaces the form of every prompt and `prompt-<key>` that of one tool alone (`prompt-image`, `prompt-link`), so an app's own image picker leaves the link's form as it is, and `fieldLabel`, `submitLabel`, and `clearLabel` fill the default form. A prompt's button carries `data-active` where its link or image is at the selection.

  The Nuxt layer draws the two tools as the `link` and `image` icons, `link` a new alias of the icon contract, and reads their labels and their prompts' in the visitor's locale, from the new `editor.link`, `editor.image`, `editor.url`, `editor.alt`, `editor.apply`, and `editor.remove` messages of the prose contract; `EDITOR_FIELD_TEXT` maps a prompt's fields to them.

## 0.1.12

### Patch Changes

- [`8e283b8`](https://github.com/zoobzio/foundation/commit/8e283b8f31e515e5a60b7f583ce91e58fa482208) Thanks [@zoobzio](https://github.com/zoobzio)! - The table pins columns. The service registers TanStack's column pinning: the container holds `columnPinning` (`{ start, end }`), `initialState.columnPinning` and a column's `enablePinning` are the table's own, the `pin` permission answers `column.getCanPin()`, and `snapshot()` and `restore()` carry the slice, as `TABLE_VIEW_SCHEMA` does with an empty default, so a view saved before it still reads. Breaking: `State` and `Snapshot` have a `columnPinning` member. The Vue table lays the columns out pinned to the start, unpinned, then pinned to the end, and marks a pinned column's cells with `f-data-table-pinned` and where they stick, for the stylesheet to make sticky; the actions column is always pinned to the end, and the select column to the start once a column is. Each header holds a pin menu (`pt.head.pinMenu`, `pt.head.pinTrigger`, the `pin` slot), and a drag moves a column within its region. The table's `min-width` counts `--f-data-table-start-inset` and `--f-data-table-end-inset`, the widths a stylesheet gives the select and actions columns, so the last column no longer gives its width up to them once the table scrolls. The Nuxt layer dresses the menu with the `pin`, `unpin`, `pin-start`, and `pin-end` icons and the `table.pin`, `table.pinStart`, `table.pinEnd`, and `table.unpin` messages. Its checkbox draws the new `indeterminate` icon in place of `check` while it is neither on nor off, as the select-all of a table or a browser is over some of its rows.

## 0.1.11

## 0.1.10

### Patch Changes

- [`74c7717`](https://github.com/zoobzio/foundation/commit/74c7717e676ed9f71486905aabfd9ea3288a6424) Thanks [@zoobzio](https://github.com/zoobzio)! - The browser searches and sorts from its toolbar, and its trail is the head of its listing. `@zoobzio/browser` holds a `query`, a `@zoobzio/query` machine over its filterable columns as the table's is: a column declares `filterable`, `operators`, `defaultOperator`, and `values`, the config `searchable` and `literals`, and the container gains the query's `entries` and `draft`. A change to the entries refetches the current folder and emits `filtered`; the fetch is handed `query` and `filters` beside `path`. A search belongs to the folder it was typed in, so `open` and `navigate` drop it in the one fetch the move makes: a fetch that matches within `path` searches the current folder. `sortableColumns`, `filterableColumns`, and `isFiltered` are new on the service.

  The vue `browser.vue` toolbar is now the search (the `search` part and slot, an autocomplete over the query), a sort menu over the sortable columns (the `sortMenu` and `sortTrigger` parts, the `sort`, `sortPrepend`, and `sortAppend` slots; the sorted item carries `data-current` and `data-direction`), and the refresh. The breadcrumb leaves the toolbar for a head on the table, the new `browser-head.vue` (`BrowserHead*` types, `f-data-browser-head`): the select-all checkbox, which the browser had no place for, then one cell with the trail and the listing's counts (`summary` slot, `f-data-browser-summary`), with `crumbPrepend` and `crumbAppend` around a crumb's label. It relays `filtered`.

  Breaking for a consumer of the view: the breadcrumb's passthrough moves from `pt.breadcrumb` to `pt.head.breadcrumb`, `BrowserCrumbItem` is declared in `types/components/browser-head`, the `breadcrumb` slot's scope is the head's context, and the `toolbar` slot no longer wraps the trail. The table and its head now stay over a settled empty folder, so the `empty` slot fills a cell of a `tbody.f-data-browser-empty` rather than replacing the table, and its default reads `No matches` under a search.

  The nuxt wrapper draws the search as the table's (`TableSearch`), `sort` on the sort trigger until the files sort by a column and `sort-asc` or `sort-desc` after, as on that column's menu item, and `folder-open` before the root crumb; `sort` and `folder-open` are new aliases of `@zoobzio/icons`. `createBrowser` relays `browser:filtered`, takes `entries` in `initial`, and labels the text literal from the contract. A browser column takes an `icon`, drawn in the search and the sort menu. New in the prose contract: `browser.search`, `browser.text`, `browser.sort`, `browser.summary`, and `browser.noMatches`.

- [`527018a`](https://github.com/zoobzio/foundation/commit/527018a3a82504898e0b06973b0d46243d7a250c) Thanks [@zoobzio](https://github.com/zoobzio)! - A form takes an `image` field. Its value is the stored image's URL, a newly picked `File`, or undefined once removed (`ImageField`, keyed to a payload property that accepts `File | string`), so an image saves with the rest of the form: the submit action uploads a `File`, keeps a string, and removes the image when the value is empty where the record held one. `accept` defaults to `image/*`. The vue form field renders it through the new `image-input.vue` (the `imageInput` control, slot and `pt` entry, the `f-data-form-image-input` class): a preview or a placeholder, a native file input, a `pick` label that opens it and a `remove` button, each a part with passthrough and a slot (`f-image-input-root`, `-preview`, `-placeholder`, `-input`, `-pick`, `-remove`). The component previews a picked file through an object URL it revokes when the model moves on or it unmounts, clears the native pick when the model stops being a file, and marks the native input `required` only while there is no image. `defineImageInput` and the `ImageInput*` types come with it. The icon contract gains `image` and `camera`. The nuxt layer wraps it with `image` in the placeholder (the new `placeholderContent` slot), `camera` before the pick label, `remove` before the remove label, and its labels in the visitor's locale (`imageInput.choose`, `imageInput.change`, `imageInput.remove`, new in the prose contract), and its form field renders the wrapped version.

## 0.1.9

## 0.1.8

### Patch Changes

- [`f8f59b3`](https://github.com/zoobzio/foundation/commit/f8f59b3ba0a43f5b305a058a9348c1d211d04e58) Thanks [@zoobzio](https://github.com/zoobzio)! - The editor's toolbar behaves as a rich text editor's. The service puts the selection at the start of a loaded document, as a fresh editor's is, rather than at the end where tiptap's replace left it, so a toolbar bound before the user interacts reflects the document's start; `insert` after `load` now inserts there. The service gains `can`, a dry run of each command by name (`can.toggle`, `can.block`, `can.wrap`, `can.list`, `can.insert`, `can.undo`, `can.redo`) that reads the revision and the active snapshot, so a reactive toolbar disables a tool as the selection moves. The vue editor renders its toolbar on reka's toolbar root, one tab stop with arrow-key focus between the controls and a separator between groups (the block type, marks, lists, blocks, history); the headings are one dropdown, the package's Menu over the paragraph and the heading levels, whose trigger names the block at the selection (`pt.block`, the `block`, `blockLabel`, `blockAppend`, and `blockItemLabel` slots, `blocks` and `block` on the context and from `useEditor`), and a menu item now takes HTML attributes through `pt.item`; each tool is a Fab part with the tool's label as its accessible name, a toggle reports `aria-pressed` and an action never does, a press keeps focus in the document, and a tool is disabled where its command would not apply. `EditorTool` carries `kind` and `group`; the context and `useEditor` carry `groups`; `pt.separator` and the `separator` slot are new. The nuxt layer's editor and rich text wrappers draw each tool's icon in place of its text, so the toolbar is icon-only, with the label in the visitor's locale as the button's `aria-label` and `title`, and read the block type dropdown in the visitor's locale with the `expand` icon after its text; the heading message reads `Heading {level}` and `editor.paragraph` is new. The layer's `nuxt.config` defines `navigator` for the server build as the runtime's own: Nuxt's default, `undefined`, crashed tiptap as the editor was constructed on the server in a production build. The layer also leaves `objectively` out of Vite's dev pre-bundle: Vite keys a pre-bundled dependency by its bare name, and `@untheme` and `@icon-sheets` pin older versions than the layer and `@zoobzio/vue` import, so in dev whichever version Vite met first was served to every importer and a page could fail on a missing export. A new `examples/nuxt` app renders the editor on one page with a mock stylesheet, run with `pnpm example:nuxt`.

## 0.1.7

## 0.1.6

## 0.1.5

## 0.1.4

## 0.1.3

## 0.1.2

## 0.1.1

## 0.1.0

## 0.0.15

## 0.0.14

### Patch Changes

- [`16696d8`](https://github.com/zoobzio/foundation/commit/16696d8c380ba97166cbfc1a0e29eac2eddfe4a2) Thanks [@zoobzio](https://github.com/zoobzio)! - The autocomplete has `inputPrepend` and `inputAppend` slots either side of its input and hint, within the group its content anchors to, as the command's filter does. The icon contract adds `magic` (`lucide:wand-sparkles`). In the nuxt layer, the table's search renders through the new `TableSearch`: the layer's Autocomplete with the `magic` icon before its input, the search key drawn as a `kbd` after it, and that key (`TABLE_SEARCH_KEY`, `/`) focusing the input from anywhere on the page the user is not already typing. The key is bound by `useFocusKey`, a composable over `@vueuse/core`'s `useMagicKeys` that focuses a target on a bare press of a key outside a field and cancels the press, leaving a press within a field or with a modifier held to its own handler; `@vueuse/core` is a new dependency of the layer. Both are on `#imports`.

## 0.0.13

## 0.0.12

## 0.0.11

### Patch Changes

- [`c7176a7`](https://github.com/zoobzio/foundation/commit/c7176a7de302090d2568733b6d3fb8b574fba48b) Thanks [@zoobzio](https://github.com/zoobzio)! - Icons. A new `@zoobzio/icons` package carries the foundation icon contract: the roles the components of `@zoobzio/vue` leave to their `*Icon` slots (`prev`, `next`, `close`, `search`, `sort-asc`, …), authored as an icon-sheets config and built by `@icon-sheets/kit` into a typed `Alias` union, a resolved contract, and sprites.

  The Nuxt layer loads `@icon-sheets/nuxt` with that contract as its default `iconSheets` option, so an app that extends the layer gets `<Icon name="…" />` and the sprite with no setup, and an app with its own icons package merges its contract over the foundation's by passing it the usual way. `#imports` carries `IconAlias`, the app's merged alias union.

  A part of `@zoobzio/vue` that renders one of the package's own components is typed `Rendered` (`RenderedIter` per item): the component's props plus `as`, the component rendered, which a recipe names and a consumer's `pt` swaps. The template renders such a part through the package's own `Primitive` component (`components/primitive.vue`): `as` names the component, the rest is its props, and the parent's slots are handed on whole, named ones included, where reka's `Primitive` forwards the default alone. It is a component of the package like any other, so a consumer may render through it too. The parts: the table's `search`, `refresh`, and `pagination`; the pagination's `first`, `prev`, `next`, `last`, and `size`; the row and file `rowCheckbox`, `actionsMenu`, and `actionsTrigger`; the folders' `actionsMenu` and `actionsTrigger`; the table head's `selectAllCheckbox`; the browser's `breadcrumb` and `refresh`; the command's `viewport` and `itemCheckbox`; the multi-select's `itemCheckbox`; the date filters' `popover`, `trigger`, `fieldCommand`, `operatorCommand`, `calendar`, and `rangeCalendar`; the facets', column manager's, and keywords' `trigger` and the command or inputs behind it; and a form field's eight control parts. The fielder's recipes are typed `FormFieldRecipes`, the manifest without `as`, which the field component adds. The popovers of the facets, column manager, and keywords stay direct renders, since they hold a template ref.

  `@zoobzio/vue` gains `wrap` (`utils/wrap`): a component with a `pt` layer and slot defaults, typed as the component itself, for a framework layer to stand in for the component with its own parts and defaults laid under the consumer's. The item types (`MenuItem`, `TabsOption`, `SegmentedControlOption`, `BreadcrumbItem`, `DirectoryItem`, `CommandOption`, `FacetItem`, and the action and crumb items over them) are interfaces now, so a layer may widen one by declaration merging; `TreeNode` stays an alias for reka's record bound. `useExplicit` is gone: it served the layer's former wrappers, which `wrap` replaces.

  The `*Icon` slots are gone from every component of `@zoobzio/vue` (`triggerIcon`, `itemIcon`, `prevIcon`, `nextIcon`, `closeIcon`, `sortIcon`, `refreshIcon`, and the rest, 48 in all). In their place each site has a `prepend` and an `append` slot around the content, with the scope the icon slot had: `itemPrepend`/`itemAppend` (menu, command, directory, segmented control, breadcrumb, tree, autocomplete), `triggerPrepend`/`triggerAppend` (select, multi-select, tabs, accordion, the pickers), `prevPrepend`/`prevAppend` and `nextPrepend`/`nextAppend` (calendars and pickers), `closePrepend`/`closeAppend` (toast), `itemDeletePrepend`/`itemDeleteAppend` (tags input), `itemRemovePrepend`/`itemRemoveAppend` (file input), `backToTopPrepend`/`backToTopAppend` (scroller), `toolPrepend`/`toolAppend` (editor), `headerPrepend`/`headerAppend` and `dragPrepend`/`dragAppend` (table head), `bulkActionPrepend`/`bulkActionAppend` (bulk actions), `actionPrepend`/`actionAppend` (table rows, browser files), and `folderPrepend`/`folderAppend` and `folderActionPrepend`/`folderActionAppend` (browser folders). A site that showed placeholder text under its icon slot (the pickers' "Calendar", "Previous", and "Next", the toast's "Close", the tag and file "Remove") keeps the text between the pair. The checkbox's own `icon` slot stays.

  The Fab is one item, so it has one default slot in place of its label text, and no `icon`, `prepend`, or `append`. A component that renders a Fab as a part has one slot that replaces the part, with the part's `settings` in scope: the table's and browser's `refresh`, a table row's and a browser file's `actions`, a browser folder's `folderActions`, the column manager's `columns`, and the pagination's `first`, `prev`, `next`, and `last`; the facets', keywords', and date filters' `trigger` already replaced theirs. The pairs those sites forwarded into the Fab are gone.

  The action shapes of `@zoobzio/table` and `@zoobzio/browser` (`RowAction`, `FileAction`, `FolderAction`, and the two `BulkAction`s) extend their `ActionDescriptor`, so a field added to the descriptor by declaration merging reaches the service's live actions and the menu items built from them. The Nuxt layer widens both descriptors with an optional `icon: IconAlias`, as it does `MenuItem`. `EditorTool` is an interface for the same reason.

  The contract of `@zoobzio/icons` grows to forty aliases: `filter` and `keywords` for the facets' and keywords' triggers, `remove` for a tag's or file's remove button, and the editor's tools (`bold`, `italic`, `underline`, `strike`, `code`, `heading`, `bullet-list`, `ordered-list`, `blockquote`, `code-block`, `rule`, `undo`, `redo`). The Nuxt layer now wraps thirty components (`WRAPPED`), and every icon site draws its alias by default: the accordion, select, and multi select draw `expand`, the calendars and pickers `prev`, `next`, and `calendar`, the command `search`, the tags input and file input `remove`, the toast `close`, the scroller `top`, the checkbox `check`, the editor and rich text their tools' icons (`EDITOR_TOOL_ICONS`, `toolIcon`), the tree `expand` as a branch's toggle, and the table and browser `refresh`, `columns`, `actions`, `drag`, `sort-asc`/`sort-desc`, `folder`, and the pagination's four. A slot that replaces a Fab renders the part with the icon as its content, so the label stays the `aria-label`. An item draws its own `icon`: the layer widens `Option` (so every option type), `BreadcrumbItem`, `DirectoryItem`, and `FacetItem` beside `MenuItem`, and `createTable`'s and `createBrowser`'s actions carry one through their descriptors. Where a vue component renders another as a part, the wrapper lays the layer's wrapped component under the part's `as`: the table's pagination, column manager command, and checkboxes; the browser's checkboxes; the form's fields and a field's controls; and the facets', keywords', and date filters' popover contents.

  The form renders its fields through a `field` part (`RenderedIter<Field<T>, FormFieldProps<T>>`), so a layer's `pt.field` swaps the field component. `useForward` gains a part form for it: an entry with no `component` takes the component from its getter's `as`, as a `Rendered` recipe carries it. `Surface` (behind `wrap`'s option types) reads a generic SFC's props and slots from its call signature's parameters rather than its render result, which a self-referential bound (the tree's) left uninferrable. `useScroller` reads reka's exposed `viewportElement` where the viewport component has one, since a fragment-rooted viewport's `$el` is its anchor, not the scrolling element; the scroller's back-to-top control now appears on scroll.

  The Nuxt layer's wrappers are each one `wrap` call, so the nine link wrappers are a `pt` line each. The table's and browser's wrappers name the layer's `Menu` for row, file, and folder actions and the layer's `Breadcrumb` for the browser's trail through those parts' `as`. The menu is the first component to draw icons: the layer widens `MenuItem` with an optional `icon: IconAlias` in its `app.d.ts`, and the menu wrapper fills `itemPrepend` with that icon by default; a consumer's own `itemPrepend` slot still wins.
