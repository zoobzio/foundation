import type { TocDefinition } from "../types/components/toc";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";

import { define } from "../utils/definition";

/**
 * Creates a table of contents definition. A plain object returns as is.
 * A ref or getter returns a computed definition that tracks its source.
 */
export function defineToc(definition: TocDefinition): TocDefinition;
export function defineToc(
  definition: DefinitionSource<TocDefinition>,
): ComputedRef<TocDefinition>;
export function defineToc(
  definition: TocDefinition | DefinitionSource<TocDefinition>,
): TocDefinition | ComputedRef<TocDefinition> {
  return define(definition);
}
