import type { GalleryDefinition } from "../types/components/gallery";
import type { DefinitionSource } from "../types/definition";
import type { ComputedRef } from "vue";
import type { RecordData } from "@zoobzio/gallery";

import { define } from "../utils/definition";

/**
 * Creates a gallery definition. A plain object returns as is. A ref or
 * getter returns a computed definition that tracks its source.
 */
export function defineGallery<T extends RecordData>(
  definition: GalleryDefinition<T>,
): GalleryDefinition<T>;
export function defineGallery<T extends RecordData>(
  definition: DefinitionSource<GalleryDefinition<T>>,
): ComputedRef<GalleryDefinition<T>>;
export function defineGallery<T extends RecordData>(
  definition: GalleryDefinition<T> | DefinitionSource<GalleryDefinition<T>>,
): GalleryDefinition<T> | ComputedRef<GalleryDefinition<T>> {
  return define(definition);
}
