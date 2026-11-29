import type {
  Change as KitChange,
  Changers as KitChangers,
  Changes as KitChanges,
  Listener as KitListener,
  Middleware as KitMiddleware,
  Options as KitOptions,
  Text,
} from "@zoobzio/kit";

import type { ZodType } from "zod";

/**
 * A selectable item of a select, multi-select, or radio field. `V` is the
 * value type: `string` by default, or the literal union of a payload
 * property, so the options of a field over `role: "admin" | "member"` are
 * checked against that union. Structurally identical to the view-side
 * option shape, so a field's options bind straight to the control.
 */
export interface Option<V extends string = string> {
  value: V;
  label: Text;
  disabled?: boolean;
}

/**
 * Colspan over a 12-column grid.
 */
export type Colspan = 2 | 3 | 4 | 6 | 8 | 9 | 10 | 12;

/**
 * Keys of `T` whose value accepts `V` — what ties a field variant to the
 * payload properties its control can write. `V` is wrapped in a tuple so
 * union values (`boolean`) don't distribute.
 */
export type Keys<T, V> = {
  [K in keyof T]-?: [V] extends [T[K]] ? K : never;
}[keyof T];

/**
 * The value a single-choice control (select, radio) over property `K`
 * writes: the property's own type when it is a string literal union, else
 * `string`. Null and undefined are set aside, so an optional or nullable
 * property narrows by its defined type.
 */
export type Choice<T, K extends keyof T> =
  NonNullable<T[K]> extends infer S extends string ? S : string;

/**
 * The item a multi-choice control (multi-select) over property `K`
 * writes: the element type when the property is an array of string
 * literals, else `string`.
 */
export type ChoiceItem<T, K extends keyof T> =
  NonNullable<T[K]> extends readonly (infer S extends string)[] ? S : string;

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
 * Shared base for all field variants. `V` is the value type the variant's
 * control writes; `key` may only point at a payload property that accepts it.
 * `hint` is help text shown with the control and announced as its
 * description; it is display-only, so the schema stays the contract.
 */
export type FieldBase<T, V> = {
  key: Keys<T, V>;
  label: Text;
  hint?: Text;
  disabled?: boolean;
  required?: boolean;
  colspan?: Colspan;
};

/**
 * Text-like inputs (text, email, password, tel, url).
 */
export type TextField<T> = FieldBase<T, string> & {
  type: "text" | "email" | "password" | "tel" | "url";
  placeholder?: Text;
  maxLength?: number;
};

/**
 * Numeric input.
 */
export type NumberField<T> = FieldBase<T, number> & {
  type: "number";
  placeholder?: Text;
  min?: number;
  max?: number;
  step?: number;
};

/**
 * Textarea input.
 */
export type TextareaField<T> = FieldBase<T, string> & {
  type: "textarea";
  placeholder?: Text;
  rows?: number;
  maxLength?: number;
};

/**
 * Single select. `V` is the value the control writes and the options
 * carry: `string`, or the literal union of the payload property it keys.
 * In `Field<T>` the variant is instantiated once per payload property with
 * `Choice<T, K>`, so a select over a union-typed property infers `V` from
 * the payload and its options are checked against it.
 */
export type SelectField<T, V extends string = string> = FieldBase<T, V> & {
  type: "select";
  placeholder?: Text;
  options: Option<V>[];
};

/**
 * Multi select. `V` is the item type, as `ChoiceItem<T, K>` resolves it
 * for the property the field keys.
 */
export type MultiSelectField<T, V extends string = string> = FieldBase<
  T,
  V[]
> & {
  type: "multi-select";
  placeholder?: Text;
  options: Option<V>[];
};

/**
 * Checkbox (boolean).
 */
export type CheckboxField<T> = FieldBase<T, boolean> & {
  type: "checkbox";
};

/**
 * Radio group. `V` is the value the control writes, as `Choice<T, K>`
 * resolves it for the property the field keys.
 */
export type RadioField<T, V extends string = string> = FieldBase<T, V> & {
  type: "radio";
  options: Option<V>[];
  orientation?: "horizontal" | "vertical";
};

/**
 * Date picker.
 */
export type DateField<T> = FieldBase<T, Date> & {
  type: "date";
  placeholder?: Text;
  minDate?: Date;
  maxDate?: Date;
};

