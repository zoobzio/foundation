// The vue gallery in the visitor's locale: its search, where the service
// is searchable, is the layer's TableSearch, under the visitor's
// placeholder; the menu of the columns it sorts by is the layer's Menu,
// behind the `sort` icon, or the direction's once the records sort; and
// its refresh draws the `refresh` icon under the visitor's label, the
// trigger of the layer's Menu where the gallery has a sync. The button
// that loads the next page and the text of a gallery with no record read
// in the visitor's locale too. What a card holds is the record's own,
// never a message, and its title a NuxtLink where the record leads
// somewhere.
import type { GalleryPassthrough } from "@zoobzio/vue/types/components/gallery";
import type { RecordData, Service } from "@zoobzio/gallery";

import Core from "@zoobzio/vue/components/gallery.vue";

import NuxtLink from "#app/components/nuxt-link";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Menu from "./menu";
import TableSearch from "./table-search";
import TextSearch from "./text-search";
import { syncLabel, syncMark } from "./sync";
import { icon, iconOf, iconPart } from "./icon";
import { text, textSlot } from "./text";

// The direction the records sort in, as its icon.
const direction = (gallery: Service<RecordData>) =>
  gallery.sortDirection === "asc" ? "sort-asc" : "sort-desc";

export default wrap(Core, {
  pt: (pt) =>
    layer<GalleryPassthrough<RecordData>>(pt, {
      search: { as: TableSearch, placeholder: text("gallery.search") },
      searchText: { as: TextSearch, placeholder: text("gallery.search") },
      sortMenu: { as: Menu },
      sortTrigger: { label: text("gallery.sort") },
      refresh: { label: text("gallery.refresh") },
      syncMenu: { as: Menu },
      more: { label: text("gallery.more") },
      link: () => ({ as: NuxtLink }),
    }),
  slots: {
    sort: ({ gallery, settings }) =>
      iconPart(
        settings.sortTrigger,
        gallery.sortField === null ? "sort" : direction(gallery),
      ),
    sortPrepend: ({ item }) => iconOf(item.icon),
    sortAppend: ({ gallery, item }) =>
      gallery.sortField === item.key ? [icon(direction(gallery))] : [],
    refresh: ({ settings }) => iconPart(settings.refresh, "refresh"),
    syncLabel: ({ item }) => syncLabel(item),
    syncAppend: ({ gallery, item }) => syncMark(gallery.sync, item),
    empty: () => textSlot("gallery.empty"),
  },
});
