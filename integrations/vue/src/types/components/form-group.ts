import type {
  FormFieldPassthrough,
  FormFieldProps,
  FormFieldSlots,
} from "./form-field";
import type { Passthrough, PT, RenderedIter } from "../passthrough";
import type {
  ControlField,
  GroupField,
  GroupKeys,
  GroupOf,
  Scope,
  Value,
} from "@zoobzio/form";
import type { FieldsetHTMLAttributes, HTMLAttributes, VNode } from "vue";

/**
 * The object of a group field of `T`, as code generic over `T` names it:
 * the object behind any group key. At a concrete `T` each group has its
 * own object, and `FormGroupsPassthrough` types each by its key.
 */
export type FormGroupObject<T> = GroupOf<T, keyof T & GroupKeys<T>>;

/**
 * The parts of a form group that accept passthrough, over `S`, the
 * object the group maps. `root` is the `<fieldset>` and `legend` its
 * `<legend>`; `grid` is the element that lays out the group's fields.
 * `field` and `group` are the components the group renders under it,
 * built per field as the form builds its own: a control field renders
 * through `field`, a group inside the group through `group`, and a layer
 * swaps either through `as`.
 */
export type FormGroupPassthrough<S> = {
  root: Passthrough<FieldsetHTMLAttributes>;
  legend: Passthrough<HTMLAttributes>;
  grid: Passthrough<HTMLAttributes>;
  field: RenderedIter<ControlField<S>, FormFieldProps<S>>;
  group: RenderedIter<GroupField<S>, FormGroupProps<S>>;
};

/**
 * The passthrough of the groups of `T`, by group key. Each entry is that
 * group's `pt`, typed by the object the group maps.
 */
export type FormGroupsPassthrough<T> = {
  [K in GroupKeys<T>]?: FormGroupPT<GroupOf<T, K>>;
};

/**
 * The `pt` of a form group over the object `S`: its own parts, the
 * passthrough of its control fields by key under `fields`, and that of
 * the groups inside it by key under `groups`.
 */
export type FormGroupPT<S> = PT<FormGroupPassthrough<S>> & {
  fields?: Partial<Record<keyof S, PT<FormFieldPassthrough>>>;
  groups?: FormGroupsPassthrough<S>;
};

/**
 * Props of a form group: the scope that holds the group (the headless
 * service, or the scope of the group above it), the group field it
 * renders, plus passthrough. The group reads its own scope from
 * `service.scope(field.key)` and hands it to the fields under it.
 */
export type FormGroupProps<T> = {
  service: Scope<T>;
  field: GroupField<T>;
  pt?: FormGroupPT<FormGroupObject<T>>;
};

/**
 * The element ids of a group's parts, derived from the id of the group's
 * scope: the form id, then each group key down to this one. The fieldset
 * lists `hint` and `error` in `aria-describedby` while each renders.
 */
export type FormGroupIds = {
  group: string;
  legend: string;
  hint: string;
  error: string;
};

/**
 * The form group view model, served to `defineExpose` and the group's
 * slots. `form` is the scope that holds the group and `scope` the group's
 * own, over its object. `value` is that object as the payload holds it;
 * `error` is the one the schema reports on the object itself, once the
 * group is touched.
 */
export type FormGroupContext<T> = {
  form: Scope<T>;
  scope: Scope<FormGroupObject<T>>;
  field: GroupField<T>;
  value: Value<T, keyof T & GroupKeys<T>> | undefined;
  error: string | undefined;
  touched: boolean;
  ids: FormGroupIds;
  el: HTMLFieldSetElement | null;
  settings: FormGroupPassthrough<FormGroupObject<T>>;
};

/**
 * The slots of a group's own regions. `legend` replaces the `<legend>`
 * and `legendText` its text; `groupHint` and `groupHintText` do the same
 * for the hint, which renders when the group field sets one; `groupError`
 * renders once the group is touched and its object is invalid as a whole.
 */
export type FormGroupOwnSlots<T> = {
  legend?: (props: FormGroupContext<T>) => VNode[];
  legendText?: (props: FormGroupContext<T>) => VNode[];
  groupHint?: (props: FormGroupContext<T>) => VNode[];
  groupHintText?: (props: FormGroupContext<T>) => VNode[];
  groupError?: (props: FormGroupContext<T>) => VNode[];
};

/**
 * Slots of a form group: its own regions plus every field slot, relayed
 * to each field under it and to the groups inside it.
 */
export type FormGroupSlots<T> = FormFieldSlots<FormGroupObject<T>> &
  FormGroupOwnSlots<T>;
