import type { Config, State } from "./types";

import { draft } from "./scope/util";

/**
 * Builds the initial state container from config defaults. The result is a
 * plain object. Wrap it in a reactive proxy to track reads and writes. The
 * payload starts as a copy of `config.defaults`, each group's object
 * copied with it, and holds an empty object for every required group.
 */
export const createFormState = <T>(config: Config<T>): State<T> => ({
  initialized: false,
  payload: draft(config),
  errors: {},
  touched: new Set(),
  submitting: false,
  submitted: false,
});
