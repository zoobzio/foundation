<script lang="ts">
import type {
  GalleryContext,
  GalleryEmits,
  GalleryPassthrough,
  GalleryProps,
  GallerySlots,
} from "../types/components/gallery";
import type { RecordData } from "@zoobzio/gallery";

import Autocomplete from "./autocomplete.vue";
import TextSearch from "./text-search.vue";
import Fab from "./fab.vue";
import Menu from "./menu.vue";
import Primitive from "./primitive.vue";

import { Primitive as RekaPrimitive } from "reka-ui";

import { computed, useTemplateRef } from "vue";
import { useServiceEmits } from "../composables/events";
import { useGallery } from "../composables/gallery";
import { useRefs } from "../composables/ref";
import { usePassthrough } from "../composables/passthrough";
import { isSearchShown } from "../utils/text-search";
import { useContext } from "../composables/context";
import { useSync } from "../composables/sync";
import { gallerySortItems } from "../utils/gallery";
import { isSyncCurrent, selectSync, syncGroups } from "../utils/sync";
import {
  GALLERY_EMPTY_TEXT,
  GALLERY_EVENTS,
  GALLERY_MORE_LABEL,
  GALLERY_REFRESH_LABEL,
  GALLERY_SEARCH_PLACEHOLDER,
  GALLERY_SORT_LABEL,
} from "../constants/gallery";
</script>

<script setup lang="ts" generic="T extends RecordData">
const {
  service,
  card,
  searchMode = "query",
  pt,
} = defineProps<GalleryProps<T>>();

const emit = defineEmits<GalleryEmits<T>>();

useServiceEmits(service, GALLERY_EVENTS, emit);

// The records are kept alive while the gallery is on screen.
useSync(() => service.sync);

const el = useTemplateRef<HTMLDivElement>("el");

const { loading, appending, initialized, more, sortableColumns } =
  useRefs(service);

const { items } = useGallery(service, () => card);

// Whether the search is drawn: in the mode it is asked for, where the
// query takes what that mode writes.
const searching = computed(() =>
  isSearchShown(service.query, service.searchable, searchMode),
);

const settings = usePassthrough<GalleryPassthrough<T>>(() => ({
  pt,
  recipes: {
    search: {
      as: Autocomplete,
      service: service.query,
      placeholder: GALLERY_SEARCH_PLACEHOLDER,
    },
    // The plain input the search is where its mode is `text`.
    searchText: {
      as: TextSearch,
      service: service.query,
      placeholder: GALLERY_SEARCH_PLACEHOLDER,
    },
    sortMenu: {
      as: Menu,
      groups: [{ key: "sort", items: gallerySortItems(service) }],
      align: "end",
      // The item the records sort by is marked, with its direction.
      pt: {
        item: (item) => ({
          "data-current": service.sortField === item.key ? "" : undefined,
          "data-direction":
            service.sortField === item.key ? service.sortDirection : undefined,
        }),
      },
      onSelect: (item) => service.sortBy(item.key),
    },
    sortTrigger: { as: Fab, label: GALLERY_SORT_LABEL },
    // With a sync the button is the trigger of the sync menu, which
    // refreshes at once from its first item.
    refresh: {
      as: Fab,
      label: GALLERY_REFRESH_LABEL,
      ...(!service.sync && { onClick: () => service.fetch() }),
    },
    syncMenu: {
      as: Menu,
      groups: service.sync ? syncGroups(service.sync) : [],
      align: "end",
      // The item of the interval the sync is on is marked.
      pt: {
        item: (item) => ({
          "data-current": isSyncCurrent(service.sync, item) ? "" : undefined,
        }),
      },
      onSelect: (item) => {
        if (service.sync) selectSync(service.sync, item, () => service.fetch());
      },
    },
    items: {},
    item: () => ({}),
    card: () => ({}),
    media: (item) => ({ src: item.media?.src, alt: item.media?.alt }),
    link: (item) => ({ as: "a", href: item.link }),
    more: {
      as: Fab,
      class: "f-data-gallery-more",
      label: GALLERY_MORE_LABEL,
      type: "button",
      disabled: appending.value,
      onClick: () => service.loadMore(),
    },
  },
}));

