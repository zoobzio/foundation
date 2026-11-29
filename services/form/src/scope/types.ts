import type { Colspan, Config, Field, FieldState, Keys } from "../types";
import type { Text } from "@zoobzio/kit";

/**
 * The object a group field can map: `V` itself when it is a plain object,
 * else `never`. Arrays, dates, files, maps, sets, and functions are values
 * a control writes whole, so they are not groups.
 */
export type Group<V> = [V] extends [
  | readonly unknown[]
  | Date
  | Blob
  | Map<unknown, unknown>
  | Set<unknown>
  | ((...args: never[]) => unknown),
]
  ? never
  : [V] extends [object]
    ? V
    : never;

/**
 * The object behind property `K` of `T`, null and undefined set aside:
 * what the fields of a group over `K` are typed against.
 */
export type GroupOf<T, K extends keyof T> = Group<NonNullable<T[K]>>;

/**
 * Keys of `T` a group field can map: the properties that hold a plain
 * object, optional and nullable ones included.
 */
export type GroupKeys<T> = {
  [K in keyof T]-?: [GroupOf<T, K>] extends [never] ? never : K;
}[keyof T];

/**
 * The payload while it is edited: every property optional, at every depth
 * of plain objects. A group may be half filled, so its object is a draft
 * too; any other value is held whole.
 */
export type Draft<T> = {
  [K in keyof T]?: [GroupOf<T, K>] extends [never]
    ? T[K]
    : Draft<GroupOf<T, K>> | Extract<T[K], null | undefined>;
};

/**
 * The value the payload holds at `K` once set: the property's own type,
 * or the draft of its object where `K` is a group.
 */
export type Value<T, K extends keyof T> = Required<Draft<T>>[K];

/**
 * A group: a section of the form over one object of the payload. `key`
 * names a property that holds a plain object, and `fields` are typed
 * against that object, so a group over `bar` yields `{ bar: { ... } }`
 * and groups nest to any depth. `disabled` applies to every field in the
 * group. A group has no `required`: its schema says whether the object
 * may be absent.
 *
 * `key` is `K` narrowed to the group keys, so a group over a property
 * that holds no plain object has no key to take, and code generic over
 * `T` can hand the key of any group field to `scope`.
 */
export type GroupField<T, K extends keyof T = keyof T> = {
  type: "group";
  key: K & GroupKeys<T>;
  label: Text;
  hint?: Text;
  disabled?: boolean;
  colspan?: Colspan;
  fields: Field<GroupOf<T, K>>[];
};

/**
 * What a field needs of the form: the payload it writes, the errors and
 * touched keys it reads, and the per-key methods. The service is one, over
 * the whole payload; `scope` yields one over the object of a group, with
 * keys, errors, and touched keys relative to that object. A scope holds no
 * state: it reads and writes the service's container.
 */
export type Scope<T> = {
  /** The form id; under a group, the parent's id and the group key. */
  readonly id: string;
  /** The fields, the schema, and the defaults at this depth. */
  readonly config: Config<T>;

  readonly payload: Draft<T>;
  readonly errors: Record<string, string>;
  readonly touched: Set<string>;

  /**
   * One field's slice of the state. `error` is gated on `touched`: an
   * untouched field reports no error even when `errors` holds one.
   */
  field<K extends keyof T>(key: K): FieldState<Value<T, K>>;

  /**
   * Validates one key and records its error. On a group key it validates
   * every field in the group.
   */
  check(key: keyof T): boolean;
  /**
   * Writes one key. On a group key it replaces the group's object, or
   * clears it with `undefined`, and drops the errors of its fields.
   *
   * The value-first overload serves code generic over `T` (the control
   * recipes): the checker cannot prove `V` assignable to `T[Keys<T, V>]`
   * for an unresolved `T`, but `Keys` guarantees it at every instantiation.
   * At concrete `T` a mismatched pair fails both overloads.
   */
  set: {
    <K extends keyof T>(key: K, value: Value<T, K> | undefined): void;
    <V>(key: Keys<T, V>, value: V | undefined): void;
  };
  /**
   * Writes every defined key. A group key merges: the fields the data
   * leaves out keep their values.
   */
  update(data: Draft<T>): void;
  /** Marks one key touched. On a group key it marks every field in it. */
  touch(key: keyof T): void;

  /**
   * The scope over the object of a group field. The same key yields the
   * same scope. Throws where no group field has the key.
   */
  scope<K extends GroupKeys<T>>(key: K): Scope<GroupOf<T, K>>;
};

/**
 * The container as a scope reads and writes it: the payload as a record,
 * and the errors and touched keys by full path.
 */
export type ScopeLedger = {
  payload: Record<string, unknown>;
  errors: Record<string, string>;
  touched: Set<string>;
};

/**
 * What a scope stands on: where its object lives and how it is written.
 * The service's container hosts the root scope over the payload; a scope
 * hosts each scope under it over the object of one group.
 */
export type ScopeHost = {
  /** The id of the scope: the form id, then each group key. */
  id: string;
  /** The path of the scope's object with a trailing dot; empty at the root. */
  prefix: string;
  /** The container: its errors and touched keys are held by full path. */
  ledger: Pick<ScopeLedger, "errors" | "touched">;
  /** The scope's object as it stands. */
  read: () => Record<string, unknown>;
  /** Whether the object is absent and its schema lets it be. */
  vacant: () => boolean;
  /** Replaces the scope's object. */
  write: (next: Record<string, unknown>) => void;
  /** Shapes one value on its way in. */
  shape: (key: string, value: unknown) => unknown;
};

/**
 * The value middleware as the root scope calls it: by string key, over
 * values it does not read.
 */
export type ScopeShapers = {
  middleware?: Record<string, ((value: unknown) => unknown) | undefined>;
};
