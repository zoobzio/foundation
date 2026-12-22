<script lang="ts">
import type {
  BlockCard,
  BlockCardItem,
  BlockCardsContext,
  BlockCardsEmits,
  BlockCardsPassthrough,
  BlockCardsProps,
  BlockCardsSlots,
} from "../types/components/block-cards";
import type { BlockWriterSurface } from "../types/components/blocks";

import BlockMediaInput from "./block-media-input.vue";
import Editor from "./editor.vue";
import Popover from "./popover.vue";
import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import { computed, mergeProps, ref, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useBlockWriters } from "../composables/block-writer";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_CARDS_DRAW, BLOCK_MEDIA_LABELS } from "../constants/blocks";
import { blockItems, blockKey, blockLine, isBlockTree } from "../utils/blocks";
import { anchor } from "../utils/link";
</script>

<script setup lang="ts">
const { heading, items, action, draw, editing, pt } =
  defineProps<BlockCardsProps>();

const emit = defineEmits<BlockCardsEmits>();

const el = useTemplateRef<HTMLElement>("el");
/** What draws the editor: one at most, of the body being written. */
const surfaces = useTemplateRef<BlockWriterSurface[]>("editor");
/** The element each card's body stands in, by the card's key. */
const bodies = new Map<string, HTMLElement>();

const hold = (key: string, body: unknown): void => {
  if (body instanceof HTMLElement) bodies.set(key, body);
  else bodies.delete(key);
};

const drawn = computed(() => merge(BLOCK_CARDS_DRAW, draw));

const cards = computed(() =>
  items.map((item, index) => ({ ...item, key: blockKey(item, index) })),
);

/** Hands on one card with what was edited of it, among the others. */
const change = (key: string, over: Partial<BlockCard>): void => {
  const index = cards.value.findIndex((card) => card.key === key);
  if (index !== -1) emit("edit", { items: blockItems(items, index, over) });
};

/**
 * The writing of a body that is a tree where it is drawn: one editor,
 * over the body of the card that was pressed.
 */
const {
  writer,
  at: writing,
  done,
  opener,
} = useBlockWriters({
  editing: () => editing,
  tree: (key) => {
    const body = cards.value.find((card) => card.key === key)?.body;
    return isBlockTree(body) ? body : undefined;
  },
  change: (key, tree) => {
    change(key, { body: tree });
  },
  text: (key) => bodies.get(key),
  surface: () => surfaces.value?.[0] ?? null,
});

/** The key of the card whose picture's popover is open. */
const picking = ref<string | null>(null);

/**
 * What the element of one plain text of a card carries while the block
 * is edited. A text that was emptied is taken away, but for the title,
 * which a card is not without.
 */
