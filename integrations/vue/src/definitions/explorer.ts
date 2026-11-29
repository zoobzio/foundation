import type { ExplorerDefinition } from "../types/components/explorer";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";

import { define } from "../utils/definition";

/**
 * Creates an explorer definition. A plain object returns as is. A ref or
 * getter returns a computed definition that tracks its source.
 */
export function defineExplorer<T>(
  definition: ExplorerDefinition<T>,
): ExplorerDefinition<T>;
export function defineExplorer<T>(
  definition: DefinitionSource<ExplorerDefinition<T>>,
): ComputedRef<ExplorerDefinition<T>>;
export function defineExplorer<T>(
  definition: ExplorerDefinition<T> | DefinitionSource<ExplorerDefinition<T>>,
): ExplorerDefinition<T> | ComputedRef<ExplorerDefinition<T>> {
  return define(definition);
}
