<script lang="ts">
import type {
  TextSearchContext,
  TextSearchPassthrough,
  TextSearchProps,
  TextSearchSlots,
} from "../types/components/text-search";

import { onScopeDispose, ref, useTemplateRef, watch } from "vue";
import { TEXT_SEARCH_DELAY } from "../constants/text-search";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { writeText } from "../utils/text-search";
</script>

<script setup lang="ts">
const {
  service,
  placeholder = "",
  disabled,
  delay = TEXT_SEARCH_DELAY,
  pt,
} = defineProps<TextSearchProps>();

const el = useTemplateRef<HTMLDivElement>("el");

/** What is typed, committed or not: it starts from the query's text. */
const typed = ref(service.text);

/** The wait before what is typed is committed, while one is out. */
let timer: ReturnType<typeof setTimeout> | undefined;

const commit = () => {
  clearTimeout(timer);
  timer = undefined;
  writeText(service, typed.value);
};

const wait = () => {
  clearTimeout(timer);
  timer = setTimeout(commit, delay);
};

// The query's text changed under the input, as a view restored does: the
// input reads it, unless the visitor is typing, whose text then stands.
watch(
  () => service.text,
  (text) => {
    if (timer === undefined && text !== typed.value.trim()) typed.value = text;
  },
);

onScopeDispose(() => clearTimeout(timer));

const settings = usePassthrough<TextSearchPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    input: {
      type: "search",
      placeholder,
      "aria-label": placeholder || undefined,
      disabled,
      value: typed.value,
      onInput: (event: Event) => {
        if (!(event.target instanceof HTMLInputElement)) return;
        typed.value = event.target.value;
        wait();
      },
      onKeydown: (event: KeyboardEvent) => {
        if (event.key !== "Enter" || event.defaultPrevented) return;
        event.preventDefault();
        commit();
      },
    },
  },
}));

const ctx = useContext<TextSearchContext>("text-search", () => ({
  service,
  text: typed.value,
  placeholder,
  disabled,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<TextSearchSlots>();
</script>

<template>
  <div ref="el" class="f-group f-text-search" v-bind="settings.root">
    <slot name="inputPrepend" v-bind="ctx" />
    <slot name="input" v-bind="ctx">
      <input class="f-input f-text-search-input" v-bind="settings.input" />
    </slot>
    <slot name="inputAppend" v-bind="ctx" />
  </div>
</template>
