<script lang="ts">
import type {
  BlockEditing,
  BlockEditorCard,
  BlockEditorContext,
  BlockEditorEmits,
  BlockEditorForm,
  BlockEditorPassthrough,
  BlockEditorProps,
  BlockEditorSlots,
} from "../types/components/block-editor";
import type {
  BlockRenderers,
  BlocksPassthrough,
} from "../types/components/blocks";
import type { Offer } from "@zoobzio/blocks";

import Blocks from "./blocks.vue";
import Dialog from "./dialog.vue";
import Form from "./form.vue";
import Primitive from "./primitive.vue";

import { computed, reactive, ref, shallowRef, useTemplateRef } from "vue";
import type { Draft } from "@zoobzio/form";

import { FormService, createFormState } from "@zoobzio/form";
import { useContext } from "../composables/context";
import { useDrag } from "../composables/drag";
import { useServiceEmits } from "../composables/events";
import { usePassthrough } from "../composables/passthrough";
import { layer } from "../utils/passthrough";
import {
  BLOCK_DRAW_SCHEMAS,
  BLOCK_EDITOR_ADD_LABEL,
  BLOCK_EDITOR_CANCEL_LABEL,
  BLOCK_EDITOR_DESCRIPTIONS,
  BLOCK_EDITOR_EDIT_LABEL,
  BLOCK_EDITOR_EMPTY_LABEL,
  BLOCK_EDITOR_EVENTS,
  BLOCK_EDITOR_GROUP_LABELS,
  BLOCK_EDITOR_PICKER_DESCRIPTION,
  BLOCK_EDITOR_PICKER_TITLE,
  BLOCK_EDITOR_REMOVE_LABEL,
  BLOCK_EDITOR_SAVE_LABEL,
  BLOCK_EDITOR_SAVING_LABEL,
} from "../constants/blocks";
import {
  blockDraft,
  blockFormConfig,
  blockFormData,
  blockPatch,
  blockRenderers,
} from "../utils/blocks";

/** What a failure says: an error's message, or the thing as a string. */
const messageOf = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);
</script>

<script setup lang="ts">
const { service, renderers, labels, pt } = defineProps<BlockEditorProps>();

const emit = defineEmits<BlockEditorEmits>();

useServiceEmits(service, BLOCK_EDITOR_EVENTS, emit);

const el = useTemplateRef<HTMLDivElement>("el");

/** What an adapter is called: its label, or else its type. */
const nameOf = (offer: Offer): string =>
  typeof offer.label === "string" ? offer.label : offer.type;

const cards = computed<BlockEditorCard[]>(() =>
  service.resolved.map((block) => {
    const offer = service.roster.find(({ type }) => type === block.type);
    return {
      ...block,
      offer: offer ?? null,
      label: offer ? nameOf(offer) : block.type,
    };
  }),
);

/** The card of a block, by its id: one, or none, for a `v-for` to bind. */
const cardOf = (id: string): BlockEditorCard[] =>
  cards.value.filter((card) => card.id === id);

const drag = useDrag(
  () => service.blocks.map((block) => block.id),
  (id, to) => {
    service.move(
      id,
      service.blocks.findIndex((block) => block.id === to),
    );
  },
  { handle: true },
);

/** Whether the picker is open. */
const picking = ref(false);
/** Where the block the picker is open for goes: a place, or the end. */
const place = ref<number | null>(null);
/** The block being added or edited, while its dialog is open. */
const editing = shallowRef<BlockEditing | null>(null);
/** The block the dialog is of, or was, so it keeps its text as it closes. */
const shown = shallowRef<BlockEditing | null>(null);

/**
 * A fetch no one awaits: a block's failure is in its entry and its
 * event, and its row draws it.
 */
const quietly = (work: Promise<unknown>): void => {
  work.catch(() => {});
};

/**
 * Stores what a block's form holds, and closes its dialog: the form
 * calls it once what it holds passed the schemas. The block is fetched for
 * its new payload, so it is drawn anew whether it is watched or not.
 */
const commit = (held: BlockEditing, data: Draft<BlockEditorForm>): void => {
  if (held.id === null) {
    const block = service.insert(
      blockDraft(held.offer.type, data),
      held.index ?? undefined,
    );
    quietly(service.refresh(block.id));
  } else {
    service.update(held.id, blockPatch(data));
    quietly(service.refresh(held.id));
  }
  editing.value = null;
};

/**
 * Opens the dialog of a block: a new one of an adapter's type, or one
 * that is held. Its form is derived from the adapter's schema and the
 * renderer's; where neither derives, the dialog says why.
 */
