import { useState } from "#app";

/** The key of the `useState` record a block's service keeps its state in. */
const named = (key: string): string => `block-service-${key}`;

/**
 * The Nuxt backing for the state container of a block's own service, a
 * table block's table, say: one `useState` record keyed
 * `block-service-<key>`. Its value is a reactive proxy, so the service's
 * field writes are tracked, and it survives SSR hydration, what a server
 * loaded into it included: a page built ahead draws what it was built
 * with, and loads nothing again. `initial` shapes the record once, when
 * it is first created; later calls under the same key get the record as
 * it stands.
 */
export const accessBlockService = <S extends object>(
  key: string,
  initial: () => S,
): S => useState<S>(named(key), initial).value;

/**
 * The state container of a block's service as it stands, where one was
 * made under the key: what is carried with a page's data.
 */
export const readBlockService = (key: string): object | undefined =>
  useState<object | undefined>(named(key)).value;

/**
 * Seeds the state container of a block's service with what another
 * service left in it, where none is held under the key yet: the service
 * that is made over it then starts from what was loaded where the page
 * was built. A container that is held already is left as it stands.
 */
export const seedBlockService = (key: string, state: object): void => {
  useState<object>(named(key), () => state);
};
