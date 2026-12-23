<script lang="ts">
import type {
  BlockTableContext,
  BlockTablePassthrough,
  BlockTableProps,
  BlockTableSlots,
} from "../types/components/block-table";

import Table from "./table.vue";
import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { useBlockTable } from "../composables/block-table";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_TABLE_DRAW } from "../constants/blocks";
import { blockDraw } from "../utils/blocks";
</script>

<script setup lang="ts">
const { dataset, heading, clauses, service, load, draw, pt } =
  defineProps<BlockTableProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => blockDraw(BLOCK_TABLE_DRAW, draw));

const { table, status, error } = useBlockTable(
  () => ({ dataset, clauses }),
  drawn,
  () => load,
  () => service,
);

const settings = usePassthrough<BlockTablePassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    table: {
      as: Table,
      searchMode: drawn.value.search.mode,
      ...(table.value && { service: table.value }),
    },
  },
}));

const ctx = useContext<BlockTableContext>("block-table", () => ({
  dataset,
  heading,
  status: status.value,
  table: table.value,
  error: error.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockTableSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-table"
    :data-dataset="dataset"
    :data-status="status"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-table-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <Primitive
      v-if="table"
      v-bind="settings.table"
      class="f-block-table-table"
    />
    <slot v-else-if="status === 'failed'" name="failed" v-bind="ctx" />
    <slot v-else name="pending" v-bind="ctx" />
  </section>
</template>
