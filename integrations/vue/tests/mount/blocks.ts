import type { Block, Config, State } from "@zoobzio/blocks";

import { reactive } from "vue";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import { adapters, fakeBlocks } from "#test/data/blocks";

/**
 * A real blocks service over a reactive container and the test registry.
 * The shape every consumer builds.
 */
export const makeBlocks = (
  blocks: Block[] = fakeBlocks(),
  config: Config = {},
) => {
  const state = reactive(createBlocksState(blocks)) as State;
  const service = new BlocksService("test-blocks", config, state, {
    adapters,
  });
  return { service, state };
};
