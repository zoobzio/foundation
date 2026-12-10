import type { PdfDefinition } from "../types/components/pdf";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";

import { define } from "../utils/definition";

/**
 * Creates a viewer definition. A plain object returns as is. A ref or
 * getter returns a computed definition that tracks its source.
 */
export function definePdf<I, O>(
  definition: PdfDefinition<I, O>,
): PdfDefinition<I, O>;
export function definePdf<I, O>(
  definition: DefinitionSource<PdfDefinition<I, O>>,
): ComputedRef<PdfDefinition<I, O>>;
export function definePdf<I, O>(
  definition: PdfDefinition<I, O> | DefinitionSource<PdfDefinition<I, O>>,
): PdfDefinition<I, O> | ComputedRef<PdfDefinition<I, O>> {
  return define(definition);
}
