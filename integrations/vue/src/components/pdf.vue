<script lang="ts">
import type {
  PdfContext,
  PdfDirection,
  PdfEmits,
  PdfPassthrough,
  PdfProps,
  PdfSlots,
} from "../types/components/pdf";

import Fab from "./fab.vue";
import Primitive from "./primitive.vue";

import { ToolbarButton, ToolbarRoot, ToolbarSeparator } from "reka-ui";
import { DocumentScope, KernelProvider } from "@embedpdf/vue/runtime";
import { Stage } from "@embedpdf/vue/stage";
import { RenderLayer } from "@embedpdf/vue/render";
import { LinkLayer } from "@embedpdf/vue/link";
import { SearchLayer } from "@embedpdf/vue/search";
import { SelectionClipboard, SelectionLayer } from "@embedpdf/vue/selection";
import { AnnotationLayer } from "@embedpdf/vue/annotation";

import { computed, ref, useTemplateRef } from "vue";
import { useServiceEmits } from "../composables/events";
import { useRefs } from "../composables/ref";
import { usePdf } from "../composables/pdf";
import { usePassthrough } from "../composables/passthrough";
import { useContext } from "../composables/context";
import {
  PDF_COLLAPSE_LABEL,
  PDF_COMMENT_LABEL,
  PDF_ERASE_LABEL,
  PDF_ERROR_LABEL,
  PDF_EVENTS,
  PDF_EXPAND_LABEL,
  PDF_IDLE_LABEL,
  PDF_LOADING_LABEL,
  PDF_NEXT_HIT_LABEL,
  PDF_NO_ANNOTATIONS_LABEL,
  PDF_PAGE_LABEL,
  PDF_PASSWORD_LABEL,
  PDF_PREVIOUS_HIT_LABEL,
  PDF_SEARCH_LABEL,
  PDF_UNLOCK_LABEL,
} from "../constants/pdf";
import { pdfKind, pdfPercent } from "../utils/pdf";

/** The search's two buttons, in the order they render. */
const DIRECTIONS: readonly PdfDirection[] = ["previous", "next"];

const HIT_LABELS: Record<PdfDirection, string> = {
  previous: PDF_PREVIOUS_HIT_LABEL,
  next: PDF_NEXT_HIT_LABEL,
};
</script>

<script setup lang="ts" generic="I, O">
const { service, name, pt } = defineProps<PdfProps<I, O>>();

const emit = defineEmits<PdfEmits>();

useServiceEmits(service, PDF_EVENTS, emit);

const el = useTemplateRef<HTMLDivElement>("el");

const {
  status,
  error,
  pages,
  page,
  zoom,
  search,
  outline,
  annotations,
  document,
} = useRefs(service);

const {
  tools,
  groups,
  outlined,
  outline: toggle,
  annotated,
  annotate,
  markers,
  drawn,
} = usePdf(service, () => name);

/** What the feature set offers of what the viewer draws around the pages. */
const { config } = service;
const searchable = config.search !== false;
const selectable = config.selection !== false;
const linked = config.links !== false;
const annotatable = config.annotations !== false;

/** The value of an input, where the event came from one. */
const typed = (event: Event): string | null =>
  event.target instanceof HTMLInputElement ? event.target.value : null;

/**
 * Goes to the page typed. A number the document does not have is refused
 * by the service, and the input reads the current page again.
 */
const turn = (event: Event): void => {
  const value = typed(event);
  if (value === null) return;
  const asked = Number(value);
  if (!service.go(asked) && event.target instanceof HTMLInputElement) {
    event.target.value = String(service.page);
  }
};

/** The text of a textarea, where the event came from one. */
const written = (event: Event): string | null =>
  event.target instanceof HTMLTextAreaElement ? event.target.value : null;

/**
 * The keys of the pages while annotating: Delete and Backspace delete the
 * annotations selected, and Escape hands the pointer back and selects
 * none. A key typed into a field, or into a text box on the page, is that
 * field's own.
 */
const key = (event: KeyboardEvent): void => {
  if (!annotatable) return;
  const { target } = event;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement)
  ) {
    return;
  }
  if (event.key === "Delete" || event.key === "Backspace") {
    void service.erase();
  } else if (event.key === "Escape") {
    service.use("pointer");
    service.pick(null);
  }
};

