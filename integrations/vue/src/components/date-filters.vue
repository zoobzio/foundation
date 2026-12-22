<script lang="ts">
import type {
  DateFiltersProps,
  DateFiltersPassthrough,
  DateFiltersContext,
  DateFiltersSlots,
  DateFilter,
  DateFilterOperator,
} from "../types/components/date-filters";
import type { CommandOption } from "../types/components/command";
import type { DateValue } from "@internationalized/date";
import type { DateRange } from "reka-ui";

import DateGrid from "./date-grid.vue";
import Command from "./command.vue";
import Fab from "./fab.vue";
import Popover from "./popover.vue";
import DateRangeGrid from "./date-range-grid.vue";

import Primitive from "./primitive.vue";

import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { today, getLocalTimeZone } from "@internationalized/date";
import { usePassthrough } from "../composables/passthrough";
import { useContext } from "../composables/context";
import { serialize, deserialize, format } from "../utils/date";
</script>

<script setup lang="ts">
const {
  modelValue: filters,
  fields,
  addFilter,
  pt,
} = defineProps<DateFiltersProps>();

const el = useTemplateRef<HTMLDivElement>("el");

const open = ref(false);
const step = ref<1 | 2 | 3>(1);
const selectedField = ref("");
const selectedOperator = ref<DateFilterOperator | "">("");
const selectedDate = ref<DateValue>();
const selectedRange = ref<DateRange>();

const activeCount = computed(() => filters?.length ?? 0);

const fieldGroups = computed<
  { key: string; label: string; options: CommandOption[] }[]
>(() => [
  {
    key: "fields",
    label: "Fields",
    options: fields.map((f) => ({ value: f.key, label: f.label })),
  },
]);

const operatorGroups: {
  key: string;
  label: string;
  options: CommandOption[];
}[] = [
  {
    key: "operators",
    label: "Operators",
    options: [
      { value: "after", label: "After" },
      { value: "before", label: "Before" },
      { value: "between", label: "Between" },
    ],
  },
];

const onFieldSelect = (value: string) => {
  selectedField.value = value;
  selectedOperator.value = "";
  selectedDate.value = undefined;
  selectedRange.value = undefined;
  step.value = 2;
};

const isDateFilterOperator = (value: string): value is DateFilterOperator =>
  value === "after" || value === "before" || value === "between";

const onOperatorSelect = (value: string) => {
  if (!isDateFilterOperator(value)) return;
  selectedOperator.value = value;
  selectedDate.value = undefined;
  selectedRange.value = undefined;
  step.value = 3;
};

const isFormValid = computed(() => {
  if (selectedOperator.value === "between") {
    return !!(selectedRange.value?.start && selectedRange.value?.end);
  }
  return !!selectedDate.value;
});

const resetStepper = () => {
  open.value = false;
  step.value = 1;
  selectedField.value = "";
  selectedOperator.value = "";
  selectedDate.value = undefined;
  selectedRange.value = undefined;
};

const applyFilter = () => {
  if (!selectedField.value || !selectedOperator.value) return;

  let filter: DateFilter;
  if (selectedOperator.value === "between") {
    if (!selectedRange.value?.start || !selectedRange.value?.end) return;
    filter = {
      field: selectedField.value,
      operator: selectedOperator.value,
      value: serialize(selectedRange.value.start),
      endValue: serialize(selectedRange.value.end),
    };
  } else {
    if (!selectedDate.value) return;
    filter = {
      field: selectedField.value,
      operator: selectedOperator.value,
      value: serialize(selectedDate.value),
    };
  }

  addFilter(filter);
  resetStepper();
};

const goToStep = (target: 1 | 2 | 3) => {
  if (target === step.value) return;
  if (target === 1) {
    selectedField.value = "";
    selectedOperator.value = "";
    selectedDate.value = undefined;
    selectedRange.value = undefined;
    step.value = 1;
  } else if (target === 2 && selectedField.value) {
    selectedOperator.value = "";
    selectedDate.value = undefined;
    selectedRange.value = undefined;
    step.value = 2;
  }
};

const field = computed(() => fields.find((f) => f.key === selectedField.value));

const operator = computed(() => selectedOperator.value || undefined);

/** The chosen value as text: the date, or the range's two dates. */
const value = computed(() => {
  if (selectedOperator.value === "between") {
    if (!selectedRange.value?.start || !selectedRange.value?.end)
      return undefined;
    return `${format(selectedRange.value.start)},${format(
      selectedRange.value.end,
    )}`;
  }
  if (!selectedDate.value) return undefined;
  return format(selectedDate.value);
});

const fieldLabel = computed(() => field.value?.label ?? "Field");

const operatorLabel = computed(() => {
  if (!operator.value) return "Operator";
  return operator.value.charAt(0).toUpperCase() + operator.value.slice(1);
});

const valueLabel = computed(() => value.value ?? "Value");

watch(open, (isOpen) => {
  if (isOpen && filters?.length) {
    const last = filters[filters.length - 1]!;
    selectedField.value = last.field;
    selectedOperator.value = last.operator;
    step.value = 3;
    nextTick(() => {
      if (last.operator === "between" && last.endValue) {
        selectedRange.value = {
          start: deserialize(last.value),
          end: deserialize(last.endValue),
        };
        selectedDate.value = undefined;
      } else {
        selectedDate.value = deserialize(last.value);
        selectedRange.value = undefined;
      }
    });
  } else if (!isOpen) {
    step.value = 1;
    selectedField.value = "";
    selectedOperator.value = "";
    selectedDate.value = undefined;
    selectedRange.value = undefined;
  }
});

