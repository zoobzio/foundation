<script lang="ts">
import type {
  BlockProseContext,
  BlockProsePassthrough,
  BlockProseProps,
  BlockProseSlots,
} from "../types/components/block-prose";

import Primitive from "./primitive.vue";
import Toc from "./toc.vue";

import { computed, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_PROSE_DRAW } from "../constants/blocks";
import { tocEntries } from "../utils/toc";
</script>

<script setup lang="ts">
const { tree, draw, pt } = defineProps<BlockProseProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => merge(BLOCK_PROSE_DRAW, draw));

/* The headings the text has, where the draw asks for its contents. */
const entries = computed(() => (drawn.value.toc ? tocEntries(tree) : []));

const settings = usePassthrough<BlockProsePassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    document: { as: ProsaryDocument, tree },
    toc: { as: Toc, entries: entries.value },
  },
}));

const ctx = useContext<BlockProseContext>("block-prose", () => ({
  tree,
  draw: drawn.value,
  entries: entries.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockProseSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-prose"
    :data-width="drawn.width"
    :data-toc="entries.length ? '' : undefined"
    v-bind="settings.root"
  >
    <template v-if="entries.length">
      <aside class="f-aside f-block-prose-toc">
        <slot name="toc" v-bind="ctx">
          <Primitive v-bind="settings.toc" />
        </slot>
      </aside>
      <div class="f-group f-block-prose-body">
        <slot name="document" v-bind="ctx">
          <Primitive v-bind="settings.document" />
        </slot>
      </div>
    </template>
    <slot v-else name="document" v-bind="ctx">
      <Primitive v-bind="settings.document" />
    </slot>
  </section>
</template>
