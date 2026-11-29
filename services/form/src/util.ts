import type { ZodError } from "zod";

import { ZodType } from "zod";

/**
 * Collapses a ZodError into a `path -> message` record, keeping the first
 * issue per path.
 */
export const flatten = (error: ZodError): Record<string, string> => {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    if (!fieldErrors[path]) {
      fieldErrors[path] = issue.message;
    }
  }
  return fieldErrors;
};

/**
 * Validates a single key of an object schema against a value. Returns the
 * first issue message, or undefined when the value passes or the key has
 * no schema entry.
 */
export const check = (
  schema: { shape: Record<string, ZodType> },
  key: string,
  value: unknown,
): string | undefined => {
  const field = schema.shape[key];
  if (!field) return undefined;

  const result = field.safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.message;
};

/**
 * An object schema: what a group's key must resolve to.
 */
export type Shaped = ZodType & { shape: Record<string, ZodType> };

/**
 * The schema types that wrap another without changing its shape.
 */
const WRAPPERS: ReadonlySet<string> = new Set([
  "optional",
  "nullable",
  "default",
  "prefault",
  "nonoptional",
  "readonly",
  "catch",
]);

/**
 * A plain object: what a group holds, as against a Date, a File, or an
 * array, which a control writes whole.
 */
export const plain = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const shaped = (schema: ZodType): schema is Shaped =>
  schema.def.type === "object" && "shape" in schema && plain(schema.shape);

/**
 * A schema and each schema it wraps, outermost first: through its
 * optional, nullable, default, readonly, and catch wrappers down to the
 * one that says what the value is.
 */
export const layers = (schema: ZodType | undefined): ZodType[] => {
  const found: ZodType[] = [];
  let current = schema;
  while (current) {
    found.push(current);
    if (!WRAPPERS.has(current.def.type)) break;
    const def: object = current.def;
    const inner: unknown = "innerType" in def ? def.innerType : undefined;
    current = inner instanceof ZodType ? inner : undefined;
  }
  return found;
};

/**
 * The object schema behind a schema, through its optional, nullable,
 * default, readonly, and catch wrappers. Undefined where there is none:
 * a union, a record, a lazy schema, or no schema at all.
 */
export const objectOf = (schema: ZodType | undefined): Shaped | undefined => {
  const core = layers(schema).at(-1);
  return core && shaped(core) ? core : undefined;
};
