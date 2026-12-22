<script lang="ts">
import type {
  BlockProseContext,
  BlockProseEmits,
  BlockProsePassthrough,
  BlockProseProps,
  BlockProseSlots,
} from "../types/components/block-prose";
import type { BlockWriterSurface } from "../types/components/blocks";

import Editor from "./editor.vue";
import Primitive from "./primitive.vue";
import Toc from "./toc.vue";

import { computed, useTemplateRef } from "vue";
import { ProsaryDocument } from "@prosary/vue";
import { merge } from "@zoobzio/blocks";
import { useBlockWriter } from "../composables/block-writer";
import { useContext } from "../composables/context";
import { usePassthrough } from "../composables/passthrough";
import { BLOCK_PROSE_DRAW } from "../constants/blocks";
import { tocEntries } from "../utils/toc";
</script>

<script setup lang="ts">
const { tree, draw, editing, pt } = defineProps<BlockProseProps>();

const emit = defineEmits<BlockProseEmits>();

const el = useTemplateRef<HTMLElement>("el");
const text = useTemplateRef<HTMLElement>("text");
/** What draws the editor: the package's serves `activate` on its `ctx`. */
const surface = useTemplateRef<BlockWriterSurface>("editor");

const drawn = computed(() => merge(BLOCK_PROSE_DRAW, draw));

/* The headings the text has, where the draw asks for its contents. */
const entries = computed(() => (drawn.value.toc ? tocEntries(tree) : []));

/**
 * The writing of the text where it is drawn: the editor that opens over
 * it, and what the text's element carries to open and close it.
 */
const { writer, write, done, opener } = useBlockWriter({
  editing: () => editing,
  tree: () => tree,
  change: (written) => {
    emit("edit", { tree: written });
  },
  text,
  surface,
});

const settings = usePassthrough<BlockProsePassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    document: { as: ProsaryDocument, tree },
    toc: { as: Toc, entries: entries.value },
    editor: (service) => ({ as: Editor, service }),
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

const ctx = useContext<BlockProseContext>("block-prose", () => ({
  tree,
  draw: drawn.value,
  entries: entries.value,
  editing: editing === true,
  editor: writer.value,
  write,
  done,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });
defineSlots<BlockProseSlots>();
</script>

<template>
  <section
    ref="el"
    class="f-section f-block f-block-prose"
    :data-width="drawn.width"
    :data-toc="entries.length ? '' : undefined"
    :data-editing="editing || undefined"
    v-bind="settings.root"
  >
    <aside v-if="entries.length" class="f-aside f-block-prose-toc">
      <slot name="toc" v-bind="ctx">
        <Primitive v-bind="settings.toc" />
      </slot>
    </aside>
    <!--
      The text's own element, with its contents and while it is edited:
      it stands whether a heading comes or goes as the text is written,
      so the editor in it is not drawn anew.
    -->
    <div
      v-if="entries.length || editing"
      ref="text"
      class="f-group f-block-prose-body"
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
      <slot v-else name="document" v-bind="ctx">
        <Primitive v-bind="settings.document" />
      </slot>
    </div>
    <slot v-else name="document" v-bind="ctx">
      <Primitive v-bind="settings.document" />
    </slot>
  </section>
</template>