const ctx = useContext<GalleryContext<T>>("gallery", () => ({
  gallery: service,
  items: items.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
const slots = defineSlots<GallerySlots<T>>();
</script>

<template>
  <div
    ref="el"
    class="f-group f-data-gallery"
    :data-loading="loading || undefined"
    :data-appending="appending || undefined"
    :data-live="service.sync?.active || undefined"
    :data-syncing="service.sync?.syncing || undefined"
  >
    <slot name="controls" v-bind="ctx">
      <div class="f-group f-data-gallery-controls">
        <slot v-if="searching" name="search" v-bind="ctx">
          <Primitive
            v-if="searchMode === 'text'"
            v-bind="settings.searchText"
            class="f-data-gallery-search"
          />
          <Primitive
            v-else
            v-bind="settings.search"
            class="f-data-gallery-search"
          />
        </slot>
        <Primitive v-if="sortableColumns.length" v-bind="settings.sortMenu">
          <slot name="sort" v-bind="ctx">
            <Primitive v-bind="settings.sortTrigger" />
          </slot>
          <template v-if="slots.sortPrepend" #itemPrepend="{ item }">
            <slot name="sortPrepend" v-bind="{ ...ctx, item }" />
          </template>
          <template v-if="slots.sortAppend" #itemAppend="{ item }">
            <slot name="sortAppend" v-bind="{ ...ctx, item }" />
          </template>
        </Primitive>
        <template v-if="service.refreshable">
          <Primitive v-if="service.sync" v-bind="settings.syncMenu">
            <slot name="refresh" v-bind="ctx">
              <Primitive v-bind="settings.refresh" />
            </slot>
            <template v-if="slots.syncPrepend" #itemPrepend="{ item }">
              <slot name="syncPrepend" v-bind="{ ...ctx, item }" />
            </template>
            <template v-if="slots.syncLabel" #itemLabel="{ item }">
              <slot name="syncLabel" v-bind="{ ...ctx, item }" />
            </template>
            <template v-if="slots.syncAppend" #itemAppend="{ item }">
              <slot name="syncAppend" v-bind="{ ...ctx, item }" />
            </template>
          </Primitive>
          <slot v-else name="refresh" v-bind="ctx">
            <Primitive v-bind="settings.refresh" />
          </slot>
        </template>
      </div>
    </slot>

    <div class="f-group f-data-gallery-body">
      <ul
        v-if="items.length"
        class="f-ul f-data-gallery-items"
        v-bind="settings.items"
      >
        <li
          v-for="item in items"
          :key="item.key"
          class="f-li f-data-gallery-item"
          :data-lead="item.lead || undefined"
          v-bind="settings.item(item)"
        >
          <slot name="card" v-bind="{ ...ctx, item }">
            <article
              class="f-article f-data-gallery-card"
              :data-key="item.key"
              :data-lead="item.lead || undefined"
              v-bind="settings.card(item)"
            >
              <slot name="cardPrepend" v-bind="{ ...ctx, item }" />
              <slot name="media" v-bind="{ ...ctx, item }">
                <img
                  v-if="item.media"
                  class="f-img f-data-gallery-card-media"
                  v-bind="settings.media(item)"
                />
              </slot>
              <slot name="eyebrow" v-bind="{ ...ctx, item }">
                <p v-if="item.eyebrow" class="f-p f-data-gallery-card-eyebrow">
                  {{ item.eyebrow }}
                </p>
              </slot>
              <slot name="title" v-bind="{ ...ctx, item }">
                <h3 v-if="item.title" class="f-h3 f-data-gallery-card-title">
                  <RekaPrimitive
                    v-if="item.link"
                    class="f-anchor"
                    v-bind="settings.link(item)"
                  >
                    {{ item.title }}
                  </RekaPrimitive>
                  <template v-else>{{ item.title }}</template>
                </h3>
              </slot>
              <slot name="subtitle" v-bind="{ ...ctx, item }">
                <p
                  v-if="item.subtitle"
                  class="f-p f-data-gallery-card-subtitle"
                >
                  {{ item.subtitle }}
                </p>
              </slot>
              <slot name="body" v-bind="{ ...ctx, item }">
                <p v-if="item.body" class="f-p f-data-gallery-card-body">
                  {{ item.body }}
                </p>
              </slot>
              <slot name="footer" v-bind="{ ...ctx, item }">
                <p v-if="item.footer" class="f-p f-data-gallery-card-footer">
                  {{ item.footer }}
                </p>
              </slot>
              <slot name="cardAppend" v-bind="{ ...ctx, item }" />
            </article>
          </slot>
        </li>
      </ul>

      <p v-else-if="initialized" class="f-p f-data-gallery-empty">
        <slot name="empty" v-bind="ctx">
          <span class="f-span">{{ GALLERY_EMPTY_TEXT }}</span>
        </slot>
      </p>

      <slot v-if="more" name="more" v-bind="ctx">
        <Primitive v-bind="settings.more" />
      </slot>
    </div>
  </div>
</template>
