import type { FieldControl, FieldKind, FieldMeta, FieldSetting } from "./types";

import { registry } from "zod";

/**
 * What a schema says of the field it becomes, by schema: a Zod registry
 * of `FieldMeta`. A schema registers itself, and `createFormConfig` reads
 * the entry of each key's schema, through its wrappers.
 *
 * ```ts
 * z.string().max(280).register(FORM_FIELD_REGISTRY, {
 *   label: "Description",
 *   control: "textarea",
 * });
 * ```
 */
export const FORM_FIELD_REGISTRY = registry<FieldMeta>();

/**
 * The controls a kind of value can render with. The first is the one it
 * renders with where neither the schema nor its meta names another. An
 * `unknown` kind has none of its own: its meta must name one.
 */
export const FORM_KIND_CONTROLS: Record<FieldKind, readonly FieldControl[]> = {
  string: [
    "text",
    "email",
    "password",
    "tel",
    "url",
    "textarea",
    "richtext",
    "select",
    "radio",
    "time",
    "datetime-local",
    "date-input",
    "image",
  ],
  number: ["number"],
  boolean: ["checkbox"],
  choice: ["select", "radio"],
  strings: ["tags-input", "multi-select"],
  choices: ["multi-select"],
  date: ["date"],
  file: ["file", "image"],
  files: ["multi-file"],
  object: [],
  unknown: [],
};

/** The settings each control reads. */
export const FORM_CONTROL_SETTINGS: Record<
  FieldControl,
  readonly FieldSetting[]
> = {
  text: ["placeholder", "maxLength"],
  email: ["placeholder", "maxLength"],
  password: ["placeholder", "maxLength"],
  tel: ["placeholder", "maxLength"],
  url: ["placeholder", "maxLength"],
  number: ["placeholder", "min", "max", "step"],
  textarea: ["placeholder", "rows", "maxLength"],
  select: ["placeholder", "options"],
  "multi-select": ["placeholder", "options"],
  checkbox: [],
  radio: ["options", "orientation"],
  date: ["placeholder", "minDate", "maxDate"],
  time: ["min", "max", "step"],
  "datetime-local": ["min", "max", "step"],
  "date-input": ["min", "max", "step"],
  "tags-input": ["placeholder", "max", "delimiter"],
  file: ["accept", "capture"],
  "multi-file": ["accept", "capture"],
  image: ["accept", "capture"],
  richtext: ["features"],
};

/** The controls that render nothing without their options. */
export const FORM_CHOICE_CONTROLS: ReadonlySet<FieldControl> = new Set([
  "select",
  "radio",
  "multi-select",
]);
