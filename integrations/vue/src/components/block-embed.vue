<script lang="ts">
import type {
  BlockEmbedContext,
  BlockEmbedEmits,
  BlockEmbedPassthrough,
  BlockEmbedProps,
  BlockEmbedSlots,
} from "../types/components/block-embed";

import { computed, useTemplateRef } from "vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_EMBED_DRAW, BLOCK_EMBED_LABELS } from "../constants/blocks";
import { blockEmbedSrc, blockLine } from "../utils/blocks";
</script>

<script setup lang="ts">
const { src, title, draw, editing, pt } = defineProps<BlockEmbedProps>();

const emit = defineEmits<BlockEmbedEmits>();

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
    // A line that was emptied changes nothing: a frame is without neither.
    title: {
      role: "textbox",
      "aria-label": BLOCK_EMBED_LABELS.title,
      ...blockLine(title, (text) => {
        if (text) emit("edit", { title: text });
      }),
    },
    address: {
      role: "textbox",
      "aria-label": BLOCK_EMBED_LABELS.src,
      ...blockLine(src, (text) => {
        if (text) emit("edit", { src: text });
      }),
    },
  },
}));

const ctx = useContext<BlockEmbedContext>("block-embed", () => ({
  src: address.value,
  title,
  draw: drawn.value,
  editing: editing === true,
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
    :data-editing="editing || undefined"
    v-bind="settings.root"
  >
    <!--
      What the block is edited by: the address as the block was given it,
      and not as the frame loads it, so one a frame must not load is seen
      and written over.
    -->
    <div v-if="editing" class="f-group f-block-embed-edit">
      <p class="f-p f-block-embed-title" v-bind="settings.title">
        {{ title }}
      </p>
      <p class="f-p f-block-embed-address" v-bind="settings.address">
        {{ src }}
      </p>
    </div>
    <slot name="frame" v-bind="ctx">
      <iframe
        v-if="address"
        class="f-iframe f-block-embed-frame"
        v-bind="settings.frame"
      />
    </slot>
  </section>
</template>