const settings = usePassthrough<DateFiltersPassthrough>(() => ({
  pt,
  recipes: {
    popover: {
      as: Popover,
      open: open.value,
      align: "end",
      "onUpdate:open": (v) => {
        open.value = v;
      },
    },
    trigger: {
      as: Fab,
      label: "Dates",
      badge: activeCount.value > 0 ? "" : undefined,
    },
    fieldCommand: {
      as: Command,
      groups: fieldGroups.value,
      placeholder: "Search fields...",
      "onUpdate:modelValue": (v) => {
        const option = v?.[0];
        if (option) onFieldSelect(option.value);
      },
    },
    operatorCommand: {
      as: Command,
      groups: operatorGroups,
      placeholder: "Search operators...",
      "onUpdate:modelValue": (v) => {
        const option = v?.[0];
        if (option) onOperatorSelect(option.value);
      },
    },
    calendar: {
      as: DateGrid,
      modelValue: selectedDate.value,
      maxValue: today(getLocalTimeZone()),
      "onUpdate:modelValue": (v) => {
        selectedDate.value = v;
      },
    },
    rangeCalendar: {
      as: DateRangeGrid,
      modelValue: selectedRange.value,
      maxValue: today(getLocalTimeZone()),
      "onUpdate:modelValue": (v) => {
        selectedRange.value = v;
      },
    },
  },
}));

const ctx = useContext<DateFiltersContext>("date-filters", () => ({
  fields,
  filters,
  field: field.value,
  operator: operator.value,
  value: value.value,
  activeCount: activeCount.value,
  valid: isFormValid.value,
  apply: applyFilter,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<DateFiltersSlots>();
</script>

<template>
  <slot name="popover" v-bind="ctx">
    <Primitive v-bind="settings.popover">
      <template #trigger>
        <slot name="trigger" v-bind="ctx">
          <Primitive v-bind="settings.trigger" />
        </slot>
      </template>
      <template #content>
        <slot name="root" v-bind="ctx">
          <div ref="el" class="f-group f-date-filters">
            <slot name="stepper" v-bind="ctx">
              <div class="f-group f-date-filters-stepper">
                <button
                  type="button"
                  :tabindex="step === 1 ? -1 : 0"
                  :class="[
                    'f-date-filters-step',
                    { 'f-date-filters-step--active': step === 1 },
                    { 'f-date-filters-step--completed': selectedField },
                    {
                      'f-date-filters-step--disabled':
                        !selectedField && step !== 1,
                    },
                  ]"
                  @click="goToStep(1)"
                >
                  <slot name="fieldLabel" v-bind="ctx">{{ fieldLabel }}</slot>
                </button>
                <slot name="stepSeparator" v-bind="ctx" />
                <button
                  type="button"
                  :tabindex="step === 2 ? -1 : 0"
                  :class="[
                    'f-date-filters-step',
                    { 'f-date-filters-step--active': step === 2 },
                    { 'f-date-filters-step--completed': selectedOperator },
                    {
                      'f-date-filters-step--disabled':
                        !selectedOperator && step !== 2,
                    },
                  ]"
                  :disabled="!selectedField"
                  @click="goToStep(2)"
                >
                  <slot name="operatorLabel" v-bind="ctx">{{
                    operatorLabel
                  }}</slot>
                </button>
                <slot name="stepSeparator" v-bind="ctx" />
                <button
                  type="button"
                  :class="[
                    'f-date-filters-step',
                    { 'f-date-filters-step--active': step === 3 },
                    { 'f-date-filters-step--disabled': step !== 3 },
                  ]"
                  disabled
                >
                  <slot name="valueLabel" v-bind="ctx">{{ valueLabel }}</slot>
                </button>
              </div>
            </slot>

            <slot name="fieldCommand" v-bind="ctx">
              <Primitive v-if="step === 1" v-bind="settings.fieldCommand" />
            </slot>

            <slot name="operatorCommand" v-bind="ctx">
              <Primitive v-if="step === 2" v-bind="settings.operatorCommand" />
            </slot>

            <slot name="calendarWrapper" v-bind="ctx">
              <div v-if="step === 3" class="f-group f-date-filters-calendar">
                <slot name="calendar" v-bind="ctx">
                  <Primitive
                    v-if="selectedOperator === 'between'"
                    v-bind="settings.rangeCalendar"
                  />
                  <Primitive v-else v-bind="settings.calendar" />
                </slot>
                <slot name="actions" v-bind="ctx">
                  <div class="f-group f-date-filters-actions">
                    <slot name="applyButton" v-bind="ctx">
                      <button
                        type="button"
                        class="f-button"
                        :disabled="!isFormValid"
                        @click="applyFilter"
                      >
                        Apply
                      </button>
                    </slot>
                  </div>
                </slot>
              </div>
            </slot>
          </div>
        </slot>
      </template>
    </Primitive>
  </slot>
</template>
