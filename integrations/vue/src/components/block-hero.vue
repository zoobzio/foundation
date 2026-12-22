<script lang="ts">
import type {
  BlockHeroContext,
  BlockHeroEmits,
  BlockHeroPassthrough,
  BlockHeroProps,
  BlockHeroSlots,
} from "../types/components/block-hero";
import type {
  BlockMedia,
  BlockWriterSurface,
} from "../types/components/blocks";

import BlockMediaInput from "./block-media-input.vue";
import Editor from "./editor.vue";
import Popover from "./popover.vue";
import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import { computed, ref, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useBlockWriter } from "../composables/block-writer";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_HERO_DRAW, BLOCK_HERO_MEDIA_LABELS } from "../constants/blocks";
import { anchor } from "../utils/link";
</script>

<script setup lang="ts">
const { body, media, actions, draw, editing, pt } =
  defineProps<BlockHeroProps>();

const emit = defineEmits<BlockHeroEmits>();

const el = useTemplateRef<HTMLElement>("el");
const text = useTemplateRef<HTMLElement>("text");
/** What draws the editor: the package's serves `activate` on its `ctx`. */
const surface = useTemplateRef<BlockWriterSurface>("editor");

const drawn = computed(() => merge(BLOCK_HERO_DRAW, draw));

const links = computed(() => actions ?? []);

/**
 * The writing of the body where it is drawn: the editor that opens over
 * the text, and what the body's section carries to open and close it.
 */
const { writer, write, done, opener } = useBlockWriter({
  editing: () => editing,
  tree: () => body,
  change: (tree) => {
    emit("edit", { body: tree });
  },
  text,
  surface,
});

/** Whether the popover of the picture is open. */
const picking = ref(false);

const pick = (value: BlockMedia | undefined): void => {
  emit("edit", { media: value });
  picking.value = false;
};

const settings = usePassthrough<BlockHeroPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    body: { as: ProsaryDocument, tree: body },
    actions: {},
    link: (action) => anchor(action, action.disabled),
    media: { src: media?.src, alt: media?.alt },
    editor: (service) => ({ as: Editor, service }),
    mediaTrigger: (held) => ({
      type: "button",
      "aria-label": BLOCK_HERO_MEDIA_LABELS[held ? "edit" : "add"],
    }),
    mediaPopover: {
      as: Popover,
      open: picking.value,
      "onUpdate:open": (value) => {
        picking.value = value;
      },
    },
    mediaInput: {
      as: BlockMediaInput,
      modelValue: media,
      "onUpdate:modelValue": pick,
    },
  },
}));

/**
 * The editor as it is drawn: the component, and what it is handed. A
 * template ref is held on it, so it is drawn here and not through the
 * part's own primitive.
 */
const writing = computed(() => {
  if (!writer.value) return null;
  const { as, ...props } = settings.value.editor(writer.value);
  return { as, props };
});

const ctx = useContext<BlockHeroContext>("block-hero", () => ({
  body,
  media,
  actions: links.value,
  draw: drawn.value,
  editing: editing === true,
  editor: writer.value,
  picking: picking.value,
  write,
  done,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockHeroSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-hero"
    :data-align="drawn.align"
    :data-media="drawn.media"
    :data-editing="editing || undefined"
    v-bind="settings.root"
  >
    <div class="f-group f-block-hero-content">
      <div
        ref="text"
        class="f-group f-block-hero-body"
        :data-editable="editing || undefined"
        :data-writing="writing ? '' : undefined"
        v-bind="opener"
      >
        <component
          :is="writing.as"
          v-if="writing"
          ref="editor"
          v-bind="writing.props"
        />
        <slot v-else name="body" v-bind="ctx">
          <Part v-bind="settings.body" />
        </slot>
      </div>
      <div
        v-if="links.length || $slots.actions"
        class="f-group f-block-hero-actions"
        v-bind="settings.actions"
      >
        <slot name="actions" v-bind="ctx">
          <Primitive
            v-for="(action, index) in links"
            :key="index"
            class="f-anchor f-block-hero-action"
            v-bind="settings.link(action)"
          >
            <slot name="actionLabel" v-bind="{ ...ctx, action }">
              {{ action.label }}
            </slot>
          </Primitive>
        </slot>
      </div>
    </div>
    <div v-if="editing" class="f-group f-block-hero-showcase">
      <Part v-bind="settings.mediaPopover">
        <template #trigger>
          <button
            class="f-button f-block-hero-media-edit"
            :data-empty="media ? undefined : ''"
            v-bind="settings.mediaTrigger(media)"
          >
            <slot v-if="media || $slots.media" name="media" v-bind="ctx">
              <img class="f-img f-block-hero-media" v-bind="settings.media" />
            </slot>
            <slot v-else name="mediaEmpty" v-bind="ctx">
              <span class="f-span">{{ BLOCK_HERO_MEDIA_LABELS.add }}</span>
            </slot>
          </button>
        </template>
        <template #content>
          <slot name="mediaInput" v-bind="ctx">
            <Part v-bind="settings.mediaInput" />
          </slot>
        </template>
      </Part>
    </div>
    <div
      v-else-if="media || $slots.media"
      class="f-group f-block-hero-showcase"
    >
      <slot name="media" v-bind="ctx">
        <img class="f-img f-block-hero-media" v-bind="settings.media" />
      </slot>
    </div>
  </section>
</template>
