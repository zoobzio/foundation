import type { BlocksProps, BlocksSlots, BlockRenderers } from "./blocks";
import type { DialogEmits, DialogProps } from "./dialog";
import type { FormProps } from "./form";
import type { Definition } from "../definition";
import type {
  Passthrough,
  PassthroughIter,
  PT,
  Rendered,
  RenderedIter,
} from "../passthrough";
import type { Events, Offer, Resolved, Service } from "@zoobzio/blocks";
import type { Service as FormService } from "@zoobzio/form";
import type { Text } from "@zoobzio/kit";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  LiHTMLAttributes,
  OlHTMLAttributes,
  VNode,
} from "vue";

/**
 * What the form of one block edits: the block's `payload`, as its
 * adapter's schema reads it, and its `draw`, as its renderer's schema
 * does. The form holds them nested as the block does, so what it yields
 * is what the block stores.
 */
export type BlockEditorForm = {
  payload: Record<string, unknown>;
  draw?: Record<string, unknown>;
};

/**
 * One block as the editor lists it: the block as the service resolves it,
 * the adapter its type names, where there is one, and what it is called,
 * the adapter's label or else its type.
 */
export type BlockEditorCard = Resolved & {
  offer: Offer | null;
  label: string;
};

/**
 * A block being added or edited, while its dialog is open. `id` is the
 * block's, or nothing for one being added. `form` is the form of the
 * block, derived from its adapter's schema and its renderer's; where one
 * cannot be derived there is none, and `error` says why.
 */
export type BlockEditing = {
  mode: "add" | "edit";
  id: string | null;
  offer: Offer;
  label: string;
  form: FormService<BlockEditorForm> | null;
  error: string | null;
};

/**
 * The parts of the block editor that accept passthrough. `root` holds
 * the `panel`, where the blocks are listed, and the `preview`, where they
 * are drawn. In the panel: `add` is the button that opens the picker,
 * `cards` the list, and per block `card` its row, `edit` and `remove` its
 * buttons. `blocks` is the blocks component the preview renders, another
 * through `as`. `picker` is the dialog the adapters on offer are listed
 * in, each an `offer` button. `dialog` is the dialog a block is added or
 * edited in, built for the block it is of, and `form` the form component in it, built per block from
 * the block's form service.
 */
export type BlockEditorPassthrough = {
  root: Passthrough<HTMLAttributes>;
  panel: Passthrough<HTMLAttributes>;
  add: Passthrough<ButtonHTMLAttributes>;
  cards: Passthrough<OlHTMLAttributes>;
  card: PassthroughIter<BlockEditorCard, LiHTMLAttributes>;
  edit: PassthroughIter<BlockEditorCard, ButtonHTMLAttributes>;
  remove: PassthroughIter<BlockEditorCard, ButtonHTMLAttributes>;
  preview: Passthrough<HTMLAttributes>;
  blocks: Rendered<BlocksProps>;
  picker: Rendered<DialogProps, DialogEmits>;
  offer: PassthroughIter<Offer, ButtonHTMLAttributes>;
  dialog: RenderedIter<BlockEditing, DialogProps, DialogEmits>;
  form: RenderedIter<FormService<BlockEditorForm>, FormProps<BlockEditorForm>>;
};

/**
 * Props of the block editor: the headless blocks service, the renderers
 * over the package's own, the names of a form's two groups, and
 * passthrough. The editor owns no list: it
 * edits the service's, and the app stores it. The service's state
 * container must be reactive for the editor to update.
 */
export type BlockEditorProps = {
  service: Service;
  renderers?: BlockRenderers;
  /**
   * What the two groups of a block's form are called: the block's
   * `payload`, and its `draw`.
   */
  labels?: { payload?: Text; draw?: Text };
  pt?: PT<BlockEditorPassthrough>;
};

/**
 * Emits of the block editor: the service's domain events, relayed with
 * the service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc`
 * must fold the emit keys statically for `defineEmits`.
 */
export type BlockEditorEmits = {
  inserted: Events["inserted"];
  moved: Events["moved"];
  removed: Events["removed"];
  updated: Events["updated"];
  fetched: Events["fetched"];
  failed: Events["failed"];
};

/**
 * The block editor view model, served to `defineExpose` and the slots.
 */
export type BlockEditorContext = {
  blocks: Service;
  /** The blocks in order, each with its adapter and what it is called. */
  cards: BlockEditorCard[];
  /** The adapters on offer, as the picker lists them. */
  offers: readonly Offer[];
  /** Whether the picker is open. */
  picking: boolean;
  /** The block being added or edited, while its dialog is open. */
  editing: BlockEditing | null;
  /** Opens the picker. */
  pick: () => void;
  /** Opens the dialog of a new block of an adapter's type. */
  add: (offer: Offer) => void;
  /** Opens the dialog of a block that is held. */
  edit: (id: string) => void;
  /** Takes a block out. */
  remove: (id: string) => void;
  /** Closes the dialog and the picker, with nothing stored. */
  cancel: () => void;
  el: HTMLDivElement | null;
  settings: BlockEditorPassthrough;
};

/** The context of a slot of one card. */
export type BlockEditorCardContext = BlockEditorContext & {
  card: BlockEditorCard;
};

/** The context of a slot of one adapter on offer. */
export type BlockEditorOfferContext = BlockEditorContext & { offer: Offer };

/**
 * Slots of the block editor. `header` replaces what stands over the
 * list, the add button by default, and `addLabel` its text. Per block:
 * `card` replaces the row whole, `handle` fills the grip a row is dragged
 * by, `cardLabel` replaces what the block is called, and `editLabel` and
 * `removeLabel` the text of its buttons. `empty` is what the panel shows
 * with no block. `offer` replaces what an adapter is listed as in the
 * picker. `cancelLabel` and `saveLabel` are the text of the buttons under
 * a block's form, and `underivable` what the dialog shows for a block no
 * form can be derived for. `pending` and `failed` are the preview's, as
 * the blocks' own.
 */
export type BlockEditorSlots = {
  header?: (props: BlockEditorContext) => VNode[];
  addLabel?: (props: BlockEditorContext) => VNode[];
  card?: (props: BlockEditorCardContext) => VNode[];
  handle?: (props: BlockEditorCardContext) => VNode[];
  cardLabel?: (props: BlockEditorCardContext) => VNode[];
  editLabel?: (props: BlockEditorCardContext) => VNode[];
  removeLabel?: (props: BlockEditorCardContext) => VNode[];
  empty?: (props: BlockEditorContext) => VNode[];
  offer?: (props: BlockEditorOfferContext) => VNode[];
  cancelLabel?: (props: BlockEditorContext) => VNode[];
  saveLabel?: (props: BlockEditorContext) => VNode[];
  underivable?: (props: BlockEditorContext) => VNode[];
  pending?: BlocksSlots["pending"];
  failed?: BlocksSlots["failed"];
};

/**
 * A block editor instance as data: props plus emit listeners.
 */
export type BlockEditorDefinition = Definition<
  BlockEditorProps,
  BlockEditorEmits
>;
