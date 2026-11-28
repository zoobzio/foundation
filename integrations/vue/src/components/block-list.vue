<script lang="ts">
import type {
  BlockListContext,
  BlockListPassthrough,
  BlockListProps,
  BlockListSlots,
} from "../types/components/block-list";

import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_LIST_DRAW } from "../constants/blocks";
import { blockKey, blockTime, isBlockTree } from "../utils/blocks";
import { anchor } from "../utils/link";
</script>

<script setup lang="ts">
const { heading, items, action, draw, pt } = defineProps<BlockListProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => merge(BLOCK_LIST_DRAW, draw));

const entries = computed(() =>
  items.map((item, index) => ({
    ...item,
    key: blockKey(item, index),
    ...blockTime(item.time, drawn.value.time),
  })),
);

const settings = usePassthrough<BlockListPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    items: {},
    item: () => ({}),
    link: (item) => anchor(item.link),
    body: (item) => ({
      as: ProsaryDocument,
      tree: isBlockTree(item.body) ? item.body : { type: "root", children: [] },
    }),
    action: anchor(action, action?.disabled),
  },
}));

const ctx = useContext<BlockListContext>("block-list", () => ({
  heading,
  items: entries.value,
  action,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockListSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-list"
    :data-ordered="drawn.ordered || undefined"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-list-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <component
      :is="drawn.ordered ? 'ol' : 'ul'"
      :class="[drawn.ordered ? 'f-ol' : 'f-ul', 'f-block-list-items']"
      v-bind="settings.items"
    >
      <li
        v-for="item in entries"
        :key="item.key"
        class="f-li f-block-list-item"
        :data-key="item.key"
        v-bind="settings.item(item)"
      >
        <slot name="item" v-bind="{ ...ctx, item }">
          <slot name="time" v-bind="{ ...ctx, item }">
            <time
              v-if="item.datetime"
              class="f-time f-block-list-time"
              :datetime="item.datetime"
            >
              {{ item.time }}
            </time>
          </slot>
          <slot name="eyebrow" v-bind="{ ...ctx, item }">
            <p v-if="item.eyebrow" class="f-p f-block-list-eyebrow">
              {{ item.eyebrow }}
            </p>
          </slot>
          <slot name="title" v-bind="{ ...ctx, item }">
            <h3 class="f-h3 f-block-list-title">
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
            <p v-if="item.subtitle" class="f-p f-block-list-subtitle">
              {{ item.subtitle }}
            </p>
          </slot>
          <slot name="body" v-bind="{ ...ctx, item }">
            <div
              v-if="isBlockTree(item.body)"
              class="f-group f-block-list-body"
            >
              <Part v-bind="settings.body(item)" />
            </div>
            <p v-else-if="item.body" class="f-p f-block-list-body">
              {{ item.body }}
            </p>
          </slot>
          <slot name="footer" v-bind="{ ...ctx, item }">
            <p v-if="item.footer" class="f-p f-block-list-footer">
              {{ item.footer }}
            </p>
          </slot>
        </slot>
      </li>
    </component>
    <slot name="action" v-bind="ctx">
      <Primitive
        v-if="action"
        class="f-anchor f-block-list-action"
        v-bind="settings.action"
      >
        <slot name="actionLabel" v-bind="ctx">
          {{ action.label }}
        </slot>
      </Primitive>
    </slot>
  </section>
</template>
