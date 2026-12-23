<script lang="ts">
import type {
  BlockTimelineContext,
  BlockTimelinePassthrough,
  BlockTimelineProps,
  BlockTimelineSlots,
} from "../types/components/block-timeline";

import Timeline from "./timeline.vue";
import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { useBlockTimeline } from "../composables/block-timeline";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_TIMELINE_DRAW } from "../constants/blocks";
import { blockDraw } from "../utils/blocks";
</script>

<script setup lang="ts">
const { dataset, heading, clauses, service, load, draw, pt } =
  defineProps<BlockTimelineProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => blockDraw(BLOCK_TIMELINE_DRAW, draw));

const { timeline, status, error } = useBlockTimeline(
  () => ({ dataset, clauses }),
  drawn,
  () => load,
  () => service,
);

const settings = usePassthrough<BlockTimelinePassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    timeline: {
      as: Timeline,
      searchMode: drawn.value.search.mode,
      ...(timeline.value && { service: timeline.value }),
    },
  },
}));

const ctx = useContext<BlockTimelineContext>("block-timeline", () => ({
  dataset,
  heading,
  status: status.value,
  timeline: timeline.value,
  error: error.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockTimelineSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-timeline"
    :data-dataset="dataset"
    :data-status="status"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-timeline-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <Primitive
      v-if="timeline"
      v-bind="settings.timeline"
      class="f-block-timeline-timeline"
    />
    <slot v-else-if="status === 'failed'" name="failed" v-bind="ctx" />
    <slot v-else name="pending" v-bind="ctx" />
  </section>
</template>
