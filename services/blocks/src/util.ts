import type {
  Adapter,
  AnyBlock,
  Block,
  DeepPartial,
  RendererKey,
} from "./types";
import type { ZodType } from "zod";

const plain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const layer = (base: unknown, over: unknown): unknown => {
  if (over === undefined) return base;
  if (!plain(base) || !plain(over)) return over;
  const merged: Record<string, unknown> = { ...base };
  for (const key of Object.keys(over)) {
    merged[key] = layer(base[key], over[key]);
  }
  return merged;
};

/**
 * Lays settings over settings, each layer over the ones before it: plain
 * objects merge member by member, all the way down; anything else, an
 * array among them, replaces what it is laid over. A member that is
 * `undefined` leaves what is under it. Nothing given is changed.
 *
 * What a draw is built with: a renderer lays the draw it is handed over
 * its own defaults.
 */
export function merge<T extends object>(
  base: T,
  ...layers: (NoInfer<DeepPartial<T>> | undefined)[]
): T;
export function merge(base: object, ...layers: (object | undefined)[]): object;
export function merge(base: object, ...layers: (object | undefined)[]): object {
  const merged = layers.reduce<unknown>(layer, layer({}, base));
  return typeof merged === "object" && merged !== null ? merged : {};
}

/**
 * A block the service built, as one of the registry's. The service reads
 * a block with nothing assumed of its type, and what it builds from one
 * that was held is of the type that one was.
 */
export function typed(block: AnyBlock): Block;
export function typed(blocks: AnyBlock[]): Block[];
export function typed(value: AnyBlock | AnyBlock[]): unknown {
  return value;
}

/**
 * Creates an adapter. Returns it as given: the renderer and the schemas
 * are inferred, so the fetch is checked against what the renderer draws,
 * its payload is the schema's, and its context is what the `context`
 * schema yields, `undefined` without one.
 */
export const defineAdapter = <
  R extends RendererKey,
  S extends ZodType,
  C extends ZodType = ZodType<undefined>,
>(
  adapter: Adapter<R, S, C>,
): Adapter<R, S, C> => adapter;

/**
 * An adapter's `write`, with nothing known of its renderer or its
 * schema: what the service calls, which reads a block with nothing
 * assumed of its type. Nothing for an adapter with none.
 */
export function writerOf(
  adapter: Adapter,
): ((payload: unknown, props: object) => unknown) | undefined;
export function writerOf(adapter: { write?: unknown }): unknown {
  return adapter.write;
}

/**
 * A payload, or what was read of the context, as a value that moves when
 * it does: its JSON. Each is data that survives it.
 */
export const signature = (payload: unknown): string =>
  JSON.stringify(payload) ?? "";

/** What a failure says: an error's message, or the thing as a string. */
export const messageOf = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);
