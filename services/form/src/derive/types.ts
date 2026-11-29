import type { Colspan, ControlField, Option, RichTextFeatures } from "../types";
import type { Text } from "@zoobzio/kit";

/**
 * A control a field can render with: the `type` of a control field. A
 * group is not one: an object schema is a group, and nothing else is.
 */
export type FieldControl = ControlField<Record<string, unknown>>["type"];

/**
 * What a schema says of the field it becomes, where the schema has no
 * word for it: registered on the schema of one key, in
 * `FORM_FIELD_REGISTRY`. Every member is optional. What the schema does
 * say (the kind of value, its limits, its choices, its default, whether
 * it may be missing) is read from the schema, and a member here stands
 * over what was read.
 *
 * - `label`, `hint`: the field's text. Without a label the field takes
 *   the `title` of the schema's `.meta()`, and without that its key, in
 *   words; without a hint it takes the `description`.
 * - `control`: the control, where the kind of value has more than one, or
 *   is one the schema cannot be read for.
 * - `hidden`: the key has no field. Its value is held as it is.
 * - `options`: the choices of a select, a radio, or a multi-select, in
 *   place of the ones read from an enum.
 * - The rest are the settings of the controls, each read by the controls
 *   that have it.
 */
export type FieldMeta = {
  label?: Text;
  hint?: Text;
  control?: FieldControl;
  hidden?: boolean;
  disabled?: boolean;
  colspan?: Colspan;
  options?: Option[];
  placeholder?: Text;
  maxLength?: number;
  min?: number | string;
  max?: number | string;
  step?: number;
  rows?: number;
  orientation?: "horizontal" | "vertical";
  delimiter?: string;
  accept?: string;
  capture?: "user" | "environment";
  features?: RichTextFeatures;
  minDate?: Date;
  maxDate?: Date;
};

/** A setting of a control: a member of the meta a control reads. */
export type FieldSetting = Exclude<
  keyof FieldMeta,
  "label" | "hint" | "control" | "hidden" | "disabled" | "colspan"
>;

/**
 * The kind of value a schema holds, as the controls divide them: one
 * value, one of a set, a list of either, a date, a file or a list of
 * them, or an object. `unknown` is a schema the kind cannot be read from:
 * a union, a record, a transform.
 */
export type FieldKind =
  | "string"
  | "number"
  | "boolean"
  | "choice"
  | "strings"
  | "choices"
  | "date"
  | "file"
  | "files"
  | "object"
  | "unknown";

/**
 * What was read from the schema of one key: the kind of value, what the
 * schema is called where its kind is unknown, and the settings its limits
 * and choices give the control.
 */
export type FieldReading = {
  kind: FieldKind;
  /** The schema's own word for itself: what a failure names. */
  type: string;
  /** The control the schema itself names, over the kind's first. */
  control?: FieldControl;
  settings: Pick<FieldMeta, FieldSetting>;
};
