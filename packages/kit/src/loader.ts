import type {
  KeyedLoader,
  KeyedLoaderActions,
  KeyedLoaderState,
  Loader,
  LoaderActions,
  LoaderState,
} from "./types";

/**
 * Makes the loader of a service that holds what a fetch answered: the
 * first fetch, the fetch, the quiet refresh a sync polls, and the load of
 * a result the owner was handed. It owns the order between them, so each
 * service that loads keeps the same promises:
 *
 * - A fetch that settles after a later one began is dropped: what it
 *   loaded is no longer what was asked for. It lands nothing, leaves
 *   `loading` to the later one, and is not `settled`. A rejection still
 *   reaches its caller.
 * - A refresh is quiet: `loading` is the fetch's alone, so a service kept
 *   alive does not flicker. Nothing is asked before the first fetch, or
 *   while a fetch is out or the owner is `busy`.
 * - A refresh that comes back to an owner that has moved on since (a
 *   fetch began, the mark moved, the owner is busy, or its `version`
 *   changed) is dropped: what happened since is the newer word.
 * - A further batch, where the owner loads a batch at a time, is asked
 *   one at a time and never over a fetch: `appending` is its own flag, so
 *   what is held does not read as loading anew. A fetch, or a load, ends
 *   it: the batch that is out is of what is held no more, and is dropped.
 *
 * The loader writes `loading`, `initialized`, and `appending` to the
 * container and reads `since` from it; the result and the mark are the owner's to write, in
 * `land`. The counter lives in the closure, so a reactive proxy around the
 * owner changes nothing here.
 */
export const makeLoader = <P, R>(
  state: LoaderState,
  actions: LoaderActions<P, R>,
): Loader<R> => {
  /** Counts the fetches begun, and the loads: the last one is the one shown. */
  let request = 0;

  const now = (): string => (actions.now?.() ?? new Date()).toISOString();
  const busy = (): boolean => actions.busy?.() ?? false;

  /** What is held is about to be replaced: a batch that is out is dropped. */
  const begin = (): number => {
    request += 1;
    if (state.appending) state.appending = false;
    return request;
  };

  const fetch = async (): Promise<void> => {
    const id = begin();
    const params = actions.params();
    const at = now();
    state.loading = true;
    try {
      const result = await actions.fetch(params);
      if (id !== request) return;
      actions.land(result, at);
    } finally {
      if (id === request) {
        state.loading = false;
        actions.settled?.(params);
      }
    }
  };

  const init = async (): Promise<boolean> => {
    if (state.initialized) return true;
    state.initialized = true;
    await fetch();
    return true;
  };

  const refresh = async (since: string): Promise<void> => {
    const ask = actions.refresh;
    if (!ask || !state.initialized || state.loading || busy()) return;
    const id = request;
    const version = actions.version?.();
    const params = actions.params();
    const at = now();
    const answer = await ask(params, since);
    if (answer === undefined || answer === null || answer === false) return;
    const result = answer === true ? await actions.fetch(params) : answer;
    if (
      id !== request ||
      busy() ||
      version !== actions.version?.() ||
      state.since !== since
    ) {
      return;
    }
    actions.land(result, at);
    actions.settled?.(params);
  };

  const load = (result: R): void => {
    begin();
    actions.land(result, now());
    state.loading = false;
    state.initialized = true;
    actions.settled?.(actions.params());
  };

  const more = async (): Promise<void> => {
    const { next, append } = actions;
    if (!next || !append) return;
    if (!state.initialized || state.loading || state.appending) return;
    const params = next();
    if (params === null) return;
    const id = request;
    state.appending = true;
    try {
      const result = await actions.fetch(params);
      if (id !== request) return;
      // Before the owner's event, so a listener reads the batch as landed.
      state.appending = false;
      append(result);
    } finally {
      if (id === request && state.appending) state.appending = false;
    }
  };

  return { init, fetch, refresh, load, more };
};

/**
 * Makes the loader of a service that holds one result per key: a tree's
 * branches, say, each fetched as it opens. It keeps for each key the
 * promises `makeLoader` keeps for one result, and keeps the keys apart, so
 * a fetch of one never drops a fetch of another:
 *
 * - A fetch that settles after a later one of its key began, or after its
 *   key was dropped, lands nothing and is not `settled`. A rejection still
 *   reaches its caller.
 * - A refresh is quiet: it writes nothing to `pending`. Nothing is asked
 *   for a key that holds nothing, one a fetch is out for, or while the
 *   owner is `busy`.
 * - A refresh that comes back to a key that has moved on since (a fetch of
 *   it began, it was dropped, its mark moved, the owner is busy) is
 *   dropped.
 *
 * The loader writes `pending` to the container, a new array each time, so
 * a reactive proxy tracks it. What a key holds and its mark are the
 * owner's to write, in `land`, and to answer, in `since`.
 */
export const makeKeyedLoader = <P, R>(
  state: KeyedLoaderState,
  actions: KeyedLoaderActions<P, R>,
): KeyedLoader => {
  /** Counts the fetches begun and the drops, across the keys. */
  let count = 0;
  /** The last fetch begun, or drop, of each key. */
  const requests = new Map<string, number>();

  const now = (): string => (actions.now?.() ?? new Date()).toISOString();
  const busy = (): boolean => actions.busy?.() ?? false;

  const begin = (key: string): number => {
    count += 1;
    requests.set(key, count);
    return count;
  };

  const rest = (key: string): void => {
    if (!state.pending.includes(key)) return;
    state.pending = state.pending.filter((other) => other !== key);
  };

  const fetch = async (key: string): Promise<void> => {
    const id = begin(key);
    const params = actions.params(key);
    const at = now();
    if (!state.pending.includes(key)) state.pending = [...state.pending, key];
    try {
      const result = await actions.fetch(params, key);
      if (requests.get(key) !== id) return;
      actions.land(key, result, at);
    } finally {
      if (requests.get(key) === id) {
        rest(key);
        actions.settled?.(key, params);
      }
    }
  };

  const refresh = async (key: string): Promise<void> => {
    const ask = actions.refresh;
    const since = actions.since(key);
    if (!ask || since === null || state.pending.includes(key) || busy()) {
      return;
    }
    const id = requests.get(key);
    const params = actions.params(key);
    const at = now();
    const answer = await ask(params, since, key);
    if (answer === undefined || answer === null || answer === false) return;
    const result = answer === true ? await actions.fetch(params, key) : answer;
    if (requests.get(key) !== id || busy() || actions.since(key) !== since) {
      return;
    }
    actions.land(key, result, at);
    actions.settled?.(key, params);
  };

  const drop = (key?: string): void => {
    if (key === undefined) {
      for (const held of requests.keys()) begin(held);
      if (state.pending.length) state.pending = [];
      return;
    }
    begin(key);
    rest(key);
  };

  return { fetch, refresh, drop };
};
