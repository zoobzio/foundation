<script lang="ts">
import type {
  PageStackProps,
  PageStackSlots,
} from "../types/components/page-stack";

import PageFrame from "./page-frame.vue";
</script>

<script setup lang="ts">
// The layout of a stack page: its one region, between the page's header
// and its footer.
const { regions, pt } = defineProps<PageStackProps>();

defineSlots<PageStackSlots>();
</script>

<template>
  <PageFrame class="f-page-stack" :regions="regions" :pt="pt">
    <template #header><slot name="header" /></template>
    <div class="f-group f-page-stack-main">
      <slot name="main" />
    </div>
    <template #footer><slot name="footer" /></template>
  </PageFrame>
</template>
