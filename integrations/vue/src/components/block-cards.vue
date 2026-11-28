<script lang="ts">
import type {
  BlockCardsContext,
  BlockCardsPassthrough,
  BlockCardsProps,
  BlockCardsSlots,
} from "../types/components/block-cards";

import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_CARDS_DRAW } from "../constants/blocks";
import { blockKey, isBlockTree } from "../utils/blocks";
import { anchor } from "../utils/link";
</script>

<script setup lang="ts">
const { heading, items, action, draw, pt } = defineProps<BlockCardsProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => merge(BLOCK_CARDS_DRAW, draw));

const cards = computed(() =>
  items.map((item, index) => ({ ...item, key: blockKey(item, index) })),
);

const settings = usePassthrough<BlockCardsPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    items: {},
    card: () => ({}),
    media: (item) => ({ src: item.media?.src, alt: item.media?.alt }),
    link: (item) => anchor(item.link),
    body: (item) => ({
      as: ProsaryDocument,
      tree: isBlockTree(item.body) ? item.body : { type: "root", children: [] },
    }),
    action: anchor(action, action?.disabled),
  },
}));

const ctx = useContext<BlockCardsContext>("block-cards", () => ({
  heading,
  items: cards.value,
  action,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockCardsSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-cards"
    :data-columns="drawn.columns"
    :data-media="drawn.media"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-cards-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <ul class="f-ul f-block-cards-items" v-bind="settings.items">
      <li v-for="item in cards" :key="item.key" class="f-li f-block-cards-item">
        <slot name="card" v-bind="{ ...ctx, item }">
          <article
            class="f-article f-block-card"
            :data-key="item.key"
            v-bind="settings.card(item)"
          >
            <slot name="media" v-bind="{ ...ctx, item }">
              <img
                v-if="item.media"
                class="f-img f-block-card-media"
                v-bind="settings.media(item)"
              />
            </slot>
            <slot name="eyebrow" v-bind="{ ...ctx, item }">
              <p v-if="item.eyebrow" class="f-p f-block-card-eyebrow">
                {{ item.eyebrow }}
              </p>
            </slot>
            <slot name="title" v-bind="{ ...ctx, item }">
              <h3 class="f-h3 f-block-card-title">
                <Primitive
                  v-if="item.link"
                  class="f-anchor"
                  v-bind="settings.link(item)"
                >
                  {{ item.title }}
                </Primitive>
                <template v-else>{{ item.title }}</template>
              </h3>
            </slot>
            <slot name="subtitle" v-bind="{ ...ctx, item }">
              <p v-if="item.subtitle" class="f-p f-block-card-subtitle">
                {{ item.subtitle }}
              </p>
            </slot>
            <slot name="body" v-bind="{ ...ctx, item }">
              <div
                v-if="isBlockTree(item.body)"
                class="f-group f-block-card-body"
              >
                <Part v-bind="settings.body(item)" />
              </div>
              <p v-else-if="item.body" class="f-p f-block-card-body">
                {{ item.body }}
              </p>
            </slot>
            <slot name="footer" v-bind="{ ...ctx, item }">
              <p v-if="item.footer" class="f-p f-block-card-footer">
                {{ item.footer }}
              </p>
            </slot>
          </article>
        </slot>
      </li>
    </ul>
    <slot name="action" v-bind="ctx">
      <Primitive
        v-if="action"
        class="f-anchor f-block-cards-action"
        v-bind="settings.action"
      >
        <slot name="actionLabel" v-bind="ctx">
          {{ action.label }}
        </slot>
      </Primitive>
    </slot>
  </section>
</template>
