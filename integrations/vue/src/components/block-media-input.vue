<script lang="ts">
import type {
  BlockMediaInputContext,
  BlockMediaInputEmits,
  BlockMediaInputPassthrough,
  BlockMediaInputProps,
  BlockMediaInputSlots,
} from "../types/components/block-media-input";

import { ref, useTemplateRef, watch } from "vue";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import {
  BLOCK_MEDIA_INPUT_ALT_LABEL,
  BLOCK_MEDIA_INPUT_REMOVE_LABEL,
  BLOCK_MEDIA_INPUT_SRC_LABEL,
  BLOCK_MEDIA_INPUT_SUBMIT_LABEL,
} from "../constants/blocks";

/** What an input holds, as its event says. */
const typed = (event: Event): string =>
  event.target instanceof HTMLInputElement ? event.target.value : "";
</script>

<script setup lang="ts">
const { modelValue, pt } = defineProps<BlockMediaInputProps>();

const emit = defineEmits<BlockMediaInputEmits>();

const el = useTemplateRef<HTMLFormElement>("el");

/** What is typed so far: the picture's own until it is. */
const src = ref(modelValue?.src ?? "");
const alt = ref(modelValue?.alt ?? "");

watch(
  () => modelValue,
  (value) => {
    src.value = value?.src ?? "";
    alt.value = value?.alt ?? "";
  },
);

const submit = (): void => {
  const address = src.value.trim();
  emit(
    "update:modelValue",
    address ? { src: address, alt: alt.value.trim() } : undefined,
  );
};

const remove = (): void => {
  emit("update:modelValue", undefined);
};

const settings = usePassthrough<BlockMediaInputPassthrough>(() => ({
  pt,
  recipes: {
    root: {
      onSubmit: (event: Event) => {
        event.preventDefault();
        submit();
      },
    },
    src: {
      name: "src",
      type: "text",
      inputmode: "url",
      value: src.value,
      onInput: (event: Event) => {
        src.value = typed(event);
      },
    },
    alt: {
      name: "alt",
      type: "text",
      value: alt.value,
      onInput: (event: Event) => {
        alt.value = typed(event);
      },
    },
    submit: { type: "submit" },
    remove: { type: "button", onClick: remove },
  },
}));

const ctx = useContext<BlockMediaInputContext>("block-media-input", () => ({
  modelValue,
  src: src.value,
  alt: alt.value,
  submit,
  remove,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockMediaInputSlots>();
</script>

<template>
  <form ref="el" class="f-form f-block-media-input" v-bind="settings.root">
    <label class="f-label f-block-media-input-field" data-field="src">
      <slot name="srcLabel" v-bind="ctx">
        <span class="f-span">{{ BLOCK_MEDIA_INPUT_SRC_LABEL }}</span>
      </slot>
      <input class="f-input f-block-media-input-src" v-bind="settings.src" />
    </label>
    <label class="f-label f-block-media-input-field" data-field="alt">
      <slot name="altLabel" v-bind="ctx">
        <span class="f-span">{{ BLOCK_MEDIA_INPUT_ALT_LABEL }}</span>
      </slot>
      <input class="f-input f-block-media-input-alt" v-bind="settings.alt" />
    </label>
    <button
      v-if="modelValue"
      class="f-button f-block-media-input-remove"
      v-bind="settings.remove"
    >
      <slot name="removeLabel" v-bind="ctx">
        {{ BLOCK_MEDIA_INPUT_REMOVE_LABEL }}
      </slot>
    </button>
    <button
      class="f-button f-block-media-input-submit"
      v-bind="settings.submit"
    >
      <slot name="submitLabel" v-bind="ctx">
        {{ BLOCK_MEDIA_INPUT_SUBMIT_LABEL }}
      </slot>
    </button>
  </form>
</template>
