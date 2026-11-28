<script lang="ts">
import type {
  BlockHeroContext,
  BlockHeroPassthrough,
  BlockHeroProps,
  BlockHeroSlots,
} from "../types/components/block-hero";

import Hero from "./hero.vue";
import Primitive from "./primitive.vue";

import { computed } from "vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_HERO_DRAW } from "../constants/blocks";
</script>

<script setup lang="ts">
const { tagline, taglineHighlight, description, action, media, draw, pt } =
  defineProps<BlockHeroProps>();

const drawn = computed(() => merge(BLOCK_HERO_DRAW, draw));

const settings = usePassthrough<BlockHeroPassthrough>(() => ({
  pt,
  recipes: {
    hero: { as: Hero, tagline, taglineHighlight, description, action },
    media: { src: media?.src, alt: media?.alt },
  },
}));

const ctx = useContext<BlockHeroContext>("block-hero", () => ({
  tagline,
  taglineHighlight,
  description,
  action,
  media,
  draw: drawn.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockHeroSlots>();
</script>

<template>
  <Primitive
    v-bind="settings.hero"
    class="f-block f-block-hero"
    :data-align="drawn.align"
    :data-media="drawn.media"
  >
    <template v-if="media || $slots.media" #showcase>
      <slot name="media" v-bind="ctx">
        <img class="f-img f-block-hero-media" v-bind="settings.media" />
      </slot>
    </template>
  </Primitive>
</template>
