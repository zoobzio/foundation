<script lang="ts">
import type {
  BlockEmbedContext,
  BlockEmbedPassthrough,
  BlockEmbedProps,
  BlockEmbedSlots,
} from "../types/components/block-embed";

import { computed, useTemplateRef } from "vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_EMBED_DRAW } from "../constants/blocks";
import { blockEmbedSrc } from "../utils/blocks";
</script>

<script setup lang="ts">
const { src, title, draw, pt } = defineProps<BlockEmbedProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => merge(BLOCK_EMBED_DRAW, draw));

const address = computed(() => blockEmbedSrc(src));

const settings = usePassthrough<BlockEmbedPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    frame: {
      src: address.value,
      title,
      loading: drawn.value.loading,
      allowfullscreen: drawn.value.fullscreen,
      style: { aspectRatio: drawn.value.ratio },
    },
  },
}));

const ctx = useContext<BlockEmbedContext>("block-embed", () => ({
  src: address.value,
  title,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockEmbedSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-embed"
    v-bind="settings.root"
  >
    <slot name="frame" v-bind="ctx">
      <iframe
        v-if="address"
        class="f-iframe f-block-embed-frame"
        v-bind="settings.frame"
      />
    </slot>
  </section>
</template>
