import type { GalleryEmits, GalleryRegion } from "../types/components/gallery";
import type { RecordData } from "@zoobzio/gallery";

/** The service events the gallery relays as emits. Each is a declared emit. */
export const GALLERY_EVENTS = [
  "loaded",
  "appended",
  "sorted",
  "filtered",
  "restored",
] as const satisfies readonly (keyof GalleryEmits<RecordData>)[];

export const GALLERY_EMPTY_TEXT = "Nothing yet";
export const GALLERY_MORE_LABEL = "Load more";
export const GALLERY_SEARCH_PLACEHOLDER = "Search...";
export const GALLERY_SORT_LABEL = "Sort";
export const GALLERY_REFRESH_LABEL = "Refresh";

/** The regions of a card that hold text, in the order a card draws them. */
export const GALLERY_REGIONS = [
  "eyebrow",
  "title",
  "subtitle",
  "body",
  "footer",
] as const satisfies readonly GalleryRegion[];

/**
 * The regions a gallery with no card of its own fills, in the order it
 * hands them the service's columns that are no picture.
 */
export const GALLERY_DEFAULT_REGIONS = [
  "title",
  "subtitle",
  "footer",
] as const satisfies readonly GalleryRegion[];
