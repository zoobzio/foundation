import type {
  FormFieldPassthrough,
  FormFieldProps,
  FormFieldSlots,
} from "./form-field";
import type {
  FormGroupOwnSlots,
  FormGroupProps,
  FormGroupsPassthrough,
} from "./form-group";
import type { Passthrough, PT, RenderedIter } from "../passthrough";
import type { Definition } from "../definition";
import type { ControlField, Events, GroupField, Service } from "@zoobzio/form";
import type { ButtonHTMLAttributes, FormHTMLAttributes, VNode } from "vue";

/**
 * The parts of the form that accept passthrough. `form` is the root
 * `<form>` element; it and the `reset` and `submit` buttons type against
 * native HTML attributes and bind directly to their tags. `field` is the
 * field component, built per control field: its recipe hands the field
 * its service, its config, and its `pt.fields` entry, and a layer swaps
 * the component through `as`. `group` is the group component, built per
 * group field the same way, with its `pt.groups` entry.
 */
export type FormPassthrough<T> = {
  form: Passthrough<FormHTMLAttributes>;
  reset: Passthrough<ButtonHTMLAttributes>;
  submit: Passthrough<ButtonHTMLAttributes>;
  field: RenderedIter<ControlField<T>, FormFieldProps<T>>;
  group: RenderedIter<GroupField<T>, FormGroupProps<T>>;
};

/**
 * Props of the form: the headless service plus passthrough. `fields` keys
 * a control field's passthrough by its payload key, and `groups` a
 * group's by its key, where each entry carries the `fields` and `groups`
 * of that group in turn. The form owns no feature
 * state. The service's state container must be reactive for the form to
 * update.
 */
export type FormProps<T> = {
  service: Service<T>;
  pt?: PT<FormPassthrough<T>> & {
    fields?: Partial<Record<keyof T, PT<FormFieldPassthrough>>>;
    groups?: FormGroupsPassthrough<T>;
  };
};

/**
 * Emits of the form: the service's domain events, relayed with the
 * service's payloads. Literal keys, not a `Pick`: `@vue/compiler-sfc` must
 * fold the emit keys statically for `defineEmits`. `FORM_EVENTS` names the
 * relayed subset and is checked against these keys.
 */
export type FormEmits<T> = {
  initialized: Events<T>["initialized"];
  submitted: Events<T>["submitted"];
  rejected: Events<T>["rejected"];
  restored: Events<T>["restored"];
  reset: Events<T>["reset"];
  failed: Events<T>["failed"];
};

/**
 * The form view model, served to `defineExpose` and the slots.
 */
export type FormContext<T> = {
  form: Service<T>;
  el: HTMLFormElement | null;
  settings: FormPassthrough<T>;
};

/**
 * Slots of the form: its own regions plus every field slot and group
 * slot, relayed to each field and each group at every depth. A slot is
 * typed by the form's payload; under a group its context is the group's,
 * with `form` the group's scope and the field's key one of the group's.
 */
export type FormSlots<T> = FormFieldSlots<T> &
  FormGroupOwnSlots<T> & {
    footer?: (props: FormContext<T>) => VNode[];
  };

/**
 * A form instance as data: props plus emit listeners.
 */
export type FormDefinition<T> = Definition<FormProps<T>, FormEmits<T>>;
