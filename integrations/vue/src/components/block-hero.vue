<script lang="ts">
import type {
  BlockHeroContext,
  BlockHeroPassthrough,
  BlockHeroProps,
  BlockHeroSlots,
} from "../types/components/block-hero";

import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_HERO_DRAW } from "../constants/blocks";
import { anchor } from "../utils/link";
</script>

<script setup lang="ts">
const { body, media, actions, draw, pt } = defineProps<BlockHeroProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => merge(BLOCK_HERO_DRAW, draw));

const links = computed(() => actions ?? []);

const settings = usePassthrough<BlockHeroPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    body: { as: ProsaryDocument, tree: body },
    actions: {},
    link: (action) => anchor(action, action.disabled),
    media: { src: media?.src, alt: media?.alt },
  },
}));

const ctx = useContext<BlockHeroContext>("block-hero", () => ({
  body,
  media,
  actions: links.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockHeroSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-hero"
    :data-align="drawn.align"
    :data-media="drawn.media"
    v-bind="settings.root"
  >
    <div class="f-group f-block-hero-content">
      <div class="f-group f-block-hero-body">
        <slot name="body" v-bind="ctx">
          <Part v-bind="settings.body" />
        </slot>
      </div>
      <div
        v-if="links.length || $slots.actions"
        class="f-group f-block-hero-actions"
        v-bind="settings.actions"
      >
        <slot name="actions" v-bind="ctx">
          <Primitive
            v-for="(action, index) in links"
            :key="index"
            class="f-anchor f-block-hero-action"
            v-bind="settings.link(action)"
          >
            <slot name="actionLabel" v-bind="{ ...ctx, action }">
              {{ action.label }}
            </slot>
          </Primitive>
        </slot>
      </div>
    </div>
    <div v-if="media || $slots.media" class="f-group f-block-hero-showcase">
      <slot name="media" v-bind="ctx">
        <img class="f-img f-block-hero-media" v-bind="settings.media" />
      </slot>
    </div>
  </section>
</template>
