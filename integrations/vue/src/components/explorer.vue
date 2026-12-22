<script lang="ts">
import type {
  ExplorerContext,
  ExplorerEmits,
  ExplorerNodeScope,
  ExplorerPassthrough,
  ExplorerProps,
  ExplorerSlots,
} from "../types/components/explorer";
import type { ExplorerNode } from "@zoobzio/explorer";
import type { FlattenedItem } from "reka-ui";

import Autocomplete from "./autocomplete.vue";
import TextSearch from "./text-search.vue";
import Checkbox from "./checkbox.vue";
import Fab from "./fab.vue";
import Menu from "./menu.vue";
import Tree from "./tree.vue";

import Primitive from "./primitive.vue";

import { Primitive as RekaPrimitive } from "reka-ui";

import { computed, useTemplateRef } from "vue";
import { useServiceEmits } from "../composables/events";
import { useRefs } from "../composables/ref";
import { usePassthrough } from "../composables/passthrough";
import { isSearchShown } from "../utils/text-search";
import { useContext } from "../composables/context";
import { useSync } from "../composables/sync";
import { cell } from "../utils/format";
import {
  cellColumns,
  explorerSortItems,
  isNodeSelected,
  nodeValue,
  runNodeAction,
  toggleNode,
} from "../utils/explorer";
import { isSyncCurrent, selectSync, syncGroups } from "../utils/sync";
import {
  EXPLORER_ACTIONS_LABEL,
  EXPLORER_CLEAR_SELECTION_LABEL,
  EXPLORER_EMPTY_TEXT,
  EXPLORER_EVENTS,
  EXPLORER_NO_MATCHES_TEXT,
  EXPLORER_REFRESH_LABEL,
  EXPLORER_SEARCH_PLACEHOLDER,
  EXPLORER_SORT_LABEL,
} from "../constants/explorer";
</script>

<script setup lang="ts" generic="T">
const { service, searchMode = "query", pt } = defineProps<ExplorerProps<T>>();

const emit = defineEmits<ExplorerEmits<T>>();

useServiceEmits(service, EXPLORER_EVENTS, emit);

// The tree is kept alive while the explorer is on screen.
useSync(() => service.sync);

const el = useTemplateRef<HTMLDivElement>("el");

const {
  nodes,
  expanded,
  actions,
  folderActions,
  bulkActions,
  selectionCount,
  hasSelection,
  hasActions,
  hasFolderActions,
  isSelectable,
  isEmpty,
  isFiltered,
  sortableColumns,
} = useRefs(service);

const columns = computed(() => cellColumns(service));

// Whether the search is drawn: in the mode it is asked for, where the
// query takes what that mode writes.
const searching = computed(() =>
  isSearchShown(service.query, service.searchable, searchMode),
);

