<script lang="ts">
import type {
  FormGroupContext,
  FormGroupObject,
  FormGroupPassthrough,
  FormGroupProps,
  FormGroupSlots,
} from "../types/components/form-group";
import type { ControlField, GroupField } from "@zoobzio/form";
import type { Component } from "vue";

import FormField from "./form-field.vue";

import { computed, getCurrentInstance, useTemplateRef } from "vue";
import { useForward } from "../composables/forward";
import { usePassthrough } from "../composables/passthrough";
import { useContext } from "../composables/context";
import { FORM_FIELD_COLSPAN } from "../constants/form";
import { isControlField, isGroupField } from "../utils/fielder";
</script>

<script setup lang="ts" generic="T">
const { service, field, pt } = defineProps<FormGroupProps<T>>();

const el = useTemplateRef<HTMLFieldSetElement>("el");

// A group inside a group renders this component. A module cannot import
// itself, so the component is read from the instance that renders it.
const instance = getCurrentInstance();
const self = (): Component => {
  if (!instance) throw new Error("A form group renders inside a setup.");
  return instance.type;
};

// The scope over the group's object: what the fields under it write to.
const scope = computed(() => service.scope(field.key));

const state = computed(() => service.field(field.key));

const ids = computed(() => ({
  group: scope.value.id,
  legend: `${scope.value.id}-legend`,
  hint: `${scope.value.id}-hint`,
  error: `${scope.value.id}-error`,
}));

const settings = usePassthrough<FormGroupPassthrough<FormGroupObject<T>>>(
  () => {
    const refs = [
      field.hint ? ids.value.hint : undefined,
      state.value.error ? ids.value.error : undefined,
    ].filter((ref) => ref !== undefined);
    return {
      pt,
      recipes: {
        root: {
          id: ids.value.group,
          disabled: field.disabled,
          "aria-describedby": refs.length ? refs.join(" ") : undefined,
        },
        legend: { id: ids.value.legend },
        grid: {},
        field: (child) => ({
          as: FormField,
          service: scope.value,
          field: child,
          pt: pt?.fields?.[child.key],
        }),
        group: (child) => ({
          as: self(),
          service: scope.value,
          field: child,
          pt: pt?.groups?.[child.key],
        }),
      },
    };
  },
);

const ctx = useContext<FormGroupContext<T>>("form-group", () => ({
  form: service,
  scope: scope.value,
  field,
  ...state.value,
  ids: ids.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });

const slots = defineSlots<FormGroupSlots<T>>();

const FField = useForward({
  props: ({ field }: { field: ControlField<FormGroupObject<T>> }) =>
    settings.value.field(field),
  slots,
});

const FGroup = useForward({
  props: ({ field }: { field: GroupField<FormGroupObject<T>> }) =>
    settings.value.group(field),
  slots,
});
</script>

<template>
  <fieldset
    ref="el"
    class="f-group f-data-form-group"
    :style="{ gridColumn: `span ${field.colspan ?? FORM_FIELD_COLSPAN}` }"
    v-bind="settings.root"
  >
    <slot name="legend" v-bind="ctx">
      <legend class="f-label f-data-form-group-legend" v-bind="settings.legend">
        <slot name="legendText" v-bind="ctx">
          {{ field.label }}
        </slot>
      </legend>
    </slot>
    <slot v-if="field.hint" name="groupHint" v-bind="ctx">
      <div :id="ctx.ids.hint" class="f-caption f-data-form-group-hint">
        <slot name="groupHintText" v-bind="ctx">
          {{ field.hint }}
        </slot>
      </div>
    </slot>
    <slot v-if="ctx.error" name="groupError" v-bind="ctx">
      <div :id="ctx.ids.error" class="f-caption f-data-form-group-error">
        {{ ctx.error }}
      </div>
    </slot>
    <div class="f-group f-data-form-grid" v-bind="settings.grid">
      <template v-for="child in scope.config.fields" :key="String(child.key)">
        <FGroup v-if="isGroupField(child)" :field="child" />
        <FField v-else-if="isControlField(child)" :field="child" />
      </template>
    </div>
  </fieldset>
</template>
