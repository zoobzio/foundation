import type { BlockEditorDefinition } from "../types/components/block-editor";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";

import { define } from "../utils/definition";

/**
 * Creates a block editor definition. A plain object returns as is. A ref
 * or getter returns a computed definition that tracks its source.
 */
export function defineBlockEditor(
  definition: BlockEditorDefinition,
): BlockEditorDefinition;
export function defineBlockEditor(
  definition: DefinitionSource<BlockEditorDefinition>,
): ComputedRef<BlockEditorDefinition>;
export function defineBlockEditor(
  definition: BlockEditorDefinition | DefinitionSource<BlockEditorDefinition>,
): BlockEditorDefinition | ComputedRef<BlockEditorDefinition> {
  return define(definition);
}
