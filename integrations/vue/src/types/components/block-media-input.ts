import type { BlockMedia } from "./blocks";
import type { Passthrough, PT } from "../passthrough";
import type {
  ButtonHTMLAttributes,
  FormHTMLAttributes,
  InputHTMLAttributes,
  VNode,
} from "vue";

/**
 * The parts of the media input that accept passthrough. `root` is the
 * form. `src` is the input of where the picture loads from, and `alt`
 * the input of what it shows, in words. `submit` is the button that
 * hands the picture on, and `remove` the one that takes it away.
 */
export type BlockMediaInputPassthrough = {
  root: Passthrough<FormHTMLAttributes>;
  src: Passthrough<InputHTMLAttributes>;
  alt: Passthrough<InputHTMLAttributes>;
  submit: Passthrough<ButtonHTMLAttributes>;
  remove: Passthrough<ButtonHTMLAttributes>;
};

/**
 * Props of the media input: a v-model over a picture, where it loads
 * from and what it shows, or nothing for none. This is the contract of
 * whatever a block edits its picture with: a component of an app's own
 * that takes a `modelValue` and emits `update:modelValue`, one that
 * uploads a file and answers with where it was stored, say, stands in
 * for this one through the `as` of the part that renders it.
 */
export type BlockMediaInputProps = {
  modelValue?: BlockMedia;
  pt?: PT<BlockMediaInputPassthrough>;
};

/**
 * Emits of the media input. The picture is emitted once, as the form is
 * submitted, and not as it is typed, so no half an address is ever
 * loaded: the picture, or `undefined` where it was taken away.
 */
export type BlockMediaInputEmits = {
  "update:modelValue": [value: BlockMedia | undefined];
};

/**
 * The media input view model, served to `defineExpose` and the slots.
 * `src` and `alt` are what is typed so far.
 */
export type BlockMediaInputContext = {
  modelValue: BlockMedia | undefined;
  src: string;
  alt: string;
  /** Hands on what is typed: no picture, where no address is. */
  submit: () => void;
  /** Takes the picture away. */
  remove: () => void;
  el: HTMLFormElement | null;
  settings: BlockMediaInputPassthrough;
};

/**
 * Slots of the media input: the text of each input's label, and of each
 * button. The `remove` button is drawn only while there is a picture.
 */
export type BlockMediaInputSlots = {
  srcLabel?: (props: BlockMediaInputContext) => VNode[];
  altLabel?: (props: BlockMediaInputContext) => VNode[];
  submitLabel?: (props: BlockMediaInputContext) => VNode[];
  removeLabel?: (props: BlockMediaInputContext) => VNode[];
};