const settings = usePassthrough<ExplorerPassthrough<T>>(() => ({
  pt,
  recipes: {
    search: {
      as: Autocomplete,
      service: service.query,
      placeholder: EXPLORER_SEARCH_PLACEHOLDER,
    },
    // The plain input the search is where its mode is `text`.
    searchText: {
      as: TextSearch,
      service: service.query,
      placeholder: EXPLORER_SEARCH_PLACEHOLDER,
    },
    sortMenu: {
      as: Menu,
      groups: [{ key: "sort", items: explorerSortItems(service) }],
      align: "end",
      // The item the files sort by is marked, with its direction.
      pt: {
        item: (item) => ({
          "data-current": service.sortField === item.key ? "" : undefined,
          "data-direction":
            service.sortField === item.key ? service.sortDirection : undefined,
        }),
      },
      onSelect: (item) => service.sortBy(item.key),
    },
    sortTrigger: { as: Fab, label: EXPLORER_SORT_LABEL },
    // With a sync the button is the trigger of the sync menu, which
    // refreshes at once from its first item.
    refresh: {
      as: Fab,
      label: EXPLORER_REFRESH_LABEL,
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
    // The service holds what stands open: the tree is told, and its
    // toggles go to the service, which fetches the branch a folder opens.
    tree: {
      as: Tree,
      items: nodes.value,
      expanded: expanded.value,
      pt: {
        item: (flat) => ({
          "data-kind": flat.value.kind,
          "data-pending": service.isPending(flat.value.key) ? "" : undefined,
          "data-checked": isNodeSelected(service, flat.value) ? "" : undefined,
        }),
      },
      onToggle: (node, open) => {
        if (open) void service.expand(node.key);
        else service.collapse(node.key);
      },
      onSelect: (node) => emit("select", node),
    },
    rowCheckbox: { as: Checkbox },
    actionsMenu: {
      as: Menu,
      groups: [{ key: "actions", items: actions.value }],
      align: "end",
    },
    folderActionsMenu: {
      as: Menu,
      groups: [{ key: "folder-actions", items: folderActions.value }],
      align: "end",
    },
    actionsTrigger: { as: Fab, label: EXPLORER_ACTIONS_LABEL },
    link: ({ value }) => ({
      as: "a",
      href: String(value),
      target: "_blank",
      rel: "noopener",
    }),
  },
}));

const ctx = useContext<ExplorerContext<T>>("explorer", () => ({
  explorer: service,
  el: el.value,
  settings: settings.value,
}));

/** What a node's slots receive beside the context. */
const scope = (
  flat: FlattenedItem<ExplorerNode<T>>,
  isExpanded: boolean,
): ExplorerNodeScope<T> => ({
  node: flat.value,
  level: flat.level,
  isExpanded,
  isPending: service.isPending(flat.value.key),
  isSelected: isNodeSelected(service, flat.value),
});

/** Whether a node has an actions menu: its kind declares an action. */
const acts = (node: ExplorerNode<T>): boolean =>
  node.kind === "file" ? hasActions.value : hasFolderActions.value;

defineExpose({ ctx });

const slots = defineSlots<ExplorerSlots<T>>();
</script>

<template>
  <div
    ref="el"
    class="f-group f-explorer"
    :class="{
      'f-explorer-loading': service.loading,
      'f-explorer-live': service.sync?.active,
      'f-explorer-syncing': service.sync?.syncing,
    }"
  >
    <slot name="toolbar" v-bind="ctx">
      <div class="f-group f-explorer-toolbar">
        <slot v-if="searching" name="search" v-bind="ctx">
          <Primitive
            v-if="searchMode === 'text'"
            v-bind="settings.searchText"
            class="f-explorer-search"
          />
          <Primitive
            v-else
            v-bind="settings.search"
            class="f-explorer-search"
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

    <div v-if="hasSelection" class="f-group f-explorer-bulk-actions">
      <span class="f-span f-explorer-bulk-actions-count">
        {{ selectionCount }} selected
      </span>
      <button
        v-for="bulk in bulkActions"
        :key="bulk.key"
        type="button"
        class="f-button f-explorer-bulk-action"
        @click="service.runBulkAction(bulk.key)"
      >
        <slot name="bulkActionPrepend" v-bind="{ ...ctx, action: bulk }" />
        {{ bulk.label }}
        <slot name="bulkActionAppend" v-bind="{ ...ctx, action: bulk }" />
      </button>
      <button
        type="button"
        class="f-button f-explorer-bulk-action-clear"
        @click="service.clearSelection()"
      >
        <slot name="bulkClear" v-bind="ctx">{{
          EXPLORER_CLEAR_SELECTION_LABEL
        }}</slot>
      </button>
    </div>

    <div v-if="isEmpty" class="f-explorer-empty">
      <slot name="empty" v-bind="ctx">
        {{ isFiltered ? EXPLORER_NO_MATCHES_TEXT : EXPLORER_EMPTY_TEXT }}
      </slot>
    </div>
    <Primitive v-else v-bind="settings.tree" class="f-explorer-tree">
      <template #itemToggle="{ item, isExpanded }">
        <slot
          name="nodeToggle"
          v-bind="{ ...ctx, ...scope(item, isExpanded) }"
        />
      </template>
      <template #itemPrepend="{ item, isExpanded }">
        <!-- A click on the checkbox selects the node, and neither opens
             nor activates it: it stops short of the row. -->
        <span
          v-if="isSelectable"
          class="f-explorer-node-select"
          @click.stop
          @keydown.stop
        >
          <Primitive
            v-bind="settings.rowCheckbox"
            :model-value="isNodeSelected(service, item.value)"
            @update:model-value="toggleNode(service, item.value)"
          />
        </span>
        <slot
          name="nodePrepend"
          v-bind="{ ...ctx, ...scope(item, isExpanded) }"
        />
      </template>
      <template #itemText="{ item, isExpanded }">
        <slot name="nodeText" v-bind="{ ...ctx, ...scope(item, isExpanded) }">
          {{ item.value.label }}
        </slot>
      </template>
      <template #itemAppend="{ item, isExpanded }">
        <span
          v-if="item.value.kind === 'folder' && item.value.folder.count != null"
          class="f-caption f-explorer-node-count"
        >
          {{ item.value.folder.count }}
        </span>
        <span
          v-for="col in columns"
          :key="String(col.key)"
          class="f-explorer-cell"
          :data-column="String(col.key)"
          :data-align="col.align"
        >
          <!-- 1. cell:<key> overrides one column -->
          <slot
            v-if="slots[`cell:${String(col.key)}`]"
            :name="`cell:${String(col.key)}`"
            v-bind="{
              ...ctx,
              ...scope(item, isExpanded),
              column: col,
              value: nodeValue(item.value, col),
            }"
          />
          <!-- 2. cell:<type> overrides all columns of a type -->
          <slot
            v-else-if="col.type && slots[`cell:${col.type}`]"
            :name="`cell:${col.type}`"
            v-bind="{
              ...ctx,
              ...scope(item, isExpanded),
              column: col,
              value: nodeValue(item.value, col),
            }"
          />
          <!-- 3. cell overrides all cells; 4. the value by its type, and
               nothing where the node carries none -->
          <slot
            v-else
            name="cell"
            v-bind="{
              ...ctx,
              ...scope(item, isExpanded),
              column: col,
              value: nodeValue(item.value, col),
            }"
          >
            <template v-if="nodeValue(item.value, col) != null">
              <RekaPrimitive
                v-if="col.type === 'url'"
                class="f-anchor"
                v-bind="
                  settings.link({
                    node: item.value,
                    column: col,
                    value: nodeValue(item.value, col),
                  })
                "
                @click.stop
              >
                {{ nodeValue(item.value, col) }}
              </RekaPrimitive>
              <img
                v-else-if="col.type === 'image'"
                class="f-img"
                :src="String(nodeValue(item.value, col))"
                :alt="col.label"
              />
              <span v-else class="f-span">
                {{
                  cell(
                    nodeValue(item.value, col),
                    col.type,
                    service.locale,
                    service.currency,
                    service.timeZone,
                  )
                }}
              </span>
            </template>
          </slot>
        </span>
        <span
          v-if="acts(item.value)"
          class="f-explorer-node-actions"
          @click.stop
          @keydown.stop
        >
          <Primitive
            v-bind="
              item.value.kind === 'file'
                ? settings.actionsMenu
                : settings.folderActionsMenu
            "
            @select="runNodeAction(service, item.value, $event.key)"
          >
            <slot
              name="actions"
              v-bind="{ ...ctx, ...scope(item, isExpanded) }"
            >
              <Primitive v-bind="settings.actionsTrigger" />
            </slot>
            <template v-if="slots.actionPrepend" #itemPrepend="menu">
              <slot
                name="actionPrepend"
                v-bind="{
                  ...ctx,
                  ...scope(item, isExpanded),
                  item: menu.item,
                }"
              />
            </template>
            <template v-if="slots.actionAppend" #itemAppend="menu">
              <slot
                name="actionAppend"
                v-bind="{
                  ...ctx,
                  ...scope(item, isExpanded),
                  item: menu.item,
                }"
              />
            </template>
          </Primitive>
        </span>
        <slot
          name="nodeAppend"
          v-bind="{ ...ctx, ...scope(item, isExpanded) }"
        />
      </template>
    </Primitive>
  </div>
</template>
