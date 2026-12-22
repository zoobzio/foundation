<script lang="ts">
import type {
  BlockRenderers,
  BlockView,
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
import BlockGallery from "./block-gallery.vue";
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
import { BLOCK_DRAW_SCHEMAS, BLOCKS_EVENTS } from "../constants/blocks";
import { blockProps, blockRenderers } from "../utils/blocks";

/**
 * The package's own renderers, under the keys its adapters name: each
 * component, over the schema of its `draw`.
 */
const CATALOGUE: BlockRenderers = blockRenderers(BLOCK_DRAW_SCHEMAS, {
  prose: { component: BlockProse, editable: true },
  hero: { component: BlockHero, editable: true },
  cards: { component: BlockCards, editable: true },
  list: { component: BlockList, editable: true },
  embed: { component: BlockEmbed, editable: true },
  calendar: { component: BlockCalendar },
  timeline: { component: BlockTimeline },
  table: { component: BlockTable },
  gallery: { component: BlockGallery },
  explorer: { component: BlockExplorer },
  browser: { component: BlockBrowser },
});
</script>

<script setup lang="ts">
const { service, renderers, editing, pt } = defineProps<BlocksProps>();

const emit = defineEmits<BlocksEmits>();

useServiceEmits(service, BLOCKS_EVENTS, emit);

const el = useTemplateRef<HTMLDivElement>("el");

const { items } = useBlocks(service, () =>
  blockRenderers(CATALOGUE, renderers),
);

/**
 * What a block that is edited where it is drawn is handed: that it is,
 * and where what it changed goes, which is its payload, through its
 * adapter. The block is fetched for the new payload, so it is drawn anew
 * whether it is watched or not; its failure is in its entry and its
 * event. Nothing for any other block.
 */
const edits = (block: BlockView): Record<string, unknown> =>
  editing && block.editable
    ? {
        editing: true,
        onEdit: (props: object) => {
          if (service.write(block.id, props)) {
            service.refresh(block.id).catch(() => {});
          }
        },
      }
    : {};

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
          v-bind="{
            ...blockProps(block.props),
            ...edits(block),
            ...settings.renderer(block),
          }"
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
