import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { onMounted, shallowRef, toValue, watch } from "vue";

/** What a block asks of the service it draws: its first load. */
type Loaded = {
  readonly initialized: boolean;
  init(): Promise<unknown>;
};

/** Where a block over a service stands. */
type Status = "pending" | "ready" | "failed";

/**
 * The service of a block that draws from one: the service it is handed,
 * or, with none, a service of the block's own that it opens itself.
 *
 * A block that is handed its service draws it as it stands, on a server
 * as in a browser: whoever made the service loaded it, as the page the
 * block is in was built, and nothing is loaded here. A service that was
 * handed over with nothing loaded, as for a block a builder just added,
 * is loaded once the block is mounted.
 *
 * A block with no service opens one once it is mounted, and opens it
 * again where what it is opened from moves, as it does under a builder.
 * It stands as pending until the service has loaded, and as failed where
 * it could not be opened or loaded.
 *
 * @param given - The service the block was handed.
 * @param asked - What a service of the block's own is opened from, as a
 * value that moves when it does.
 * @param open - Opens a service of the block's own, with nothing loaded.
 */
export const useBlockService = <S extends Loaded>(
  given: MaybeRefOrGetter<S | undefined>,
  asked: () => string,
  open: () => Promise<S>,
): {
  service: ShallowRef<S | null>;
  status: ShallowRef<Status>;
  error: ShallowRef<string | null>;
} => {
  const handed = toValue(given);
  const service: ShallowRef<S | null> = shallowRef(null);
  if (handed) service.value = handed;
  const status = shallowRef<Status>(handed ? "ready" : "pending");
  const error = shallowRef<string | null>(null);

  /** Counts the opens, so one a later one overtook lands nothing. */
  let turn = 0;

  const said = (cause: unknown): string =>
    cause instanceof Error ? cause.message : String(cause);

  /** Draws a service that was handed over. */
  const take = (held: S) => {
    turn += 1;
    service.value = held;
    error.value = null;
    status.value = "ready";
  };

  /** Loads a service that was handed over with nothing loaded. */
  const fill = async (held: S) => {
    if (held.initialized) return;
    try {
      await held.init();
    } catch (cause) {
      if (service.value === held) error.value = said(cause);
    }
  };

  const make = async () => {
    const mine = ++turn;
    status.value = "pending";
    error.value = null;
    try {
      const made = await open();
      if (mine !== turn) return;
      await made.init();
      if (mine !== turn) return;
      service.value = made;
      status.value = "ready";
    } catch (cause) {
      if (mine !== turn) return;
      service.value = null;
      error.value = said(cause);
      status.value = "failed";
    }
  };

  // As it is set up, so a server draws the service too: nothing here
  // loads.
  watch(
    () => toValue(given),
    (held) => {
      if (held) take(held);
    },
    { flush: "sync" },
  );

  onMounted(() => {
    watch(
      () => toValue(given),
      (held) => {
        if (held) void fill(held);
      },
      { immediate: true },
    );
    watch(
      () => (toValue(given) ? null : asked()),
      (opened) => {
        if (opened !== null) void make();
      },
      { immediate: true },
    );
  });

  return { service, status, error };
};
