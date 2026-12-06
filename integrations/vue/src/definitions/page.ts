import type { PageDefinition } from "../types/components/page";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";

import { define } from "../utils/definition";

/**
 * Creates a page definition. A plain object returns as is. A ref or
 * getter returns a computed definition that tracks its source.
 */
export function definePage(definition: PageDefinition): PageDefinition;
export function definePage(
  definition: DefinitionSource<PageDefinition>,
): ComputedRef<PageDefinition>;
export function definePage(
  definition: PageDefinition | DefinitionSource<PageDefinition>,
): PageDefinition | ComputedRef<PageDefinition> {
  return define(definition);
}
