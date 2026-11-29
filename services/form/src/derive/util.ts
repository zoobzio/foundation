import type { Option } from "../types";
import type { FieldMeta, FieldReading } from "./types";

import { ZodType, globalRegistry } from "zod";
import { layers } from "../util";
import { FORM_FIELD_REGISTRY } from "./constants";

/**
 * A key in words: `taglineHighlight`, `tagline_highlight`, and
 * `tagline-highlight` each read "Tagline highlight". What a field is
 * labelled where nothing names it.
 */
export const humanize = (key: string): string => {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * What a key's schema says of its field: the entry of each of its layers
 * in `FORM_FIELD_REGISTRY`, an outer layer's over an inner one's, so a
 * schema registers before or after it is made optional. Under them, the
 * `title` and `description` of the schema's `.meta()` as the label and
 * the hint.
 */
export const metaOf = (schema: ZodType): FieldMeta => {
  const meta: FieldMeta = {};
  const inward = layers(schema);
  for (const layer of inward) {
    const { title, description } = globalRegistry.get(layer) ?? {};
    if (typeof title === "string") meta.label ??= title;
    if (typeof description === "string") meta.hint ??= description;
  }
  for (let depth = inward.length - 1; depth >= 0; depth -= 1) {
    const layer = inward[depth];
    if (layer) Object.assign(meta, FORM_FIELD_REGISTRY.get(layer));
  }
  return meta;
};

/**
 * The value a key's schema starts from: its `default`, the outermost
 * where it has more than one. `has` tells a default of `undefined` from
 * none.
 */
export const defaultOf = (
  schema: ZodType,
): { has: boolean; value: unknown } => {
  for (const layer of layers(schema)) {
    const def: object = layer.def;
    if (
      (layer.def.type === "default" || layer.def.type === "prefault") &&
      "defaultValue" in def
    ) {
      return { has: true, value: def.defaultValue };
    }
  }
  return { has: false, value: undefined };
};

/** Whether a key's schema refuses a missing value. */
export const needed = (schema: ZodType): boolean =>
  !schema.safeParse(undefined).success;

/** A limit a schema carries under a name, where it carries a finite one. */
const limit = (schema: object, name: string): number | undefined => {
  const value: unknown = Reflect.get(schema, name);
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
};

/** A word a schema carries under a name. */
const word = (schema: object, name: string): string | undefined => {
  const value: unknown = Reflect.get(schema, name);
  return typeof value === "string" ? value : undefined;
};

const options = (values: readonly unknown[]): Option[] | undefined =>
  values.length && values.every((value) => typeof value === "string")
    ? values.map((value) => ({ value, label: humanize(value) }))
    : undefined;

/**
 * The choices a schema is one of: the entries of an enum, the values of
 * a literal, or those of a union of nothing but either. Undefined where
 * the schema is no set of strings.
 */
const choices = (schema: ZodType): Option[] | undefined => {
  const def: object = schema.def;
  if (schema.def.type === "enum" && "entries" in def) {
    return options(Object.values(Object(def.entries)));
  }
  if (schema.def.type === "literal" && "values" in def) {
    return Array.isArray(def.values) ? options(def.values) : undefined;
  }
  if (schema.def.type === "union" && "options" in def) {
    if (!Array.isArray(def.options)) return undefined;
    const members: (Option[] | undefined)[] = def.options.map(
      (option: ZodType) => choices(option),
    );
    const found = members.flatMap((member) => member ?? []);
    return members.length && members.every(Boolean) ? found : undefined;
  }
  return undefined;
};

/** The schema of an array's items, through its wrappers. */
const element = (schema: ZodType): ZodType | undefined => {
  const def: object = schema.def;
  const inner: unknown = "element" in def ? def.element : undefined;
  return layers(inner instanceof ZodType ? inner : undefined).at(-1);
};

/**
 * Reads a schema, its wrappers set aside, for the field it becomes: the
 * kind of value it holds, the control it names, and the settings its
 * limits and choices give that control. A schema the kind cannot be read
 * from reads as `unknown`, under its own word for itself.
 */
export const read = (schema: ZodType): FieldReading => {
  const type = schema.def.type;
  const chosen = choices(schema);
  if (chosen) return { kind: "choice", type, settings: { options: chosen } };

  switch (type) {
    case "string": {
      const format = word(schema, "format");
      return {
        kind: "string",
        type,
        ...(format === "email" && { control: "email" as const }),
        ...(format === "url" && { control: "url" as const }),
        settings: { maxLength: limit(schema, "maxLength") },
      };
    }
    case "number":
      return {
        kind: "number",
        type,
        settings: {
          min: limit(schema, "minValue"),
          max: limit(schema, "maxValue"),
          step: /int/.test(word(schema, "format") ?? "") ? 1 : undefined,
        },
      };
    case "boolean":
      return { kind: "boolean", type, settings: {} };
    case "date":
      return { kind: "date", type, settings: {} };
    case "file":
      return { kind: "file", type, settings: {} };
    case "object":
      return { kind: "object", type, settings: {} };
    case "array": {
      const item = element(schema);
      const of = `an array of ${item?.def.type ?? "unknown"}`;
      const picked = item && choices(item);
      if (picked) {
        return { kind: "choices", type: of, settings: { options: picked } };
      }
      if (item?.def.type === "string") {
        return { kind: "strings", type: of, settings: {} };
      }
      if (item?.def.type === "file") {
        return { kind: "files", type: of, settings: {} };
      }
      return { kind: "unknown", type: of, settings: {} };
    }
    default:
      return { kind: "unknown", type, settings: {} };
  }
};
