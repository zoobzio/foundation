import type { GalleryCard, GalleryItem } from "../types/components/gallery";
import type { ComputedRef, MaybeRefOrGetter } from "vue";
import type { RecordData, Service } from "@zoobzio/gallery";

import { computed, toValue } from "vue";
import { galleryCard, galleryItems } from "../utils/gallery";

/**
 * The gallery's view model over a service: the records as cards read
 * them, the leading one first. `gallery.vue` is one rendering of it; a
 * consumer's own component is another.
 *
 * @param service - The gallery service. Its state container must be
 * reactive for the view model to follow it.
 * @param card - What stands where on a card. Without one it is read off
 * the service's columns.
 */
export const useGallery = <T extends RecordData>(
  service: Service<T>,
  card?: MaybeRefOrGetter<GalleryCard<T> | undefined>,
): {
  items: ComputedRef<GalleryItem<T>[]>;
} => {
  const items = computed(() =>
    galleryItems(service, toValue(card) ?? galleryCard(service)),
  );
  return { items };
};
