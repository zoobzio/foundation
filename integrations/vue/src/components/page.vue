<script lang="ts">
import type {
  PageContext,
  PageEmits,
  PagePassthrough,
  PageProps,
  PageRegionSeed,
  PageSlots,
  PageUnread,
} from "../types/components/page";
import type { Service } from "@zoobzio/blocks";
import type { Offer } from "@zoobzio/pages";
import type { Component } from "vue";

import Blocks from "./blocks.vue";
import Primitive from "./primitive.vue";

import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import { computed, reactive, toRaw, useTemplateRef } from "vue";
import { useContext } from "../composables/context";
import { useServiceEmits } from "../composables/events";
import { usePage } from "../composables/page";
import { usePassthrough } from "../composables/passthrough";
import { PAGE_EVENTS } from "../constants/page";
import { pageLayout, pageMessage } from "../utils/page";

/** A page as it stands: drawn, or why it is not. */
type Standing = {
  kind: Offer | null;
  layout: Component | null;
  /** What the layout is handed, where the page is drawn. */
  drawn: { config: unknown; regions: Record<string, unknown[]> } | null;
  unread: PageUnread | null;
};

const NOTHING: Standing = {
  kind: null,
  layout: null,
  drawn: null,
  unread: null,
};
</script>

<script setup lang="ts">
const { service, layouts, adapters, renderers, context, blocks, pt } =
  defineProps<PageProps>();

const emit = defineEmits<PageEmits>();

useServiceEmits(service, PAGE_EVENTS, emit);

const el = useTemplateRef<HTMLDivElement>("el");

/**
 * The blocks service of a region: the consumer's, or one over a
 * container of the page's own. Its list is the draft's, through the
 * seed's source, and the container holds what was fetched alone. The
 * adapters are handed on as they were defined, so no reactive proxy
 * wraps a schema, and the context as the page holds it when it is asked
 * for.
 */
const make = (seed: PageRegionSeed): Service =>
  blocks
    ? blocks(seed)
    : new BlocksService(seed.id, {}, reactive(createBlocksState()), {
        adapters: toRaw(adapters),
        source: seed.source,
        context: seed.context,
      });

const { reading, regions, init } = usePage(service, make, () => context ?? {});

const standing = computed<Standing>(() => {
  const read = reading.value;
  if (!read) return NOTHING;
  if (!read.ok) {
    return {
      ...NOTHING,
      unread: { stage: read.stage, error: pageMessage(read.cause) },
    };
  }
  const layout = pageLayout(toRaw(layouts), read.kind.key);
  if (!layout) {
    return {
      ...NOTHING,
      kind: read.kind,
      unread: {
        stage: "layout",
        error: `page: no layout for the kind "${read.kind.key}"`,
      },
    };
  }
  return {
    kind: read.kind,
    layout,
    drawn: { config: read.config, regions: read.regions },
    unread: null,
  };
});

const settings = usePassthrough<PagePassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    layout: () => ({}),
    region: () => ({}),
    blocks: (region) => ({ as: Blocks, service: region.service, renderers }),
  },
}));

const ctx = useContext<PageContext>("page", () => ({
  pages: service,
  reading: reading.value,
  kind: standing.value.kind,
  layout: standing.value.layout,
  regions: regions.value,
  unread: standing.value.unread,
  init,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });

const slots = defineSlots<PageSlots>();
</script>

<template>
  <div
    ref="el"
    class="f-group f-page"
    :data-kind="service.draft?.kind"
    :data-status="standing.drawn ? 'drawn' : service.draft ? 'unread' : 'empty'"
    v-bind="settings.root"
  >
    <component
      :is="standing.layout"
      v-if="standing.drawn && standing.kind"
      v-bind="settings.layout(standing.kind)"
      :config="standing.drawn.config"
      :regions="standing.drawn.regions"
    >
      <template v-for="region in regions" :key="region.name" #[region.name]>
        <slot name="region" v-bind="{ ...ctx, region }">
          <div
            class="f-group f-page-region"
            :data-region="region.name"
            v-bind="settings.region(region)"
          >
            <Primitive v-bind="settings.blocks(region)">
              <template v-if="slots.pending" #pending="held">
                <slot name="pending" v-bind="held" />
              </template>
              <template v-if="slots.failed" #failed="held">
                <slot name="failed" v-bind="held" />
              </template>
            </Primitive>
          </div>
        </slot>
      </template>
    </component>
    <slot v-else-if="service.draft" name="unread" v-bind="ctx" />
    <slot v-else name="empty" v-bind="ctx" />
  </div>
</template>
