<script lang="ts">
import type {
  BlockProseContext,
  BlockProsePassthrough,
  BlockProseProps,
  BlockProseSlots,
} from "../types/components/block-prose";

import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_PROSE_DRAW } from "../constants/blocks";
</script>

<script setup lang="ts">
const { tree, draw, pt } = defineProps<BlockProseProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => merge(BLOCK_PROSE_DRAW, draw));

const settings = usePassthrough<BlockProsePassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    document: { as: ProsaryDocument, tree },
  },
}));

const ctx = useContext<BlockProseContext>("block-prose", () => ({
  tree,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockProseSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-prose"
    :data-width="drawn.width"
    v-bind="settings.root"
  >
    <slot name="document" v-bind="ctx">
      <Primitive v-bind="settings.document" />
    </slot>
  </section>
</template>