/**
 * Native date and time inputs. The value is the input's string form:
 * `HH:mm` for `time`, `YYYY-MM-DDTHH:mm` for `datetime-local`, and
 * `YYYY-MM-DD` for `date-input`, which renders `<input type="date">`.
 * `min` and `max` take the same string form. `step` is in seconds, or in
 * days for `date-input`, as the native attribute reads it. For a `Date`
 * value and a calendar, use `date`.
 */
export type TemporalField<T> = FieldBase<T, string> & {
  type: "time" | "datetime-local" | "date-input";
  min?: string;
  max?: string;
  step?: number;
};

/**
 * Tags input.
 */
export type TagsInputField<T> = FieldBase<T, string[]> & {
  type: "tags-input";
  placeholder?: Text;
  max?: number;
  delimiter?: string;
};

/**
 * Single file upload. The value is the picked `File`, or undefined once
 * cleared. `accept` and `capture` read as the native attributes do. Size
 * and type limits belong to the schema (`z.file().max(...).mime(...)`).
 */
export type FileField<T> = FieldBase<T, File> & {
  type: "file";
  accept?: string;
  capture?: "user" | "environment";
};

/**
 * Multiple file upload. The value is the picked files; a new pick replaces
 * the list, and an empty list stands for no pick. `accept` and `capture`
 * read as the native attributes do. A count limit belongs to the schema
 * (`z.array(z.file()).max(...)`).
 */
export type MultiFileField<T> = FieldBase<T, File[]> & {
  type: "multi-file";
  accept?: string;
  capture?: "user" | "environment";
};

/**
 * Single image. The value is the stored image's URL, a newly picked
 * `File`, or undefined once removed, so the payload says what the submit
 * action owes the server: a `File` is uploaded, a string is kept, and an
 * empty value where the record held a URL is a removal. `accept` (images
 * of any type when unset) and `capture` read as the native attributes do.
 * The schema takes both forms
 * (`z.union([z.string(), z.file().max(...).mime(...)]).optional()`).
 */
export type ImageField<T> = FieldBase<T, File | string> & {
  type: "image";
  accept?: string;
  capture?: "user" | "environment";
};

/**
 * A heading level a rich text field offers.
 */
export type RichTextLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The feature set of a rich text field: which nodes and marks its editor
 * offers. Every feature is on unless turned off; `headings` lists the
 * levels offered, and `false` removes headings. Structurally identical to
 * the editor service's config, so a field's features bind straight to the
 * editor without a dependency on it.
 */
export type RichTextFeatures = {
  headings?: RichTextLevel[] | false;
  lists?: boolean;
  links?: boolean;
  code?: boolean;
  blockquote?: boolean;
  rule?: boolean;
  history?: boolean;
};

/**
 * Rich text, edited in a WYSIWYG editor. The value is the document as an
 * HTML string, so the schema validates a string (`z.string()`) and the
 * payload stays serializable; an empty document writes `""`, so `min(1)`
 * marks a required field. `features` narrows what the editor offers.
 */
export type RichTextField<T> = FieldBase<T, string> & {
  type: "richtext";
  features?: RichTextFeatures;
};

/**
 * Every field a control renders: the variants that write one payload
 * value. The choice variants (select, multi-select, radio) are
 * instantiated once per payload property, with the property's own string
 * type as the option value, so a field over `role: "admin" | "member"`
 * keys the property and types its options by the union, while a field
 * over a `string` property keeps `Option<string>`.
 */
export type ControlField<T> =
  | TextField<T>
  | NumberField<T>
  | TextareaField<T>
  | { [K in keyof T]-?: SelectField<T, Choice<T, K>> }[keyof T]
  | { [K in keyof T]-?: MultiSelectField<T, ChoiceItem<T, K>> }[keyof T]
  | CheckboxField<T>
  | { [K in keyof T]-?: RadioField<T, Choice<T, K>> }[keyof T]
  | DateField<T>
  | TemporalField<T>
  | TagsInputField<T>
  | FileField<T>
  | MultiFileField<T>
  | ImageField<T>
  | RichTextField<T>;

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
 * Discriminated union of all field types: the controls, and a group per
 * payload property that holds a plain object.
 */