const open = (
  offer: Offer,
  block?: { id: string; payload: unknown; draw?: object },
): void => {
  const held: BlockEditing = {
    mode: block ? "edit" : "add",
    id: block?.id ?? null,
    index: block ? null : place.value,
    offer,
    label: nameOf(offer),
    form: null,
    error: null,
  };
  try {
    const schemas = blockRenderers(BLOCK_DRAW_SCHEMAS, renderers);
    const config = blockFormConfig(offer, schemas[offer.renderer]?.draw, {
      ...BLOCK_EDITOR_GROUP_LABELS,
      ...labels,
    });
    const form = new FormService<BlockEditorForm>(
      `${service.id}-block`,
      config,
      reactive(createFormState(config)),
      {
        submit: async ({ payload }) => {
          commit(held, payload);
        },
      },
    );
    if (block) form.update(blockFormData(block));
    held.form = form;
  } catch (cause) {
    held.error = messageOf(cause);
  }
  picking.value = false;
  shown.value = held;
  editing.value = held;
};

const pick = (index?: number): void => {
  place.value = index ?? null;
  picking.value = true;
};

/**
 * The place after a block, where it has a block after it: one, or none,
 * for a `v-for` to bind. The last block has none: the footer adds there.
 */
const placeAfter = (id: string): number[] => {
  const index = service.blocks.findIndex((block) => block.id === id);
  return index >= 0 && index < service.blocks.length - 1 ? [index + 1] : [];
};

const add = (offer: Offer): void => {
  open(offer);
};

const edit = (id: string): void => {
  const block = service.find(id);
  const offer = service.roster.find(({ type }) => type === block?.type);
  if (block && offer) open(offer, block);
};

const remove = (id: string): void => {
  service.remove(id);
};

const cancel = (): void => {
  picking.value = false;
  editing.value = null;
};

const settings = usePassthrough<BlockEditorPassthrough>(() => ({
  pt,
  recipes: {
    root: {},
    blocks: { as: Blocks, service, renderers, editing: true },
    row: () => ({}),
    bar: () => ({}),
    edit: (card) => ({
      type: "button",
      disabled: !card.offer,
      onClick: () => edit(card.id),
    }),
    remove: (card) => ({ type: "button", onClick: () => remove(card.id) }),
    insert: (card) => ({
      type: "button",
      onClick: () => pick(placeAfter(card.id)[0]),
    }),
    add: { type: "button", onClick: () => pick() },
    picker: {
      as: Dialog,
      open: picking.value,
      title: BLOCK_EDITOR_PICKER_TITLE,
      description: BLOCK_EDITOR_PICKER_DESCRIPTION,
      "onUpdate:open": (value) => {
        picking.value = value;
      },
    },
    offer: (offer) => ({ type: "button", onClick: () => add(offer) }),
    dialog: (held) => ({
      as: Dialog,
      open: editing.value !== null,
      title: held.label,
      description:
        held.offer.description ?? BLOCK_EDITOR_DESCRIPTIONS[held.mode],
      "onUpdate:open": (value) => {
        if (!value) editing.value = null;
      },
    }),
    form: (form) => ({ as: Form, service: form }),
  },
}));

/**
 * The passthrough of the blocks: each row is what is dragged and dropped
 * on, under the `row` part, and under whatever the `blocks` part hands
 * the blocks of its own.
 */
const rows = computed(() =>
  layer<BlocksPassthrough>(settings.value.blocks.pt, {
    block: (block) => {
      const [card] = cardOf(block.id);
      const { class: given, ...row } = card ? settings.value.row(card) : {};
      return {
        ...drag.itemAttrs(block.id),
        ...row,
        class: [
          "f-block-editor-row",
          {
            "f-block-editor-dragging": drag.isDragging(block.id),
            "f-block-editor-drop-before":
              drag.dropSideFor(block.id) === "before",
            "f-block-editor-drop-after": drag.dropSideFor(block.id) === "after",
          },
          given,
        ],
      };
    },
  }),
);

const ctx = useContext<BlockEditorContext>("block-editor", () => ({
  blocks: service,
  cards: cards.value,
  offers: service.roster,
  picking: picking.value,
  editing: editing.value,
  pick,
  add,
  edit,
  remove,
  cancel,
  el: el.value,
  settings: settings.value,
}));

defineExpose({ ctx });

const slots = defineSlots<BlockEditorSlots>();
</script>

