import type { PageRegionSeed } from "../types/components/page";
import type { AnyBlock, Block, Context, Service } from "@zoobzio/blocks";
import type { Component } from "vue";

import { same } from "@zoobzio/pages";

/** What a failure says: an error's message, or the thing as a string. */
export const pageMessage = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);

/** The component that draws a kind, where the layouts hold one for it. */
export const pageLayout = (
  layouts: Record<string, Component | undefined>,
  kind: string,
): Component | null => (Object.hasOwn(layouts, kind) && layouts[kind]) || null;

/** The id the blocks service of a region goes by. */
export const pageRegionId = (scope: string | undefined, name: string): string =>
  `page-${scope === undefined ? "" : `${scope}-`}${name}`;

/**
 * A region's list as blocks of the app's adapters. A page holds its
 * blocks with nothing assumed of their types, and the service it hands
 * them to reads each through its adapter's schema.
 */
export function pageBlocks(blocks: AnyBlock[]): Block[];
export function pageBlocks(blocks: unknown): unknown {
  return blocks;
}

/** What a region's service is made from. */
export const pageRegionSeed = (
  scope: string | undefined,
  name: string,
  blocks: AnyBlock[],
  context: () => Partial<Context> = () => ({}),
): PageRegionSeed => ({
  id: pageRegionId(scope, name),
  name,
  scope,
  blocks: pageBlocks(blocks),
  context,
});

/**
 * Brings a region's service to the list the page holds, where the two
 * differ. A block that stays, by id, keeps what was fetched for it.
 *
 * @returns The ids of the blocks that stayed with another payload: what
 * is held for each is of the payload it had.
 */
export const pageRegionSync = (
  service: Service,
  blocks: AnyBlock[],
): string[] => {
  const held: AnyBlock[] = service.blocks;
  if (same(held, blocks)) return [];
  const before = new Map(held.map((block) => [block.id, block.payload]));
  service.load(pageBlocks(blocks));
  return blocks
    .filter(
      (block) =>
        before.has(block.id) && !same(before.get(block.id), block.payload),
    )
    .map((block) => block.id);
};

/**
 * Fetches what a region's service holds nothing for. Where nothing was
 * ever fetched, that is every block, through the service's `init`.
 * Otherwise it is the blocks that never were, those new to the list,
 * those named as `changed`, and those fetched in another context: what
 * their adapter reads of it has moved, as where the page is drawn at
 * another address. A block that is being fetched is left to the
 * fetch that is out: another service over the same container asked for
 * it, as where a page is drawn twice while one takes the other's place.
 */
export const pageRegionFetch = async (
  service: Service,
  changed: readonly string[] = [],
): Promise<void> => {
  const blocks = service.resolved;
  if (
    !service.initialized &&
    blocks.every((block) => block.status === "idle")
  ) {
    await service.init();
    return;
  }
  const ids = blocks
    .filter((block) => block.status === "idle" || changed.includes(block.id))
    .map((block) => block.id);
  // What each fetch asks is held as it is called, so the refresh that
  // follows asks for none of them again.
  await Promise.all([...ids.map((id) => service.fetch(id)), service.refresh()]);
};
