// The vue explorer with the layer's parts behind its own: the layer's
// TableSearch as its search, the layer's Menu for the sort options, the
// sync, and a file's and a folder's actions (so a column's or an action's
// `icon` draws), the layer's Tree as its tree, the layer's Checkbox for a
// node's, and NuxtLink under a `url` cell's `link`; the name of a file or
// a folder that leads somewhere is the Tree's link, a NuxtLink too. Its
// Fab slots draw the
// `sort`, `refresh` and `actions` icons, the sort trigger as the browser's
// does. A folder draws `expand` as its toggle and `folder` before its
// label, `folder-open` while it stands open; a bulk action draws its own
// `icon`. Its own text — the search's placeholder, the sort, refresh and
// actions labels, the empty states, the clear button — reads in the
// visitor's locale, and a date, number, currency, file size or boolean
// cell, a file's or a folder's, formats through the app's prosary service,
// a date or a datetime in the explorer's time zone.
import type { ExplorerCellContext } from "@zoobzio/vue/types/components/explorer";
import type { Service } from "@zoobzio/explorer";

import Core from "@zoobzio/vue/components/explorer.vue";

import NuxtLink from "#app/components/nuxt-link";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Checkbox from "./checkbox";
import Menu from "./menu";
import TableSearch from "./table-search";
import TextSearch from "./text-search";
import Tree from "./tree";
import { icon, iconOf, iconPart } from "./icon";
import { cellSlots } from "./cell";
import { syncLabel, syncMark } from "./sync";
import { text, textSlot } from "./text";

// The direction the files sort in, as its icon.
const direction = (explorer: Service<unknown>) =>
  explorer.sortDirection === "asc" ? "sort-asc" : "sort-desc";

export default wrap(Core, {
  pt: (pt) => ({
    ...pt,
    search: {
      as: TableSearch,
      placeholder: text("explorer.search"),
      ...pt?.search,
    },
    searchText: {
      as: TextSearch,
      placeholder: text("explorer.search"),
      ...pt?.searchText,
    },
    sortMenu: { as: Menu, ...pt?.sortMenu },
    sortTrigger: { label: text("explorer.sort"), ...pt?.sortTrigger },
    refresh: { label: text("explorer.refresh"), ...pt?.refresh },
    syncMenu: { as: Menu, ...pt?.syncMenu },
    tree: { as: Tree, ...pt?.tree },
    rowCheckbox: { as: Checkbox, ...pt?.rowCheckbox },
    actionsMenu: { as: Menu, ...pt?.actionsMenu },
    folderActionsMenu: { as: Menu, ...pt?.folderActionsMenu },
    actionsTrigger: {
      label: text("explorer.actions"),
      ...pt?.actionsTrigger,
    },
    link: (cell) => ({ as: NuxtLink, ...pt?.link?.(cell) }),
  }),
  slots: {
    ...cellSlots<ExplorerCellContext<unknown>>(({ explorer }) => explorer),
    sort: ({ explorer, settings }) =>
      iconPart(
        settings.sortTrigger,
        explorer.sortField === null ? "sort" : direction(explorer),
      ),
    sortPrepend: ({ item }) => iconOf(item.icon),
    sortAppend: ({ explorer, item }) =>
      explorer.sortField === item.key ? [icon(direction(explorer))] : [],
    refresh: ({ settings }) => iconPart(settings.refresh, "refresh"),
    syncLabel: ({ item }) => syncLabel(item),
    syncAppend: ({ explorer, item }) => syncMark(explorer.sync, item),
    actions: ({ settings }) => iconPart(settings.actionsTrigger, "actions"),
    nodeToggle: ({ node }) => (node.kind === "folder" ? [icon("expand")] : []),
    nodePrepend: ({ node, isExpanded }) =>
      node.kind === "folder"
        ? [icon(isExpanded ? "folder-open" : "folder")]
        : [],
    bulkActionPrepend: ({ action }) => iconOf(action.icon),
    bulkClear: () => textSlot("explorer.clear"),
    empty: ({ explorer }) =>
      textSlot(explorer.isFiltered ? "explorer.noMatches" : "explorer.empty"),
  },
});