/** The password typed into a locked document's form. */
const password = ref("");

/** Whether the last password was refused. */
const refused = ref(false);

const unlock = async (): Promise<void> => {
  refused.value = !(await service.unlock(password.value));
  password.value = "";
};

const settings = usePassthrough<PdfPassthrough>(() => ({
  pt,
  recipes: {
    toolbar: {},
    separator: () => ({}),
    tool: (tool) => ({
      as: Fab,
      class: "f-data-pdf-tool",
      "data-tool": tool.key,
      "data-group": tool.group,
      label: tool.label,
      type: "button",
      "aria-pressed": tool.kind === "toggle" ? tool.active : undefined,
      disabled: tool.disabled,
      onClick: tool.run,
    }),
    pager: {
      onSubmit: (event: Event) => event.preventDefault(),
    },
    page: {
      type: "number",
      inputmode: "numeric",
      min: 1,
      max: pages.value || 1,
      "aria-label": PDF_PAGE_LABEL,
      disabled: status.value !== "ready",
      value: page.value,
      onChange: turn,
    },
    zoom: {},
    search: {
      role: "search",
      onSubmit: (event: Event) => {
        event.preventDefault();
        service.hit("next");
      },
    },
    query: {
      type: "search",
      "aria-label": PDF_SEARCH_LABEL,
      disabled: status.value !== "ready",
      value: search.value.query,
      onInput: (event: Event) => {
        const value = typed(event);
        if (value !== null) void service.find(value);
      },
    },
    count: { role: "status" },
    hit: (direction) => ({
      type: "button",
      "data-direction": direction,
      disabled: search.value.hits === 0,
      onClick: () => service.hit(direction),
    }),
    body: {},
    outline: { role: "tree" },
    entry: (entry) => ({
      type: "button",
      "aria-current": entry.current ? "location" : undefined,
      onClick: () => service.follow(entry.key),
    }),
    twist: (entry) => ({
      type: "button",
      "aria-label": entry.open ? PDF_COLLAPSE_LABEL : PDF_EXPAND_LABEL,
      onClick: () => service.expand(entry.key),
    }),
    stage: { onKeydown: key },
    annotations: {},
    markers: { role: "toolbar" },
    marker: (tool) => ({
      as: Fab,
      class: "f-data-pdf-marker",
      "data-tool": tool.key,
      label: tool.label,
      type: "button",
      "aria-pressed": tool.active,
      disabled: tool.disabled,
      onClick: tool.run,
    }),
    empty: {},
    note: () => ({}),
    pick: (annotation) => ({
      type: "button",
      "aria-pressed": annotation.selected,
      onClick: () => service.pick(annotation.key),
    }),
    comment: (annotation) => ({
      rows: 2,
      "aria-label": PDF_COMMENT_LABEL,
      placeholder: PDF_COMMENT_LABEL,
      value: annotation.text,
      onChange: (event: Event) => {
        const value = written(event);
        if (value !== null) void service.note(annotation.key, value);
      },
    }),
    erase: (annotation) => ({
      type: "button",
      "aria-label": PDF_ERASE_LABEL,
      onClick: () => service.erase(annotation.key),
    }),
    notice: { role: "status" },
    unlock: {
      onSubmit: (event: Event) => {
        event.preventDefault();
        void unlock();
      },
    },
    password: {
      type: "password",
      name: "password",
      required: true,
      autocomplete: "off",
      "aria-invalid": refused.value || undefined,
      value: password.value,
      onInput: (event: Event) => {
        password.value = typed(event) ?? "";
      },
    },
  },
}));

const percent = computed(() => pdfPercent(zoom.value));

