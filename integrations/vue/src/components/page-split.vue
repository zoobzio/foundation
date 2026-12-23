<script lang="ts">
import type {
  PageSplitPassthrough,
  PageSplitProps,
  PageSplitSlots,
} from "../types/components/page-split";

import PageFrame from "./page-frame.vue";

import { computed } from "vue";
import { usePassthrough } from "../composables/passthrough";

/** The parts of the split that are its own, and not the frame's. */
type Own = Pick<PageSplitPassthrough, "body" | "main" | "aside">;
</script>

<script setup lang="ts">
// The layout of a split page: its main region beside a narrower one, on
// the side the page's config names, between the page's header and its
// footer. The narrower column is left out while its region holds no
// block.
const { config, regions, pt } = defineProps<PageSplitProps>();

const aside = computed(() => regions.aside.length > 0);

const settings = usePassthrough<Own>(() => ({
  pt,
  recipes: { body: {}, main: {}, aside: {} },
}));

defineSlots<PageSplitSlots>();
</script>

<template>
  <PageFrame
    class="f-page-split"
    :data-side="config.side"
    :data-aside="aside || undefined"
    :regions="regions"
    :pt="{ root: pt?.root, header: pt?.header, footer: pt?.footer }"
  >
    <template #header><slot name="header" /></template>
    <div class="f-group f-page-split-body" v-bind="settings.body">
      <div class="f-group f-page-split-main" v-bind="settings.main">
        <slot name="main" />
      </div>
      <div
        v-if="aside"
        class="f-group f-page-split-aside"
        v-bind="settings.aside"
      >
        <slot name="aside" />
      </div>
    </div>
    <template #footer><slot name="footer" /></template>
  </PageFrame>
</template>
