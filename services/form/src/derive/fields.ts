import type { Config } from "../types";
import type { Shaped } from "../util";
import type { output } from "zod";

import { layers, objectOf, plain } from "../util";
import {
  FORM_CHOICE_CONTROLS,
  FORM_CONTROL_SETTINGS,
  FORM_KIND_CONTROLS,
} from "./constants";
import { defaultOf, humanize, metaOf, needed, read } from "./util";

/** The fields and the defaults of one object of the schema. */
type Derived = {
  fields: Record<string, unknown>[];
  defaults: Record<string, unknown>;
};

/** A record without the members that are undefined. */
const defined = (record: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  );

/**
 * Derives the fields and the defaults of one object schema, key by key
 * in the order of its shape, and of each object under it. What cannot be
 * derived is added to `problems`, by path.
 */
const walk = (schema: Shaped, prefix: string, problems: string[]): Derived => {
  const fields: Record<string, unknown>[] = [];
  const defaults: Record<string, unknown> = {};

  for (const [key, wrapped] of Object.entries(schema.shape)) {
    const path = `${prefix}${key}`;
    const meta = metaOf(wrapped);
    const start = defaultOf(wrapped);
    const required = needed(wrapped);
    if (start.has) defaults[key] = start.value;

    if (meta.hidden) {
      if (required) {
        problems.push(`"${path}" is hidden, and required with no default`);
      }
      continue;
    }

    const core = layers(wrapped).at(-1) ?? wrapped;
    const reading = read(core);
    const base = {
      key,
      label: meta.label ?? humanize(key),
      hint: meta.hint,
      disabled: meta.disabled,
      colspan: meta.colspan,
    };

    const object = reading.kind === "object" ? objectOf(core) : undefined;
    if (object) {
      if (meta.control) {
        problems.push(
          `"${path}" is an object: a group, which takes no control`,
        );
      }
      const inner = walk(object, `${path}.`, problems);
      fields.push(defined({ type: "group", ...base, fields: inner.fields }));
      // The defaults under an optional group would create it: they are
      // left to the schema, which lays them in once the group is there.
      if (!start.has && required && Object.keys(inner.defaults).length) {
        defaults[key] = inner.defaults;
      }
      continue;
    }

    const controls = FORM_KIND_CONTROLS[reading.kind];
    const control = meta.control ?? reading.control ?? controls[0];
    if (!control) {
      problems.push(
        `"${path}" is ${reading.type}, which no control is read from: name one with \`control\`, or hide the key`,
      );
      continue;
    }
    if (controls.length && !controls.includes(control)) {
      problems.push(
        `"${path}" is ${reading.type}, which a ${control} cannot write`,
      );
      continue;
    }

    const given: Record<string, unknown> = {
      ...defined(reading.settings),
      ...defined(meta),
    };
    const settings = Object.fromEntries(
      FORM_CONTROL_SETTINGS[control].map((name) => [name, given[name]]),
    );
    if (
      FORM_CHOICE_CONTROLS.has(control) &&
      !(Array.isArray(settings.options) && settings.options.length)
    ) {
      problems.push(`"${path}" is a ${control} with no options`);
      continue;
    }

    // A checkbox that is required must be checked: a boolean that must be
    // there starts unchecked instead.
    if (control === "checkbox") {
      if (required && !start.has) defaults[key] = false;
      fields.push(defined({ type: control, ...base }));
      continue;
    }
    fields.push(
      defined({
        type: control,
        ...base,
        required: required || undefined,
        ...settings,
      }),
    );
  }

  return { fields, defaults };
};

/**
 * Creates a form's config from its schema alone: a field per key of the
 * schema, in the order of its shape, and the defaults the schema names.
 * The kind of each value picks its control, its limits and choices set
 * the control, and an object is a group, to any depth. What the schema
 * has no word for (a label, a textarea over a text input, a key with no
 * field) it says in `FORM_FIELD_REGISTRY`.
 *
 * Throws where a key cannot be derived, naming every one: a schema no
 * control is read from with none named, a control that cannot write the
 * value, a choice with no options, or a hidden key that is required with
 * no default.
 *
 * The fields are built as the schema is read, so the config is typed by
 * the schema's output and not checked field by field.
 */
export function createFormConfig<S extends Shaped>(
  schema: S,
): Config<output<S>>;
export function createFormConfig(schema: Shaped): unknown {
  const problems: string[] = [];
  const { fields, defaults } = walk(schema, "", problems);
  if (problems.length) {
    throw new Error(
      `createFormConfig: ${problems.length === 1 ? "a key" : "keys"} of the schema cannot be derived.\n${problems.map((problem) => `- ${problem}`).join("\n")}`,
    );
  }
  return {
    schema,
    fields,
    ...(plain(defaults) && Object.keys(defaults).length && { defaults }),
  };
}