const ctx = useContext<PdfContext<I, O>>("pdf", () => ({
  pdf: service,
  tools: tools.value,
  groups: groups.value,
  outlined: outlined.value,
  outline: toggle,
  annotated: annotated.value,
  annotate,
  markers: markers.value,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<PdfSlots<I, O>>();
</script>

<template>
  <div
    ref="el"
    class="f-group f-data-pdf"
    :data-status="status"
    :data-outlined="outlined || undefined"
    :data-annotated="annotated || undefined"
  >
    <slot name="toolbar" v-bind="ctx">
      <ToolbarRoot class="f-group f-data-pdf-toolbar" v-bind="settings.toolbar">
        <template v-for="(group, index) in groups" :key="group.name">
          <slot v-if="index > 0" name="separator" v-bind="{ ...ctx, group }">
            <ToolbarSeparator
              class="f-data-pdf-separator"
              v-bind="settings.separator(group)"
            />
          </slot>
          <template v-for="tool in group.tools" :key="tool.key">
            <slot name="tool" v-bind="{ ...ctx, tool }">
              <ToolbarButton as-child :disabled="settings.tool(tool).disabled">
                <Primitive v-bind="settings.tool(tool)">
                  <slot name="toolPrepend" v-bind="{ ...ctx, tool }" />
                  <slot name="toolLabel" v-bind="{ ...ctx, tool }">
                    <span class="f-span">{{ tool.label }}</span>
                  </slot>
                  <slot name="toolAppend" v-bind="{ ...ctx, tool }" />
                </Primitive>
              </ToolbarButton>
            </slot>
            <slot v-if="tool.key === 'previous'" name="pager" v-bind="ctx">
              <form class="f-form f-data-pdf-pager" v-bind="settings.pager">
                <input class="f-input f-data-pdf-page" v-bind="settings.page" />
                <span class="f-span f-data-pdf-total">/ {{ pages }}</span>
              </form>
            </slot>
            <slot v-if="tool.key === 'zoomOut'" name="zoom" v-bind="ctx">
              <span class="f-span f-data-pdf-zoom" v-bind="settings.zoom">{{
                percent
              }}</span>
            </slot>
          </template>
        </template>
      </ToolbarRoot>
    </slot>
    <slot v-if="searchable" name="search" v-bind="ctx">
      <form class="f-form f-data-pdf-search" v-bind="settings.search">
        <input class="f-input f-data-pdf-query" v-bind="settings.query" />
        <span
          class="f-span f-data-pdf-count"
          :data-hits="search.hits"
          v-bind="settings.count"
          >{{ search.hit }} / {{ search.hits }}</span
        >
        <button
          v-for="direction in DIRECTIONS"
          :key="direction"
          class="f-button f-data-pdf-hit"
          v-bind="settings.hit(direction)"
        >
          <slot name="hitLabel" v-bind="{ ...ctx, direction }">
            <span class="f-span">{{ HIT_LABELS[direction] }}</span>
          </slot>
        </button>
      </form>
    </slot>
    <div class="f-group f-data-pdf-body" v-bind="settings.body">
      <slot v-if="outlined" name="outline" v-bind="ctx">
        <div class="f-group f-data-pdf-outline" v-bind="settings.outline">
          <div
            v-for="entry in outline"
            :key="entry.key"
            class="f-group f-data-pdf-row"
            role="treeitem"
            :aria-level="entry.depth + 1"
            :aria-expanded="entry.parent ? entry.open : undefined"
            :data-depth="entry.depth"
            :data-current="entry.current || undefined"
          >
            <button
              v-if="entry.parent"
              class="f-button f-data-pdf-twist"
              v-bind="settings.twist(entry)"
            >
              <slot name="twistLabel" v-bind="{ ...ctx, entry }">
                <span class="f-span">{{
                  entry.open ? PDF_COLLAPSE_LABEL : PDF_EXPAND_LABEL
                }}</span>
              </slot>
            </button>
            <button
              class="f-button f-data-pdf-entry"
              v-bind="settings.entry(entry)"
            >
              <slot name="entry" v-bind="{ ...ctx, entry }">
                <span class="f-span">{{ entry.title }}</span>
              </slot>
            </button>
          </div>
        </div>
      </slot>
      <div class="f-group f-data-pdf-stage" v-bind="settings.stage">
        <KernelProvider
          v-if="drawn && document"
          :key="service.id"
          :kernel="service.context.kernel"
        >
          <DocumentScope :id="document">
            <Stage class="f-data-pdf-pages">
              <template #page>
                <RenderLayer />
                <SearchLayer v-if="searchable" />
                <SelectionLayer v-if="selectable" />
                <AnnotationLayer v-if="annotatable" />
                <LinkLayer v-if="linked" />
                <slot name="layers" v-bind="ctx" />
              </template>
              <template #overlay>
                <SelectionClipboard v-if="selectable" />
                <slot name="overlay" v-bind="ctx" />
              </template>
            </Stage>
          </DocumentScope>
        </KernelProvider>
        <slot v-else-if="status === 'locked'" name="locked" v-bind="ctx">
          <form class="f-form f-data-pdf-unlock" v-bind="settings.unlock">
            <label class="f-label f-data-pdf-field">
              <slot name="passwordLabel" v-bind="ctx">
                <span class="f-span">{{ PDF_PASSWORD_LABEL }}</span>
              </slot>
              <input
                class="f-input f-data-pdf-password"
                v-bind="settings.password"
              />
            </label>
            <button class="f-button f-data-pdf-submit" type="submit">
              <slot name="unlockLabel" v-bind="ctx">
                <span class="f-span">{{ PDF_UNLOCK_LABEL }}</span>
              </slot>
            </button>
          </form>
        </slot>
        <slot v-else-if="status === 'error'" name="error" v-bind="ctx">
          <p
            class="f-p f-data-pdf-notice"
            :data-code="error?.code"
            v-bind="settings.notice"
          >
            {{ PDF_ERROR_LABEL }}
          </p>
        </slot>
        <slot v-else-if="status === 'idle'" name="idle" v-bind="ctx">
          <p class="f-p f-data-pdf-notice" v-bind="settings.notice">
            {{ PDF_IDLE_LABEL }}
          </p>
        </slot>
        <slot v-else name="loading" v-bind="ctx">
          <p class="f-p f-data-pdf-notice" v-bind="settings.notice">
            {{ PDF_LOADING_LABEL }}
          </p>
        </slot>
      </div>
      <Transition name="f-data-pdf-slide">
        <slot v-if="annotated" name="annotations" v-bind="ctx">
          <div
            class="f-group f-data-pdf-annotations"
            v-bind="settings.annotations"
          >
            <div class="f-group f-data-pdf-markers" v-bind="settings.markers">
              <Primitive
                v-for="tool in markers"
                :key="tool.key"
                v-bind="settings.marker(tool)"
              >
                <slot name="markerLabel" v-bind="{ ...ctx, tool }">
                  <span class="f-span">{{ tool.label }}</span>
                </slot>
              </Primitive>
            </div>
            <slot v-if="annotations.length === 0" name="empty" v-bind="ctx">
              <p class="f-p f-data-pdf-empty" v-bind="settings.empty">
                {{ PDF_NO_ANNOTATIONS_LABEL }}
              </p>
            </slot>
            <div v-else class="f-group f-data-pdf-notes" role="list">
              <div
                v-for="annotation in annotations"
                :key="annotation.key"
                class="f-group f-data-pdf-note"
                role="listitem"
                :data-kind="annotation.kind"
                :data-selected="annotation.selected || undefined"
                v-bind="settings.note(annotation)"
              >
                <button
                  class="f-button f-data-pdf-pick"
                  v-bind="settings.pick(annotation)"
                >
                  <slot name="annotation" v-bind="{ ...ctx, annotation }">
                    <span class="f-span f-data-pdf-kind">{{
                      pdfKind(annotation.kind)
                    }}</span>
                    <span class="f-span f-data-pdf-where"
                      >{{ PDF_PAGE_LABEL }} {{ annotation.page }}</span
                    >
                  </slot>
                </button>
                <button
                  class="f-button f-data-pdf-erase"
                  v-bind="settings.erase(annotation)"
                >
                  <slot name="eraseLabel" v-bind="{ ...ctx, annotation }">
                    <span class="f-span">{{ PDF_ERASE_LABEL }}</span>
                  </slot>
                </button>
                <textarea
                  class="f-textarea f-data-pdf-comment"
                  v-bind="settings.comment(annotation)"
                />
              </div>
            </div>
          </div>
        </slot>
      </Transition>
    </div>
  </div>
</template>
