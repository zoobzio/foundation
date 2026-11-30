/**
 * Reads a `meta` column as the object it is. The column is `jsonb` held to
 * an object by a check of its table, and `unknown` to the caller.
 */
export const toMeta = (meta: unknown): Record<string, unknown> =>
  typeof meta === "object" && meta !== null && !Array.isArray(meta)
    ? { ...meta }
    : {};

/**
 * Reads an array column of names. Postgres says of no array that its
 * members are not null, so bezoar types each as nullable. These are
 * gathered from columns that are `NOT NULL`, and hold none.
 */
export const toNames = (values: readonly (string | null)[]): string[] =>
  values.filter((value) => value !== null);
