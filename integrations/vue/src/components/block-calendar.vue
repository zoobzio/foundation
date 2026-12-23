<script lang="ts">
import type {
  BlockCalendarContext,
  BlockCalendarPassthrough,
  BlockCalendarProps,
  BlockCalendarSlots,
} from "../types/components/block-calendar";

import Calendar from "./calendar.vue";
import Primitive from "./primitive.vue";

import { computed, useTemplateRef } from "vue";
import { useBlockCalendar } from "../composables/block-calendar";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_CALENDAR_DRAW } from "../constants/blocks";
import { blockDraw } from "../utils/blocks";
</script>

<script setup lang="ts">
const { dataset, heading, clauses, service, load, draw, pt } =
  defineProps<BlockCalendarProps>();

const el = useTemplateRef<HTMLElement>("el");

const drawn = computed(() => blockDraw(BLOCK_CALENDAR_DRAW, draw));

const { calendar, status, error } = useBlockCalendar(
  () => ({ dataset, clauses }),
  drawn,
  () => load,
  () => service,
);

const settings = usePassthrough<BlockCalendarPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    calendar: {
      as: Calendar,
      searchMode: drawn.value.search.mode,
      ...(calendar.value && { service: calendar.value }),
    },
  },
}));

const ctx = useContext<BlockCalendarContext>("block-calendar", () => ({
  dataset,
  heading,
  status: status.value,
  calendar: calendar.value,
  error: error.value,
  draw: drawn.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockCalendarSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-calendar"
    :data-dataset="dataset"
    :data-status="status"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-calendar-heading"
        v-bind="settings.heading"
      >
        {{ heading }}
      </h2>
    </slot>
    <Primitive
      v-if="calendar"
      v-bind="settings.calendar"
      class="f-block-calendar-calendar"
    />
    <slot v-else-if="status === 'failed'" name="failed" v-bind="ctx" />
    <slot v-else name="pending" v-bind="ctx" />
  </section>
</template>
