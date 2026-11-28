import type { BlocksDefinition } from "../types/components/blocks";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";

import { define } from "../utils/definition";

/**
 * Creates a blocks definition. A plain object returns as is. A ref or
 * getter returns a computed definition that tracks its source.
 */
export function defineBlocks(definition: BlocksDefinition): BlocksDefinition;
export function defineBlocks(
  definition: DefinitionSource<BlocksDefinition>,
): ComputedRef<BlocksDefinition>;
export function defineBlocks(
  definition: BlocksDefinition | DefinitionSource<BlocksDefinition>,
): BlocksDefinition | ComputedRef<BlocksDefinition> {
  return define(definition);
}
