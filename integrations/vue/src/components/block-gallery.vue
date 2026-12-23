<script lang="ts">
import type {
  BlockGalleryContext,
  BlockGalleryPassthrough,
  BlockGalleryProps,
  BlockGallerySlots,
} from "../types/components/block-gallery";

import Gallery from "./gallery.vue";
import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { useBlockGallery } from "../composables/block-gallery";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_GALLERY_DRAW } from "../constants/blocks";
import { blockDraw } from "../utils/blocks";
</script>

<script setup lang="ts">
const { dataset, heading, card, clauses, service, load, draw, pt } =
  defineProps<BlockGalleryProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => blockDraw(BLOCK_GALLERY_DRAW, draw));

const { gallery, status, error } = useBlockGallery(
  () => ({ dataset, clauses }),
  drawn,
  () => load,
  () => service,
);

const settings = usePassthrough<BlockGalleryPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    gallery: {
      as: Gallery,
      searchMode: drawn.value.search.mode,
      ...(gallery.value && { service: gallery.value }),
      ...(card && { card }),
    },
  },
}));

const ctx = useContext<BlockGalleryContext>("block-gallery", () => ({
  dataset,
  heading,
  status: status.value,
  gallery: gallery.value,
  error: error.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockGallerySlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-gallery"
    :data-dataset="dataset"
    :data-status="status"
    :data-columns="drawn.columns"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-gallery-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <Primitive
      v-if="gallery"
      v-bind="settings.gallery"
      class="f-block-gallery-gallery"
    />
    <slot v-else-if="status === 'failed'" name="failed" v-bind="ctx" />
    <slot v-else name="pending" v-bind="ctx" />
  </section>
</template>
