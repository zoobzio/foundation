<script lang="ts">
import type {
  BlockHeroContext,
  BlockHeroEditor,
  BlockHeroEmits,
  BlockHeroPassthrough,
  BlockHeroProps,
  BlockHeroSlots,
} from "../types/components/block-hero";
import type { BlockMedia } from "../types/components/blocks";
import type { Root } from "hast";

import BlockMediaInput from "./block-media-input.vue";
import Editor from "./editor.vue";
import Popover from "./popover.vue";
import { Primitive } from "reka-ui";
import Part from "./primitive.vue";

import {
  computed,
  nextTick,
  onBeforeUnmount,
  reactive,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { EditorService, createEditorState, hast } from "@zoobzio/editor";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_HERO_DRAW, BLOCK_HERO_MEDIA_LABELS } from "../constants/blocks";
import { anchor } from "../utils/link";

/**
 * What a layer over the page is drawn in: a menu or a prompt of the
 * editor stands there, outside the block, and a press in one is no
 * press outside the text.
 */
const LAYER = "[data-reka-popper-content-wrapper]";
</script>

<script setup lang="ts">
const { body, media, actions, draw, editing, pt } =
  defineProps<BlockHeroProps>();

const emit = defineEmits<BlockHeroEmits>();

const el = useTemplateRef<HTMLElement>("el");
const text = useTemplateRef<HTMLElement>("text");
/** What draws the editor: the package's serves `activate` on its `ctx`. */
const surface = useTemplateRef<{ ctx?: { activate?: () => void } }>("editor");
const uid = useId();

const drawn = computed(() => merge(BLOCK_HERO_DRAW, draw));

const links = computed(() => actions ?? []);

/**
 * The editor of the body, while it is being written. It is made as the
 * text is opened and is gone as it is closed, so a block that is only
 * drawn holds none. While it stands the text is its own: the body the
 * block is handed back for each change is what it already holds.
 */
const writer = shallowRef<BlockHeroEditor | null>(null);

const write = (): void => {
  if (!editing || writer.value) return;
  const service = new EditorService<Root, Root>(
    `${uid}-body`,
    {},
    reactive(createEditorState()),
    hast,
  );
  service.load(body);
  service.on("updated", () => {
    emit("edit", { body: service.document });
  });
  writer.value = service;
};

const done = (): void => {
  const service = writer.value;
  if (!service) return;
  writer.value = null;
  service.destroy();
};

/** A press anywhere but in the text, or in a layer over the page, closes it. */
const outside = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (text.value?.contains(target) || target.closest(LAYER)) return;
  done();
};

watch(writer, async (service, _, onCleanup) => {
  if (!service) return;
  document.addEventListener("pointerdown", outside, true);
  onCleanup(() => document.removeEventListener("pointerdown", outside, true));
  // The editor is turned on as it is drawn, with the caret after the
  // text: the click that opened it was a click to write.
  await nextTick();
  if (writer.value !== service) return;
  surface.value?.ctx?.activate?.();
  service.focus("end");
});

watch(
  () => editing,
  (on) => {
    if (!on) done();
  },
);

onBeforeUnmount(done);

/** Whether the popover of the picture is open. */
const picking = ref(false);

const pick = (value: BlockMedia | undefined): void => {
  emit("edit", { media: value });
  picking.value = false;
};

/**
 * What the body's section carries while it can be opened: it is pressed,
 * or reached by the keyboard and entered. A link in the text is not
 * followed: the press is taken before it reaches one.
 */
const opener = computed(() =>
  editing && !writer.value
    ? {
        tabindex: 0,
        onClickCapture: (event: Event) => {
          event.preventDefault();
          event.stopPropagation();
          write();
        },
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== "Enter" || event.target !== event.currentTarget) {
            return;
          }
          event.preventDefault();
          write();
        },
      }
    : {
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          done();
        },
      },
);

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
        v-bind="editing ? opener : {}"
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
