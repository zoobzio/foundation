import type { FieldState } from "../types";
import type { ScopeHost } from "./types";
import type { Branch, Loose } from "./util";

import { check, flatten, objectOf, plain } from "../util";
import { absence, blank, paths, seed, without } from "./util";

/**
 * One depth of the form: the per-key methods over one object of the
 * payload. It holds no state. Reads and writes go through its host, so a
 * write under a group replaces each object above it and the container's
 * payload is replaced as a whole.
 *
 * The class works on records and string keys, as the field tree and the
 * schema's shape do. `Scope<T>` is its typed face, which `makeScope` and
 * the `scope` of `Scope<T>` hand out.
 */
export class FormScope {
  private readonly scopes = new Map<string, FormScope>();

  /**
   * `config` is frozen, as the service's is: a reactive proxy must not
   * wrap the schema.
   */
  constructor(
    public readonly config: Readonly<Loose>,
    private readonly host: ScopeHost,
  ) {}

  get id(): string {
    return this.host.id;
  }

  // --- state -----------------------------------------------------------

  get payload(): Record<string, unknown> {
    return this.host.read();
  }

  get errors(): Record<string, string> {
    const { prefix, ledger } = this.host;
    if (!prefix) return ledger.errors;
    return Object.fromEntries(
      Object.entries(ledger.errors)
        .filter(([path]) => path.startsWith(prefix))
        .map(([path, message]) => [path.slice(prefix.length), message]),
    );
  }

  get touched(): Set<string> {
    const { prefix, ledger } = this.host;
    if (!prefix) return ledger.touched;
    return new Set(
      [...ledger.touched]
        .filter((path) => path.startsWith(prefix))
        .map((path) => path.slice(prefix.length)),
    );
  }

  field(key: PropertyKey): FieldState<unknown> {
    const path = this.path(key);
    const touched = this.host.ledger.touched.has(path);
    return {
      value: this.host.read()[String(key)],
      error: touched ? this.host.ledger.errors[path] : undefined,
      touched,
    };
  }

  // --- validation ------------------------------------------------------

  check(key: PropertyKey): boolean {
    const k = String(key);
    const path = this.path(key);
    const group = this.group(k);
    const { ledger } = this.host;
    const rest = without(ledger.errors, path, !!group);

    // A field of an absent optional group has nothing to answer for.
    if (this.host.vacant()) {
      ledger.errors = rest;
      return true;
    }

    const value = this.host.read()[k];
    if (!group) {
      const message = check(this.config.schema, k, value);
      ledger.errors = message ? { ...rest, [path]: message } : rest;
      return message === undefined;
    }

    const result = this.config.schema.shape[k]?.safeParse(value);
    if (!result || result.success) {
      ledger.errors = rest;
      return true;
    }
    const found = Object.entries(flatten(result.error)).map(
      ([inner, message]) => [inner ? `${path}.${inner}` : path, message],
    );
    ledger.errors = { ...rest, ...Object.fromEntries(found) };
    return false;
  }

  // --- payload ---------------------------------------------------------

  set(key: PropertyKey, value: unknown): void {
    const k = String(key);
    this.write(k, value);
    // The group's object was replaced: what its fields answered for is gone.
    if (this.group(k)) this.forgive(k);
  }

  /**
   * Drops the errors of a group and of the fields under it. The errors
   * are left as they are where the group had none.
   */
  private forgive(k: string): void {
    const { ledger } = this.host;
    const rest = without(ledger.errors, this.path(k), true);
    if (Object.keys(rest).length !== Object.keys(ledger.errors).length) {
      ledger.errors = rest;
    }
  }

  update(data: Record<string, unknown>): void {
    for (const [k, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (this.group(k) && plain(value)) this.scope(k).update(value);
      else this.set(k, value);
    }
  }

  touch(key: PropertyKey): void {
    const path = this.path(key);
    const group = this.group(String(key));
    const { ledger } = this.host;
    ledger.touched = new Set([
      ...ledger.touched,
      path,
      ...(group ? paths(group.fields ?? [], `${path}.`) : []),
    ]);
  }

  // --- groups ----------------------------------------------------------

  scope(key: PropertyKey): FormScope {
    const k = String(key);
    const cached = this.scopes.get(k);
    if (cached) return cached;

    const group = this.group(k);
    if (!group) {
      throw new Error(`Form "${this.id}" has no group field "${k}".`);
    }
    const wrapped = this.config.schema.shape[k];
    const inner = objectOf(wrapped);
    if (!inner) {
      throw new Error(
        `Form "${this.id}": the group field "${k}" needs an object schema.`,
      );
    }

    const below = group.fields ?? [];
    const { required, empty } = absence(wrapped);
    const defaults = this.config.defaults?.[k];

    const scope = new FormScope(
      Object.freeze({
        fields: group.disabled
          ? below.map((field) => ({ ...field, disabled: true }))
          : below,
        schema: inner,
        ...(plain(defaults) && { defaults }),
      }),
      {
        id: `${this.id}-${k}`,
        prefix: `${this.host.prefix}${k}.`,
        ledger: this.host.ledger,
        // An absent group reads as it would start, so its first write
        // lands beside the empty objects of the required groups under it.
        read: () => {
          const value = this.host.read()[k];
          return plain(value) ? value : seed(below, inner);
        },
        vacant: () =>
          this.host.vacant() || (!required && !plain(this.host.read()[k])),
        // An optional group with nothing left in it goes back to absent,
        // and what its fields answered for goes with it.
        write: (next) => {
          const gone = !required && blank(next, below);
          this.write(k, gone ? empty : next);
          if (gone) this.forgive(k);
        },
        shape: (_, value) => value,
      },
    );
    this.scopes.set(k, scope);
    return scope;
  }

  private group(k: string): Branch | undefined {
    return this.config.fields.find(
      (field) => field.type === "group" && String(field.key) === k,
    );
  }

  private path(key: PropertyKey): string {
    return `${this.host.prefix}${String(key)}`;
  }

  /**
   * Writes one key of the scope's object, without the bookkeeping of
   * `set`: a scope under this one writes its object through here.
   */
  private write(k: string, value: unknown): void {
    this.host.write({
      ...this.host.read(),
      [k]: this.host.shape(k, value),
    });
  }
}
