import type { Draft, GroupKeys, GroupOf, Scope, Value } from "./scope/types";
import type {
  Actions,
  Config,
  Event,
  Events,
  FieldState,
  Keys,
  Listener,
  Options,
  Service,
  State,
} from "./types";
import type { Emitter } from "@zoobzio/kit";

import { makeEmitter, makeProxy } from "@zoobzio/kit";
import { FORM_STATE_FIELDS } from "./constants";
import { makeScope } from "./scope/root";
import { draft, paths } from "./scope/util";
import { flatten } from "./util";

/**
 * A record as the draft it is: complete, so every property a draft may
 * hold is present. The checker cannot derive `Draft<T>` from `T` for an
 * unresolved `T`; the overload states it.
 */
function drafted<T>(data: T): Draft<T>;
function drafted(data: unknown): unknown {
  return data;
}

/**
 * The headless form machine. Owns the payload, per-key validation against
 * the Zod schema, the touched set, and the submit lifecycle; delegates the
 * init and submit side effects to `actions`.
 *
 * The service reads and writes the `state` container through the `options`
 * middleware. The container can be a plain object or a reactive proxy; the
 * service replaces each member as a whole. Each write emits `change`, and
 * the lifecycle methods emit `initialized`, `submitted`, `rejected`,
 * `restored`, `reset`, and `failed`. `on` subscribes.
 *
 * A group field maps one object of the payload, and `scope` yields the
 * per-key methods over it. The service is the scope over the whole
 * payload: its own per-key methods are those of its root scope.
 */
export class FormService<T> implements Service<T> {
  /**
   * The config, shallow-frozen. A frozen object is never wrapped by a
   * reactive proxy (Vue's `reactive` skips non-extensible targets), so the
   * schema stays raw however the consumer holds the service. Zod defines
   * `_zod` on every schema as non-configurable, and a proxy that wraps the
   * schema trips the Proxy `get` invariant on the first parse.
   */
  public readonly config: Config<T>;
  private readonly state: State<T>;
  private readonly emitter: Emitter<Events<T>> = makeEmitter();
  private readonly root: Scope<T>;

  constructor(
    public readonly id: string,
    config: Config<T>,
    state: State<T>,
    private readonly actions: Actions<T> = {},
    options: Options<T> = {},
  ) {
    this.config = Object.freeze({ ...config });
    this.state = makeProxy(state, FORM_STATE_FIELDS, options, this.emitter);
    this.root = makeScope(id, this.config, this.state, actions);
  }

  on<E extends Event<T>>(event: E, listener: Listener<T, E>): () => void {
    return this.emitter.on(event, listener);
  }

  // --- state -----------------------------------------------------------

  get initialized(): boolean {
    return this.state.initialized;
  }
  get payload(): Draft<T> {
    return this.state.payload;
  }
  set payload(data: Draft<T>) {
    this.update(data);
  }
  get errors(): Record<string, string> {
    return this.state.errors;
  }
  get touched(): Set<string> {
    return this.state.touched;
  }
  get submitting(): boolean {
    return this.state.submitting;
  }
  get submitted(): boolean {
    return this.state.submitted;
  }

  // --- derived ---------------------------------------------------------

  get valid(): boolean {
    return this.config.schema.safeParse(this.payload).success;
  }

  field<K extends keyof T>(key: K): FieldState<Value<T, K>> {
    return this.root.field(key);
  }

  scope<K extends GroupKeys<T>>(key: K): Scope<GroupOf<T, K>> {
    return this.root.scope(key);
  }

  // --- lifecycle -------------------------------------------------------

  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    if (this.actions.init) {
      try {
        await this.actions.init(this);
      } catch (cause) {
        this.emitter.emit("failed", { id: this.id, stage: "init", cause });
        throw cause;
      }
    }

    this.state.initialized = true;
    this.emitter.emit("initialized", { id: this.id, data: this.payload });
    return true;
  }

  // --- validation ------------------------------------------------------

  check(key: keyof T): boolean {
    return this.root.check(key);
  }

  validate(payload: Draft<T> = this.payload): boolean {
    const result = this.config.schema.safeParse(payload);
    if (result.success) return true;

    this.state.errors = flatten(result.error);
    this.state.touched = new Set(paths(this.config.fields));
    return false;
  }

  // --- payload ---------------------------------------------------------

  set<K extends keyof T>(key: K, value: Value<T, K> | undefined): void;
  set<V>(key: Keys<T, V>, value: V | undefined): void;
  set<K extends keyof T>(key: K, value: Value<T, K> | undefined): void {
    this.root.set(key, value);
  }

  update(data: Draft<T>): void {
    this.root.update(data);
  }

  restore(data: T): void {
    try {
      this.config.schema.parse(data);
    } catch (cause) {
      this.emitter.emit("failed", { id: this.id, stage: "restore", cause });
      throw cause;
    }
    this.reset();
    this.update(drafted(data));
    this.emitter.emit("restored", { id: this.id, data });
  }

  touch(key: keyof T): void {
    this.root.touch(key);
  }

  // --- submit ----------------------------------------------------------

  async submit(): Promise<void> {
    if (!this.validate()) {
      this.emitter.emit("rejected", {
        id: this.id,
        data: this.payload,
        errors: this.errors,
      });
      return;
    }

    this.state.submitting = true;
    try {
      this.config.schema.parse(this.payload);
      if (this.actions.submit) {
        await this.actions.submit(this);
      }
      this.state.submitted = true;
      this.emitter.emit("submitted", { id: this.id, data: this.payload });
    } catch (cause) {
      this.emitter.emit("failed", { id: this.id, stage: "submit", cause });
      throw cause;
    } finally {
      this.state.submitting = false;
    }
  }

  reset(): void {
    this.state.payload = draft(this.config);
    this.state.errors = {};
    this.state.touched = new Set();
    this.state.submitted = false;
    this.emitter.emit("reset", { id: this.id, data: this.payload });
  }
}
