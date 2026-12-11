<script lang="ts">
import type {
  TocContext,
  TocPassthrough,
  TocProps,
  TocSlots,
} from "../types/components/toc";

import { Primitive } from "reka-ui";

import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { useTocSpy } from "../composables/toc";
import { TOC_LABEL } from "../constants/toc";
</script>

<script setup lang="ts">
const { entries, label = TOC_LABEL, offset, pt } = defineProps<TocProps>();

const el = useTemplateRef<HTMLElement>("el");
const track = useTemplateRef<HTMLElement>("track");

const active = useTocSpy(
  () => entries,
  () => offset,
);

/*
 * The marker runs beside the entries on screen, from the first to the
 * last: where it starts and how tall it is, measured from the entries
 * themselves, again whenever they change or the list is resized.
 */
const span = ref<{ top: number; height: number } | null>(null);
let observer: ResizeObserver | null = null;

const place = () => {
  const items = track.value?.querySelectorAll<HTMLElement>(
    ".f-toc-item[data-active]",
  );
  const first = items?.[0];
  const last = items?.[items.length - 1];
  if (!first || !last) return;
  span.value = {
    top: first.offsetTop,
    height: last.offsetTop + last.offsetHeight - first.offsetTop,
  };
};

const marker = computed(() =>
  span.value
    ? {
        height: `${span.value.height}px`,
        transform: `translateY(${span.value.top}px)`,
      }
    : undefined,
);

watch([active, () => entries], place, { flush: "post" });

onMounted(() => {
  place();
  if (!track.value || typeof ResizeObserver === "undefined") return;
  observer = new ResizeObserver(place);
  observer.observe(track.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

const settings = usePassthrough<TocPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    link: (entry) => ({ as: "a", href: `#${entry.id}` }),
  },
}));

const ctx = useContext<TocContext>("toc", () => ({
  entries,
  label,
  active: active.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<TocSlots>();
</script>

<template>
  <nav
    v-if="entries.length"
    ref="el"
    class="f-nav f-toc"
    :aria-label="label"
    v-bind="settings.root"
  >
    <slot name="title" v-bind="ctx">
      <p class="f-p f-toc-title">{{ label }}</p>
    </slot>
    <div ref="track" class="f-group f-toc-track">
      <span
        class="f-span f-toc-marker"
        aria-hidden="true"
        :data-active="active.length ? '' : undefined"
        :style="marker"
      />
      <ol class="f-ol f-toc-list">
        <li
          v-for="entry in entries"
          :key="entry.id"
          class="f-li f-toc-item"
          :data-depth="entry.depth"
          :data-active="active.includes(entry.id) ? '' : undefined"
        >
          <Primitive class="f-anchor f-toc-link" v-bind="settings.link(entry)">
            <slot
              name="entry"
              v-bind="{ ...ctx, entry, current: active.includes(entry.id) }"
            >
              {{ entry.text }}
            </slot>
          </Primitive>
        </li>
      </ol>
    </div>
  </nav>
</template>
