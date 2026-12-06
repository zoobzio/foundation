<script setup lang="ts">
// The layout of a `stack` page: its one region, the width of the page.
import type { Block } from "@zoobzio/blocks";
import type { RegionOf, SettingsOf } from "@zoobzio/pages";

defineProps<{
  config: SettingsOf<"stack">;
  regions: Record<RegionOf<"stack">, Block[]>;
}>();
</script>

<template>
  <div class="layout layout-stack">
    <slot name="main" />
  </div>
</template>
