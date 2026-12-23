import type {
  BlockService,
  BlockServiceMakers,
  BlockServiceResolver,
} from "../types/block-services";
import type { Resolved } from "@zoobzio/blocks";

import { toRaw } from "vue";

/** A text as a short key: the same for the same text, on a server and in a browser. */
const digest = (text: string): string => {
  let hash = 5381;
  for (let at = 0; at < text.length; at += 1) {
    hash = (Math.imul(hash, 33) ^ text.charCodeAt(at)) >>> 0;
  }
  return hash.toString(36);
};

/**
 * The resolver of each blocks service the layer made, by the service:
 * what `createBlocks` leaves for the layer's Blocks to draw from.
 */
const resolvers = new WeakMap<object, BlockServiceResolver>();

/**
 * The key each block's service was made under, by the blocks service
 * and the block's id: what its store is keyed by.
 */
const keys = new WeakMap<object, Map<string, string>>();

/**
 * Makes what answers with the service of each block of a blocks service,
 * and holds it for the service. A block's service is made the first time
 * it is asked for, and again where what it is made from has moved: the
 * props that were fetched for the block, and its draw. Nothing for a
 * block whose renderer has no service, one nothing was fetched for, and
 * one whose service cannot be made, as where the app has no such
 * dataset: the block then stands as its renderer leaves it.
 *
 * A service is keyed by the blocks' id, the block's, and what it was
 * made from, so a server and a browser key the same block the same, and
 * a block that was edited starts anew.
 *
 * @param blocks - The blocks service.
 * @param makers - What makes a block's service, by its renderer.
 * @param within - Runs the making where the Nuxt app is at hand.
 */
export const blockServices = (
  blocks: { readonly id: string },
  makers: BlockServiceMakers,
  within: (make: () => BlockService) => BlockService,
): BlockServiceResolver => {
  const made = new Map<
    string,
    { signature: string; service: BlockService | undefined }
  >();
  const keyed = new Map<string, string>();
  keys.set(blocks, keyed);
  const resolver: BlockServiceResolver = (block) => {
    const make = block.renderer ? makers[block.renderer] : undefined;
    if (!make || block.props === null || block.props === undefined) return;
    const signature = JSON.stringify([block.renderer, block.props, block.draw]);
    const before = made.get(block.id);
    if (before?.signature === signature) return before.service;
    const key = `${blocks.id}-${block.id}-${digest(signature)}`;
    let service: BlockService | undefined;
    try {
      service = within(() => make(key, block));
      keyed.set(block.id, key);
    } catch {
      service = undefined;
      keyed.delete(block.id);
    }
    made.set(block.id, { signature, service });
    return service;
  };
  resolvers.set(blocks, resolver);
  return resolver;
};

/**
 * The service of a block of a blocks service the layer made: what the
 * layer's Blocks hands the component that draws the block. Nothing for
 * a blocks service of another making.
 */
export const blockServiceOf = (
  blocks: object,
  block: Resolved,
): BlockService | undefined => resolvers.get(toRaw(blocks))?.(block);

/**
 * The key the service of a block was made under, where the block has
 * one: what `blockServiceOf` answered with for it stands over the store
 * of that key. The service is made where it was not yet.
 */
export const blockServiceKey = (
  blocks: object,
  block: Resolved,
): string | undefined =>
  blockServiceOf(blocks, block)
    ? keys.get(toRaw(blocks))?.get(block.id)
    : undefined;