const line = (
  item: BlockCardItem,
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

const settings = usePassthrough<BlockCardsPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    heading: {},
    items: {},
    card: () => ({}),
    media: (item) => ({ src: item.media?.src, alt: item.media?.alt }),
    link: (item) => anchor(item.link),
    body: (item) => ({
      as: ProsaryDocument,
      tree: isBlockTree(item.body) ? item.body : { type: "root", children: [] },
    }),
    action: anchor(action, action?.disabled),
    editor: (service) => ({ as: Editor, service }),
    mediaTrigger: (item) => ({
      type: "button",
      "aria-label": BLOCK_MEDIA_LABELS[item.media ? "edit" : "add"],
    }),
    mediaPopover: (item) => ({
      as: Popover,
      open: picking.value === item.key,
      "onUpdate:open": (value) => {
        picking.value = value ? item.key : null;
      },
    }),
    mediaInput: (item) => ({
      as: BlockMediaInput,
      modelValue: item.media,
      "onUpdate:modelValue": (value) => {
        change(item.key, { media: value });
        picking.value = null;
      },
    }),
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

const ctx = useContext<BlockCardsContext>("block-cards", () => ({
  heading,
  items: cards.value,
  action,
  draw: drawn.value,
  editing: editing === true,
  editor: writer.value,
  writing: writing.value,
  picking: picking.value,
  done,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockCardsSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-cards"
    :data-columns="drawn.columns"
    :data-media="drawn.media"
    :data-editing="editing || undefined"
    v-bind="settings.root"
  >
    <slot name="heading" v-bind="ctx">
      <h2
        v-if="heading"
        class="f-h2 f-block-cards-heading"
        v-bind="mergeProps(headline, { ...settings.heading })"
      >
        {{ heading }}
      </h2>
    </slot>
    <ul class="f-ul f-block-cards-items" v-bind="settings.items">
      <li v-for="item in cards" :key="item.key" class="f-li f-block-cards-item">
        <slot name="card" v-bind="{ ...ctx, item }">
          <article
            class="f-article f-block-card"
            :data-key="item.key"
            v-bind="settings.card(item)"
          >
            <slot name="media" v-bind="{ ...ctx, item }">
              <Part v-if="editing" v-bind="settings.mediaPopover(item)">
                <template #trigger>
                  <button
                    class="f-button f-block-card-media-edit"
                    :data-empty="item.media ? undefined : ''"
                    v-bind="settings.mediaTrigger(item)"
                  >
                    <img
                      v-if="item.media"
                      class="f-img f-block-card-media"
                      v-bind="settings.media(item)"
                    />
                    <slot v-else name="mediaEmpty" v-bind="{ ...ctx, item }">
                      <span class="f-span">{{ BLOCK_MEDIA_LABELS.add }}</span>
                    </slot>
                  </button>
                </template>
                <template #content>
                  <Part v-bind="settings.mediaInput(item)" />
                </template>
              </Part>
              <img
                v-else-if="item.media"
                class="f-img f-block-card-media"
                v-bind="settings.media(item)"
              />
            </slot>
            <slot name="eyebrow" v-bind="{ ...ctx, item }">
              <p
                v-if="item.eyebrow"
                class="f-p f-block-card-eyebrow"
                v-bind="line(item, 'eyebrow')"
              >
                {{ item.eyebrow }}
              </p>
            </slot>
            <slot name="title" v-bind="{ ...ctx, item }">
              <h3 v-if="item.link && !editing" class="f-h3 f-block-card-title">
                <Primitive class="f-anchor" v-bind="settings.link(item)">
                  {{ item.title }}
                </Primitive>
              </h3>
              <!-- The title as text alone: all its element holds, so it is written there. -->
              <h3
                v-else
                class="f-h3 f-block-card-title"
                :data-linked="item.link ? '' : undefined"
                v-bind="line(item, 'title')"
              >
                {{ item.title }}
              </h3>
            </slot>
            <slot name="subtitle" v-bind="{ ...ctx, item }">
              <p
                v-if="item.subtitle"
                class="f-p f-block-card-subtitle"
                v-bind="line(item, 'subtitle')"
              >
                {{ item.subtitle }}
              </p>
            </slot>
            <slot name="body" v-bind="{ ...ctx, item }">
              <div
                v-if="isBlockTree(item.body)"
                :ref="(body) => hold(item.key, body)"
                class="f-group f-block-card-body"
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
                class="f-p f-block-card-body"
                v-bind="line(item, 'body')"
              >
                {{ item.body }}
              </p>
            </slot>
            <slot name="footer" v-bind="{ ...ctx, item }">
              <p
                v-if="item.footer"
                class="f-p f-block-card-footer"
                v-bind="line(item, 'footer')"
              >
                {{ item.footer }}
              </p>
            </slot>
          </article>
        </slot>
      </li>
    </ul>
    <slot name="action" v-bind="ctx">
      <Primitive
        v-if="action"
        class="f-anchor f-block-cards-action"
        v-bind="settings.action"
      >
        <slot name="actionLabel" v-bind="ctx">
          {{ action.label }}
        </slot>
      </Primitive>
    </slot>
  </section>
</template>