<template>
  <div ref="el" class="f-group f-block-editor" v-bind="settings.root">
    <Primitive v-bind="settings.blocks" :pt="rows">
      <template #blockPrepend="{ block }">
        <div
          v-for="card in cardOf(block.id)"
          :key="card.id"
          class="f-group f-block-editor-bar"
          role="toolbar"
          :aria-label="card.label"
          v-bind="settings.bar(card)"
        >
          <slot name="bar" v-bind="{ ...ctx, card }">
            <span
              class="f-span f-block-editor-handle"
              v-bind="drag.handleAttrs(card.id)"
            >
              <slot name="handle" v-bind="{ ...ctx, card }" />
            </span>
            <span class="f-span f-block-editor-label">
              <slot name="cardLabel" v-bind="{ ...ctx, card }">
                {{ card.label }}
              </slot>
            </span>
            <button
              class="f-button f-block-editor-edit"
              v-bind="settings.edit(card)"
            >
              <slot name="editLabel" v-bind="{ ...ctx, card }">
                {{ BLOCK_EDITOR_EDIT_LABEL }}
              </slot>
            </button>
            <button
              class="f-button f-block-editor-remove"
              v-bind="settings.remove(card)"
            >
              <slot name="removeLabel" v-bind="{ ...ctx, card }">
                {{ BLOCK_EDITOR_REMOVE_LABEL }}
              </slot>
            </button>
          </slot>
        </div>
      </template>
      <template #blockAppend="{ block }">
        <template v-for="card in cardOf(block.id)" :key="card.id">
          <slot
            v-for="index in placeAfter(card.id)"
            name="between"
            v-bind="{ ...ctx, card, index }"
          >
            <div class="f-group f-block-editor-between">
              <button
                class="f-button f-block-editor-insert"
                v-bind="settings.insert(card)"
              >
                <slot name="insertLabel" v-bind="{ ...ctx, card, index }">
                  {{ BLOCK_EDITOR_ADD_LABEL }}
                </slot>
              </button>
            </div>
          </slot>
        </template>
      </template>
      <template v-if="slots.pending" #pending="scope">
        <slot name="pending" v-bind="scope" />
      </template>
      <template v-if="slots.failed" #failed="scope">
        <slot name="failed" v-bind="scope" />
      </template>
      <template #empty>
        <slot name="empty" v-bind="ctx">
          <p class="f-p f-block-editor-empty">{{ BLOCK_EDITOR_EMPTY_LABEL }}</p>
        </slot>
      </template>
    </Primitive>

    <slot name="footer" v-bind="ctx">
      <div class="f-group f-block-editor-footer">
        <button class="f-button f-block-editor-add" v-bind="settings.add">
          <slot name="addLabel" v-bind="ctx">
            {{ BLOCK_EDITOR_ADD_LABEL }}
          </slot>
        </button>
      </div>
    </slot>

    <Primitive v-bind="settings.picker">
      <ul class="f-ul f-block-editor-offers">
        <li
          v-for="offer in service.roster"
          :key="offer.type"
          class="f-li f-block-editor-offers-item"
        >
          <button
            class="f-button f-block-editor-offer"
            :data-type="offer.type"
            v-bind="settings.offer(offer)"
          >
            <slot name="offer" v-bind="{ ...ctx, offer }">
              <span class="f-span f-block-editor-offer-label">
                {{ nameOf(offer) }}
              </span>
              <span
                v-if="offer.description"
                class="f-span f-block-editor-offer-description"
              >
                {{ offer.description }}
              </span>
            </slot>
          </button>
        </li>
      </ul>
    </Primitive>

    <Primitive v-if="shown" v-bind="settings.dialog(shown)">
      <template v-if="editing">
        <Primitive v-if="editing.form" v-bind="settings.form(editing.form)">
          <template #footer="{ form, settings: part }">
            <div class="f-group f-data-form-footer">
              <button
                type="button"
                class="f-button f-block-editor-cancel"
                @click="cancel()"
              >
                <slot name="cancelLabel" v-bind="ctx">
                  {{ BLOCK_EDITOR_CANCEL_LABEL }}
                </slot>
              </button>
              <button
                class="f-button f-data-form-submit f-block-editor-save"
                v-bind="part.submit"
              >
                <slot name="saveLabel" v-bind="ctx">
                  {{
                    form.submitting
                      ? BLOCK_EDITOR_SAVING_LABEL
                      : BLOCK_EDITOR_SAVE_LABEL
                  }}
                </slot>
              </button>
            </div>
          </template>
        </Primitive>
        <slot v-else name="underivable" v-bind="ctx">
          <p class="f-p f-block-editor-error" role="alert">
            {{ editing.error }}
          </p>
        </slot>
      </template>
    </Primitive>
  </div>
</template>