export type Field<T> =
  | ControlField<T>
  | {
      [K in keyof T]-?: [GroupOf<T, K>] extends [never]
        ? never
        : GroupField<T, K>;
    }[keyof T];

/**
 * Config the consumer provides — the fields, the Zod schema (the form's
 * intrinsic contract), and the default payload.
 */
export type Config<T> = {
  fields: Field<T>[];
  schema: ZodType<T> & { shape: Record<string, ZodType> };
  defaults?: Draft<T>;
};

/**
 * The state container the service reads and writes: the payload, the
 * per-key errors, the touched keys, and the lifecycle flags. The container
 * can be a plain object or a reactive proxy. The service replaces each
 * member as a whole, so a proxy tracks every change.
 */
export type State<T> = {
  initialized: boolean;
  payload: Draft<T>;
  errors: Record<string, string>;
  touched: Set<string>;
  submitting: boolean;
  submitted: boolean;
};

export type StateKey = keyof State<unknown>;

/**
 * The kit's state mechanisms bound to this service's container: per-field
 * middleware, the read/write options, and the change objects.
 */
export type Middleware<T> = KitMiddleware<State<T>>;
export type Options<T> = KitOptions<State<T>>;
export type Changes<T> = KitChanges<State<T>>;
export type Change<T, K extends StateKey = StateKey> = KitChange<State<T>, K>;
export type Changers<T> = KitChangers<State<T>>;

/**
 * One field's slice of the state: its payload value, its error once the
 * field is touched, and whether it has been touched. For a group the
 * value is the group's object as it stands, and the error is the one the
 * schema reports on the object itself.
 */
export type FieldState<V> = {
  value: V | undefined;
  error: string | undefined;
  touched: boolean;
};

/**
 * The consumer-supplied behavior: the optional init/submit lifecycle and
 * per-key value middleware applied on `set`.
 */
export type Actions<T> = {
  init?: (service: Service<T>) => Promise<void>;
  submit?: (service: Service<T>) => Promise<void>;
  middleware?: {
    [K in keyof T]?: (value: T[K]) => T[K];
  };
};

/**
 * The stage of the lifecycle a failure came from.
 */
export type FailureStage = "init" | "restore" | "submit";

/**
 * The events of a form service, keyed by name. Each value is the argument
 * list of a listener. The service emits after the write lands, so a listener
 * reads the new state.
 *
 * - `change`: any field of the container was written.
 * - `initialized`: the init lifecycle ran. `data` is the payload.
 * - `submitted`: the submit action settled on a valid payload.
 * - `rejected`: submit stopped on validation. `errors` is the error record.
 * - `restored`: a record passed the schema and replaced the payload.
 * - `reset`: the payload returned to the defaults.
 * - `failed`: the init action, a restore, or the submit action threw. The
 *   error is rethrown to the caller after the event; `cause` carries it.
 */
export type Events<T> = {
  change: [change: Change<T>];
  initialized: [event: { id: string; data: Draft<T> }];
  submitted: [event: { id: string; data: Draft<T> }];
  rejected: [
    event: { id: string; data: Draft<T>; errors: Record<string, string> },
  ];
  restored: [event: { id: string; data: T }];
  reset: [event: { id: string; data: Draft<T> }];
  failed: [event: { id: string; stage: FailureStage; cause: unknown }];
};

export type Event<T> = keyof Events<T>;

export type Listener<T, E extends Event<T>> = KitListener<Events<T>, E>;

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
 * The imperative contract: the scope over the whole payload, plus the
 * lifecycle. `FormService<T>` declares `implements` against this, and the
 * actions receive it.
 */
export type Service<T> = Scope<T> & {
  readonly initialized: boolean;
  // Writable accessor pair — sets route through `update`.
  payload: Draft<T>;
  readonly submitting: boolean;
  readonly submitted: boolean;
  readonly valid: boolean;

  initialize(): Promise<boolean>;
  validate(payload?: Draft<T>): boolean;
  restore(data: T): void;
  submit(): Promise<void>;
  reset(): void;

  /**
   * Subscribes a listener to an event. Listeners run in subscription order.
   * An error in a listener propagates to the caller of the write. Returns a
   * function that removes the listener.
   */
  on<E extends Event<T>>(event: E, listener: Listener<T, E>): () => void;
};
