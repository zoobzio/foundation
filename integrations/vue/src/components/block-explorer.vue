<script lang="ts">
import type {
  BlockExplorerContext,
  BlockExplorerPassthrough,
  BlockExplorerProps,
  BlockExplorerSlots,
} from "../types/components/block-explorer";

import Explorer from "./explorer.vue";
import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { useBlockExplorer } from "../composables/block-explorer";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_EXPLORER_DRAW } from "../constants/blocks";
import { blockDraw } from "../utils/blocks";
</script>

<script setup lang="ts">
const { dataset, heading, clauses, service, load, draw, pt } =
  defineProps<BlockExplorerProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => blockDraw(BLOCK_EXPLORER_DRAW, draw));

const { explorer, status, error } = useBlockExplorer(
  () => ({ dataset, clauses }),
  drawn,
  () => load,
  () => service,
);

const settings = usePassthrough<BlockExplorerPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    explorer: {
      as: Explorer,
      searchMode: drawn.value.search.mode,
      ...(explorer.value && { service: explorer.value }),
    },
  },
}));

const ctx = useContext<BlockExplorerContext>("block-explorer", () => ({
  dataset,
  heading,
  status: status.value,
  explorer: explorer.value,
  error: error.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockExplorerSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-explorer"
    :data-dataset="dataset"
    :data-status="status"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-explorer-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <Primitive
      v-if="explorer"
      v-bind="settings.explorer"
      class="f-block-explorer-explorer"
    />
    <slot v-else-if="status === 'failed'" name="failed" v-bind="ctx" />
    <slot v-else name="pending" v-bind="ctx" />
  </section>
</template>
