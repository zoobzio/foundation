import type {
  GalleryCard,
  GalleryItem,
  GallerySortItem,
} from "../types/components/gallery";
import type {
  GalleryColumn,
  Property,
  RecordData,
  Service,
} from "@zoobzio/gallery";

import { GALLERY_DEFAULT_REGIONS, GALLERY_REGIONS } from "../constants/gallery";
import { cell } from "./format";

/**
 * A sortable column as an item of the sort menu. Its key is the column's
 * sort field, which `sortBy` takes when the item is selected. The column's
 * properties beyond the ones the gallery and its views read (what a layer
 * widens it with, such as an icon) are carried onto the item, so the menu
 * draws the column as the search does.
 */
export const gallerySortItem = <T extends RecordData>(
  gallery: Service<T>,
  column: GalleryColumn<T>,
): GallerySortItem => {
  const {
    key: _key,
    label,
    type: _t,
    sortable: _s,
    sortKey: _k,
    filterable: _f,
    operators: _o,
    defaultOperator: _d,
    values: _v,
    ...rest
  } = column;
  return { ...rest, key: gallery.sortFieldFor(column), label };
};

/** The gallery's sortable columns as the items of its sort menu. */
export const gallerySortItems = <T extends RecordData>(
  gallery: Service<T>,
): GallerySortItem[] =>
  gallery.sortableColumns.map((column) => gallerySortItem(gallery, column));

/**
 * The card of a gallery that is handed none, read off its columns: the
 * first `image` column is the picture, and the first three of the rest,
 * but an `action` one, the title, the subtitle, and the footer.
 */
export const galleryCard = <T extends RecordData>(
  gallery: Service<T>,
): GalleryCard<T> => {
  const card: GalleryCard<T> = {};
  const texts: Property<T>[] = [];
  for (const { key, type } of gallery.columns) {
    if (type === "image") card.media ??= key;
    else if (type !== "action") texts.push(key);
  }
  GALLERY_DEFAULT_REGIONS.forEach((region, index) => {
    const key = texts[index];
    if (key !== undefined) card[region] = key;
  });
  return card;
};

/** What a record holds under a property, and nothing under none. */
const valueOf = <T extends RecordData>(
  record: T,
  property: Property<T> | undefined,
): unknown =>
  property === undefined ? undefined : Reflect.get(record, property);

/** A value as the text of a URL or a name: itself where it is text, and none otherwise. */
const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined;

/**
 * The records of a service as cards read them, by the card: each region
 * holds what the record does under its property, written as the
 * property's column says, in the gallery's locale, currency, and zone.
 * The first record leads.
 */
export const galleryItems = <T extends RecordData>(
  gallery: Service<T>,
  card: GalleryCard<T>,
): GalleryItem<T>[] => {
  const { locale, currency, timeZone } = gallery;
  const read = (record: T, property: Property<T> | undefined): string =>
    property === undefined
      ? ""
      : cell(
          valueOf(record, property),
          gallery.column(property)?.type,
          locale,
          currency,
          timeZone,
        );
  const { link } = card;
  return gallery.records.map((record, index) => {
    const [eyebrow, title, subtitle, body, footer] = GALLERY_REGIONS.map(
      (region) => read(record, card[region]),
    );
    const src = textOf(valueOf(record, card.media));
    return {
      key: gallery.keyOf(record),
      record,
      lead: index === 0,
      media:
        src === undefined
          ? undefined
          : {
              src,
              alt: textOf(valueOf(record, card.mediaAlt)) ?? title ?? "",
            },
      eyebrow: eyebrow ?? "",
      title: title ?? "",
      subtitle: subtitle ?? "",
      body: body ?? "",
      footer: footer ?? "",
      link:
        typeof link === "function"
          ? link(record)
          : textOf(valueOf(record, link)),
    };
  });
};
