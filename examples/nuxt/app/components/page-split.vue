<script setup lang="ts">
// The layout of a `split` page: its main region beside a narrower one, on
// the side the page's config names. The column is left out while its
// region holds no block.
import type { Block } from "@zoobzio/blocks";
import type { RegionOf, SettingsOf } from "@zoobzio/pages";

defineProps<{
  config: SettingsOf<"split">;
  regions: Record<RegionOf<"split">, Block[]>;
}>();
</script>

<template>
  <div
    class="layout layout-split"
    :data-side="config.side"
    :data-aside="regions.aside.length > 0"
  >
    <div class="layout-main">
      <slot name="main" />
    </div>
    <aside v-if="regions.aside.length" class="layout-aside">
      <slot name="aside" />
    </aside>
  </div>
</template>
