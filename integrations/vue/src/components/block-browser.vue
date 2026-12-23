<script lang="ts">
import type {
  BlockBrowserContext,
  BlockBrowserPassthrough,
  BlockBrowserProps,
  BlockBrowserSlots,
} from "../types/components/block-browser";

import Browser from "./browser.vue";
import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { useBlockBrowser } from "../composables/block-browser";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_BROWSER_DRAW } from "../constants/blocks";
import { blockDraw } from "../utils/blocks";
</script>

<script setup lang="ts">
const { dataset, heading, clauses, service, load, draw, pt } =
  defineProps<BlockBrowserProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => blockDraw(BLOCK_BROWSER_DRAW, draw));

const { browser, status, error } = useBlockBrowser(
  () => ({ dataset, clauses }),
  drawn,
  () => load,
  () => service,
);

const settings = usePassthrough<BlockBrowserPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    browser: {
      as: Browser,
      searchMode: drawn.value.search.mode,
      ...(browser.value && { service: browser.value }),
    },
  },
}));

const ctx = useContext<BlockBrowserContext>("block-browser", () => ({
  dataset,
  heading,
  status: status.value,
  browser: browser.value,
  error: error.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockBrowserSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-browser"
    :data-dataset="dataset"
    :data-status="status"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-browser-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <Primitive
      v-if="browser"
      v-bind="settings.browser"
      class="f-block-browser-browser"
    />
    <slot v-else-if="status === 'failed'" name="failed" v-bind="ctx" />
    <slot v-else name="pending" v-bind="ctx" />
  </section>
</template>
