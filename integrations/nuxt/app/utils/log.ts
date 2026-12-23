/** What stands where a value holds itself. */
const CIRCULAR = "[Circular]";

/**
 * An error as a line keeps it: its name and its message, the status of
 * one that carries a status, the issues of one a schema raised, and its
 * cause, kept the same way. Its stack is left out: a line goes to the
 * visitor with the page.
 */
const logError = (
  error: Error,
  within: readonly unknown[],
): Record<string, unknown> => {
  const held: Error & { statusCode?: unknown; issues?: unknown } = error;
  return {
    name: error.name,
    message: error.message,
    ...(typeof held.statusCode === "number" && {
      statusCode: held.statusCode,
    }),
    ...(Array.isArray(held.issues) && {
      issues: logValue(held.issues, within),
    }),
    ...(error.cause !== undefined && { cause: logValue(error.cause, within) }),
  };
};

/**
 * A value as a line of the log keeps it: data the payload of a page
 * carries. An error is kept as its name and its message, a function as
 * its name, an instance of a class as its own members, and a value that
 * holds itself is cut where it comes round. A date, a set and a map are
 * kept as they are, and what they and every array and object hold is kept
 * the same way. The result is a copy; the value given is never written.
 *
 * @param value - What a logger was handed.
 * @param above - The values the value is held in, from the outermost.
 * @returns The value as plain data.
 */
export function logValue(
  value: unknown,
  above: readonly unknown[] = [],
): unknown {
  if (typeof value === "function") {
    return `[Function ${value.name || "anonymous"}]`;
  }
  if (typeof value === "symbol") return String(value);
  if (typeof value !== "object" || value === null) return value;
  if (above.includes(value)) return CIRCULAR;
  const within = [...above, value];
  if (value instanceof Error) return logError(value, within);
  if (value instanceof Date) return new Date(value);
  if (Array.isArray(value)) {
    return value.map((item: unknown) => logValue(item, within));
  }
  if (value instanceof Set) {
    return new Set([...value].map((item: unknown) => logValue(item, within)));
  }
  if (value instanceof Map) {
    return new Map(
      [...value].map(([key, item]: [unknown, unknown]) => [
        logValue(key, within),
        logValue(item, within),
      ]),
    );
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]: [string, unknown]) => [
      key,
      logValue(item, within),
    ]),
  );
}

/**
 * The data of a line, each member as {@link logValue} keeps it.
 *
 * @param data - The data a logger was handed.
 * @returns The data as the backlog holds it.
 */
export const logData = (
  data: Record<string, unknown>,
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(data).map(([key, item]) => [key, logValue(item, [data])]),
  );
