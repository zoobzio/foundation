import type { Config } from "../types";
import type { Shaped } from "../util";
import type { Draft } from "./types";
import type { ZodType } from "zod";

import { objectOf, plain } from "../util";

/**
 * A field as the tree walks read it: its discriminator, its key, and the
 * fields under it where it is a group.
 */
export type Branch = {
  type: string;
  key: PropertyKey;
  disabled?: boolean;
  fields?: readonly Branch[];
};

/**
 * Whether a group's object may be absent, and the value that stands for
 * absence: `undefined` where the schema takes it, else `null` where the
 * schema takes that. A group whose schema takes neither is required.
 */
export const absence = (
  schema: ZodType | undefined,
): { required: boolean; empty: undefined | null } => {
  if (!schema || schema.safeParse(undefined).success) {
    return { required: false, empty: undefined };
  }
  if (schema.safeParse(null).success) return { required: false, empty: null };
  return { required: true, empty: undefined };
};

/**
 * A config as the tree walks read it: the fields as branches, the schema
 * by its shape, and the defaults as a record.
 */
export type Loose = {
  fields: readonly Branch[];
  schema: Shaped;
  defaults?: Record<string, unknown> | null;
};

/**
 * The payload a form starts from: the defaults, each group's object
 * copied, plus an empty object for every required group, so the schema
 * reports a missing value on the field that lacks it. An optional group
 * stays absent until it has a default or a first write; where its schema
 * takes `null` and not `undefined`, absent is `null`.
 */
export const seed = (
  fields: readonly Branch[],
  schema: Shaped,
  defaults?: Record<string, unknown> | null,
): Record<string, unknown> => {
  const payload: Record<string, unknown> = { ...defaults };
  for (const field of fields) {
    if (field.type !== "group") continue;
    const key = String(field.key);
    const wrapped = schema.shape[key];
    const inner = objectOf(wrapped);
    if (!inner) continue;
    const given = payload[key];
    const { required, empty } = absence(wrapped);
    if (plain(given) || (given === undefined && required)) {
      payload[key] = seed(
        field.fields ?? [],
        inner,
        plain(given) ? given : undefined,
      );
    } else if (given === undefined && empty === null) {
      payload[key] = null;
    }
  }
  return payload;
};

/**
 * The payload a config starts from, as `seed` builds it. The tree walks
 * read records; the overload hands the result back as the draft of `T`,
 * which the checker cannot derive for an unresolved `T`.
 */
export function draft<T>(config: Config<T>): Draft<T>;
export function draft(config: Loose): unknown {
  return seed(config.fields, config.schema, config.defaults);
}

/**
 * Whether a group's object holds nothing: every value is undefined, null,
 * an empty string, an empty array, or a nested group that holds nothing.
 * `false` and `0` are values.
 */
export const blank = (
  value: Record<string, unknown>,
  fields: readonly Branch[],
): boolean =>
  Object.entries(value).every(([key, entry]) => {
    if (entry === undefined || entry === null || entry === "") return true;
    if (Array.isArray(entry)) return entry.length === 0;
    const group = fields.find(
      (field) => field.type === "group" && String(field.key) === key,
    );
    return !!group && plain(entry) && blank(entry, group.fields ?? []);
  });

/**
 * The path of every field in a tree, groups and the fields under them,
 * dotted from `prefix`.
 */
export const paths = (fields: readonly Branch[], prefix = ""): string[] =>
  fields.flatMap((field) => {
    const path = `${prefix}${String(field.key)}`;
    return field.type === "group"
      ? [path, ...paths(field.fields ?? [], `${path}.`)]
      : [path];
  });

/**
 * Throws where a group field's key has no object schema behind it. A
 * group validates its fields through the schema's shape, so a union, a
 * record, or a lazy schema under a group key is a config error.
 */
export const verify = (
  id: string,
  fields: readonly Branch[],
  schema: Shaped,
  prefix = "",
): void => {
  for (const field of fields) {
    if (field.type !== "group") continue;
    const path = `${prefix}${String(field.key)}`;
    const inner = objectOf(schema.shape[String(field.key)]);
    if (!inner) {
      throw new Error(
        `Form "${id}": the group field "${path}" needs an object schema.`,
      );
    }
    verify(id, field.fields ?? [], inner, `${path}.`);
  }
};

/**
 * A record without the entry at `path` and, with `deep`, the entries
 * under it.
 */
export const without = <V>(
  record: Record<string, V>,
  path: string,
  deep = false,
): Record<string, V> =>
  Object.fromEntries(
    Object.entries(record).filter(
      ([key]) => key !== path && !(deep && key.startsWith(`${path}.`)),
    ),
  );
