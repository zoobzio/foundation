import type { Resolved } from "@zoobzio/blocks";

/**
 * The service a block is drawn from, where its renderer draws from a
 * machine of its own, a table's, say: all the blocks ask of one is its
 * first load.
 */
export type BlockService = {
  readonly initialized: boolean;
  init(): Promise<unknown>;
};

/**
 * Makes the service of a block of one renderer. `key` is the block's
 * own among every block of the app, and moves with what the service is
 * made from, so it keys the service's store. Called where the Nuxt app
 * is at hand.
 */
export type BlockServiceMaker = (key: string, block: Resolved) => BlockService;

/**
 * What makes the service of a block, by its renderer. A renderer with no
 * entry draws from its props alone.
 */
export type BlockServiceMakers = Partial<Record<string, BlockServiceMaker>>;

/**
 * What answers with the service of a block of a blocks service: nothing
 * for a block whose renderer has none, one nothing was fetched for, and
 * one whose service cannot be made.
 */
export type BlockServiceResolver = (
  block: Resolved,
) => BlockService | undefined;
