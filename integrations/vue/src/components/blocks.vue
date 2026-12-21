<script lang="ts">
import type {
  BlockRenderers,
  BlocksContext,
  BlocksEmits,
  BlocksPassthrough,
  BlocksProps,
  BlocksSlots,
} from "../types/components/blocks";

import BlockBrowser from "./block-browser.vue";
import BlockCalendar from "./block-calendar.vue";
import BlockCards from "./block-cards.vue";
import BlockEmbed from "./block-embed.vue";
import BlockExplorer from "./block-explorer.vue";
import BlockHero from "./block-hero.vue";
import BlockList from "./block-list.vue";
import BlockProse from "./block-prose.vue";
import BlockTable from "./block-table.vue";
import BlockTimeline from "./block-timeline.vue";

import { useTemplateRef } from "vue";
import { useBlocks } from "../composables/blocks";
import { useContext } from "../composables/context";
import { useServiceEmits } from "../composables/events";
import { usePassthrough } from "../composables/passthrough";
import {
  BLOCK_BROWSER_DRAW_SCHEMA,
  BLOCK_CALENDAR_DRAW_SCHEMA,
  BLOCK_CARDS_DRAW_SCHEMA,
  BLOCK_EMBED_DRAW_SCHEMA,
  BLOCK_EXPLORER_DRAW_SCHEMA,
  BLOCK_HERO_DRAW_SCHEMA,
  BLOCK_LIST_DRAW_SCHEMA,
  BLOCK_PROSE_DRAW_SCHEMA,
  BLOCK_TABLE_DRAW_SCHEMA,
  BLOCK_TIMELINE_DRAW_SCHEMA,
  BLOCKS_EVENTS,
} from "../constants/blocks";
import { blockProps, blockRenderers } from "../utils/blocks";

/** The package's own renderers, under the keys its adapters name. */
const CATALOGUE: BlockRenderers = {
  prose: { component: BlockProse, draw: BLOCK_PROSE_DRAW_SCHEMA },
  hero: { component: BlockHero, draw: BLOCK_HERO_DRAW_SCHEMA },
  cards: { component: BlockCards, draw: BLOCK_CARDS_DRAW_SCHEMA },
  list: { component: BlockList, draw: BLOCK_LIST_DRAW_SCHEMA },
  embed: { component: BlockEmbed, draw: BLOCK_EMBED_DRAW_SCHEMA },
  calendar: { component: BlockCalendar, draw: BLOCK_CALENDAR_DRAW_SCHEMA },
  timeline: { component: BlockTimeline, draw: BLOCK_TIMELINE_DRAW_SCHEMA },
  table: { component: BlockTable, draw: BLOCK_TABLE_DRAW_SCHEMA },
  explorer: { component: BlockExplorer, draw: BLOCK_EXPLORER_DRAW_SCHEMA },
  browser: { component: BlockBrowser, draw: BLOCK_BROWSER_DRAW_SCHEMA },
};
</script>

<script setup lang="ts">
const { service, renderers, editing, pt } = defineProps<BlocksProps>();

const emit = defineEmits<BlocksEmits>();

useServiceEmits(service, BLOCKS_EVENTS, emit);

const el = useTemplateRef<HTMLDivElement>("el");

const { items } = useBlocks(service, () =>
  blockRenderers(CATALOGUE, renderers),
);

const settings = usePassthrough<BlocksPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    block: () => ({}),
    renderer: () => ({}),
  },
}));

const ctx = useContext<BlocksContext>("blocks", () => ({
  blocks: service,
  items: items.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlocksSlots>();
</script>

<template>
  <div
    ref="el"
    class="f-group f-blocks"
    :data-loading="service.loading || undefined"
    :data-editing="editing || undefined"
    v-bind="settings.root"
  >
    <div
      v-for="block in items"
      :key="block.id"
      class="f-group f-blocks-block"
      :data-block="block.id"
      :data-type="block.type"
      :data-renderer="block.renderer ?? undefined"
      :data-status="block.status"
      v-bind="settings.block(block)"
    >
      <slot name="blockPrepend" v-bind="{ ...ctx, block }" />
      <slot name="block" v-bind="{ ...ctx, block }">
        <component
          :is="block.component"
          v-if="block.drawn && block.component"
          v-bind="{ ...blockProps(block.props), ...settings.renderer(block) }"
          :draw="block.draw"
        />
        <slot
          v-else-if="block.status === 'failed' || !block.component"
          name="failed"
          v-bind="{ ...ctx, block }"
        />
        <slot v-else name="pending" v-bind="{ ...ctx, block }" />
      </slot>
      <slot name="blockAppend" v-bind="{ ...ctx, block }" />
    </div>
    <slot v-if="!items.length" name="empty" v-bind="ctx" />
  </div>
</template>
