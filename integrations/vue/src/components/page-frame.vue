<script lang="ts">
import type {
  PageFrameContext,
  PageFramePassthrough,
  PageFrameProps,
  PageFrameSlots,
} from "../types/components/page-frame";

import { computed, useTemplateRef } from "vue";
import { PAGES_FRAME_FOOTER, PAGES_FRAME_HEADER } from "@zoobzio/pages";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
</script>

<script setup lang="ts">
// What every framed layout stands in: the page's header region, what the
// layout places of its own, and the page's footer region. Each of the two
// is a list of blocks as any region is, and is left out while it holds
// none.
const { regions, pt } = defineProps<PageFrameProps>();

const el = useTemplateRef<HTMLDivElement>("el");

const header = computed(() => (regions[PAGES_FRAME_HEADER]?.length ?? 0) > 0);
const footer = computed(() => (regions[PAGES_FRAME_FOOTER]?.length ?? 0) > 0);

const settings = usePassthrough<PageFramePassthrough>(() => ({
  pt,
  recipes: { root: {}, header: {}, footer: {} },
}));

const ctx = useContext<PageFrameContext>("page-frame", () => ({
  header: header.value,
  footer: footer.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<PageFrameSlots>();
</script>

<template>
  <div
    ref="el"
    class="f-group f-page-frame"
    :data-header="header || undefined"
    :data-footer="footer || undefined"
    v-bind="settings.root"
  >
    <div
      v-if="header"
      class="f-group f-page-frame-header"
      v-bind="settings.header"
    >
      <slot name="header" />
    </div>
    <slot />
    <div
      v-if="footer"
      class="f-group f-page-frame-footer"
      v-bind="settings.footer"
    >
      <slot name="footer" />
    </div>
  </div>
</template>
