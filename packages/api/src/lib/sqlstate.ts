/** The SQLSTATE of a row that another row has the key of already. */
export const UNIQUE_VIOLATION = "23505";

/** The SQLSTATE of a row that refers to one that is not there. */
export const FOREIGN_KEY_VIOLATION = "23503";

/**
 * The SQLSTATE of a failed query, or nothing for any other error. bezoar
 * throws a `QueryError` with the error of the driver as its `cause`, and
 * the drivers of Postgres carry the state as `code`. The error is read by
 * its shape, so the preset imports no class of bezoar to test it against.
 */
export const stateOf = (error: unknown): string | undefined => {
  if (!(error instanceof Error)) {
    return undefined;
  }
  const { cause } = error;
  return typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    typeof cause.code === "string"
    ? cause.code
    : undefined;
};
