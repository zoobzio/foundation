<script lang="ts">
import type {
  BlockListContext,
  BlockListEmits,
  BlockListEntry,
  BlockListItem,
  BlockListPassthrough,
  BlockListProps,
  BlockListSlots,
} from "../types/components/block-list";
import type { BlockWriterSurface } from "../types/components/blocks";

import Editor from "./editor.vue";
import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import { computed, mergeProps, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useBlockWriters } from "../composables/block-writer";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_LIST_DRAW } from "../constants/blocks";
import {
  blockItems,
  blockKey,
  blockLine,
  blockTime,
  isBlockTree,
} from "../utils/blocks";
import { anchor } from "../utils/link";
</script>

<script setup lang="ts">
const { heading, items, action, draw, editing, pt } =
  defineProps<BlockListProps>();

const emit = defineEmits<BlockListEmits>();

const el = useTemplateRef<HTMLElement>("el");
/** What draws the editor: one at most, of the body being written. */
const surfaces = useTemplateRef<BlockWriterSurface[]>("editor");
/** The element each entry's body stands in, by the entry's key. */
const bodies = new Map<string, HTMLElement>();

const hold = (key: string, body: unknown): void => {
  if (body instanceof HTMLElement) bodies.set(key, body);
  else bodies.delete(key);
};

const drawn = computed(() => merge(BLOCK_LIST_DRAW, draw));

const entries = computed(() =>
  items.map((item, index) => ({
    ...item,
    key: blockKey(item, index),
    ...blockTime(item.time, drawn.value.time),
  })),
);

/** Hands on one entry with what was edited of it, among the others. */
const change = (key: string, over: Partial<BlockListEntry>): void => {
  const index = entries.value.findIndex((entry) => entry.key === key);
  if (index !== -1) emit("edit", { items: blockItems(items, index, over) });
};

/**
 * The writing of a body that is a tree where it is drawn: one editor,
 * over the body of the entry that was pressed.
 */
const {
  writer,
  at: writing,
  done,
  opener,
} = useBlockWriters({
  editing: () => editing,
  tree: (key) => {
    const body = entries.value.find((entry) => entry.key === key)?.body;
    return isBlockTree(body) ? body : undefined;
  },
  change: (key, tree) => {
    change(key, { body: tree });
  },
  text: (key) => bodies.get(key),
  surface: () => surfaces.value?.[0] ?? null,
});

/**
 * What the element of one plain text of an entry carries while the
 * block is edited. A text that was emptied is taken away, but for the
 * title, which an entry is not without.
 */
const line = (
  item: BlockListItem,
  field: "eyebrow" | "title" | "subtitle" | "body" | "footer",
): Record<string, unknown> => {
  if (!editing) return {};
  const value = item[field];
  return blockLine(typeof value === "string" ? value : undefined, (text) => {
    if (text || field !== "title") {
      change(item.key, { [field]: text || undefined });
    }
  });
};

const headline = computed(() =>
  editing
    ? blockLine(heading, (text) => {
        emit("edit", { heading: text || undefined });
      })
    : {},
);

const settings = usePassthrough<BlockListPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    items: {},
    item: () => ({}),
    link: (item) => anchor(item.link),
    body: (item) => ({
      as: ProsaryDocument,
      tree: isBlockTree(item.body) ? item.body : { type: "root", children: [] },
    }),
    action: anchor(action, action?.disabled),
    editor: (service) => ({ as: Editor, service }),
  },
}));

/**
 * The editor as it is drawn: the component, and what it is handed. A
 * template ref is held on it, so it is drawn here and not through the
 * part's own primitive.
 */
const written = computed(() => {
  if (!writer.value) return null;
  const { as, ...props } = settings.value.editor(writer.value);
  return { as, props };
});

const ctx = useContext<BlockListContext>("block-list", () => ({
  heading,
  items: entries.value,
  action,
  draw: drawn.value,
  editing: editing === true,
  editor: writer.value,
  writing: writing.value,
  done,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockListSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-list"
    :data-ordered="drawn.ordered || undefined"
    :data-editing="editing || undefined"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-list-heading"
        v-bind="mergeProps(headline, { ...settings.heading })"
      >
        {{ heading }}
      </h2>
    </slot>
    <component
      :is="drawn.ordered ? 'ol' : 'ul'"
      :class="[drawn.ordered ? 'f-ol' : 'f-ul', 'f-block-list-items']"
      v-bind="settings.items"
    >
      <li
        v-for="item in entries"
        :key="item.key"
        class="f-li f-block-list-item"
        :data-key="item.key"
        v-bind="settings.item(item)"
      >
        <slot name="item" v-bind="{ ...ctx, item }">
          <slot name="time" v-bind="{ ...ctx, item }">
            <time
              v-if="item.datetime"
              class="f-time f-block-list-time"
              :datetime="item.datetime"
            >
              {{ item.time }}
            </time>
          </slot>
          <slot name="eyebrow" v-bind="{ ...ctx, item }">
            <p
              v-if="item.eyebrow"
              class="f-p f-block-list-eyebrow"
              v-bind="line(item, 'eyebrow')"
            >
              {{ item.eyebrow }}
            </p>
          </slot>
          <slot name="title" v-bind="{ ...ctx, item }">
            <h3 v-if="item.link && !editing" class="f-h3 f-block-list-title">
              <Primitive class="f-anchor" v-bind="settings.link(item)">
                {{ item.title }}
              </Primitive>
            </h3>
            <!-- The title as text alone: all its element holds, so it is written there. -->
            <h3
              v-else
              class="f-h3 f-block-list-title"
              :data-linked="item.link ? '' : undefined"
              v-bind="line(item, 'title')"
            >
              {{ item.title }}
            </h3>
          </slot>
          <slot name="subtitle" v-bind="{ ...ctx, item }">
            <p
              v-if="item.subtitle"
              class="f-p f-block-list-subtitle"
              v-bind="line(item, 'subtitle')"
            >
              {{ item.subtitle }}
            </p>
          </slot>
          <slot name="body" v-bind="{ ...ctx, item }">
            <div
              v-if="isBlockTree(item.body)"
              :ref="(body) => hold(item.key, body)"
              class="f-group f-block-list-body"
              :data-editable="editing || undefined"
              :data-writing="writing === item.key ? '' : undefined"
              v-bind="opener(item.key)"
            >
              <component
                :is="written.as"
                v-if="written && writing === item.key"
                ref="editor"
                v-bind="written.props"
              />
              <Part v-else v-bind="settings.body(item)" />
            </div>
            <p
              v-else-if="item.body"
              class="f-p f-block-list-body"
              v-bind="line(item, 'body')"
            >
              {{ item.body }}
            </p>
          </slot>
          <slot name="footer" v-bind="{ ...ctx, item }">
            <p
              v-if="item.footer"
              class="f-p f-block-list-footer"
              v-bind="line(item, 'footer')"
            >
              {{ item.footer }}
            </p>
          </slot>
        </slot>
      </li>
    </component>
    <slot name="action" v-bind="ctx">
      <Primitive
        v-if="action"
        class="f-anchor f-block-list-action"
        v-bind="settings.action"
      >
        <slot name="actionLabel" v-bind="ctx">
          {{ action.label }}
        </slot>
      </Primitive>
    </slot>
  </section>
</template>
