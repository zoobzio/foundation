import type { Actions, Config, State } from "../types";
import type { Scope, ScopeLedger, ScopeShapers } from "./types";
import type { Loose } from "./util";

import { FormScope } from "./service";
import { verify } from "./util";

/**
 * Builds the root scope of a form over its container: the scope over the
 * whole payload, from which `scope` reaches every group. Throws where a
 * group field's key has no object schema. `config` must be frozen.
 *
 * The scope works on records and string keys; the overload types it by
 * `T`, which the field tree and the schema guarantee at every
 * instantiation and the checker cannot prove for an unresolved `T`.
 */
export function makeScope<T>(
  id: string,
  config: Config<T>,
  state: State<T>,
  actions: Actions<T>,
): Scope<T>;
export function makeScope(
  id: string,
  config: Loose,
  state: ScopeLedger,
  actions: ScopeShapers,
): unknown {
  verify(id, config.fields, config.schema);
  return new FormScope(config, {
    id,
    prefix: "",
    ledger: state,
    read: () => state.payload,
    vacant: () => false,
    write: (next) => {
      state.payload = next;
    },
    shape: (key, value) => {
      const action = actions.middleware?.[key];
      return action && value !== undefined ? action(value) : value;
    },
  });
}
