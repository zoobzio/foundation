import type { GalleryColumn } from "@zoobzio/gallery";

/** A sermon, as the test galleries hold one. */
export type Sermon = {
  slug: string;
  title: string;
  speaker: string;
  given: string;
  minutes: number;
  cover: string;
  summary: string;
};

const sermon = (
  slug: string,
  title: string,
  given: string,
  speaker = "Ada",
): Sermon => ({
  slug,
  title,
  speaker,
  given,
  minutes: 30,
  cover: `/covers/${slug}.jpg`,
  summary: `On ${title.toLowerCase()}.`,
});

/** Five sermons, the latest first. */
export const fakeSermons: Sermon[] = [
  sermon("e5", "Echo", "2026-03-04T10:00:00Z"),
  sermon("d4", "Delta", "2026-03-03T10:00:00Z", "Grace"),
  sermon("c3", "Charlie", "2026-03-02T10:00:00Z"),
  sermon("b2", "Bravo", "2026-03-01T10:00:00Z", "Grace"),
  sermon("a1", "Alpha", "2026-02-28T10:00:00Z"),
];

export const fakeSermonColumns: GalleryColumn<Sermon>[] = [
  { key: "cover", label: "Cover", type: "image" },
  { key: "title", label: "Title", sortable: true },
  { key: "speaker", label: "Speaker", type: "enum" },
  { key: "given", label: "Given", type: "date", sortable: true },
  { key: "minutes", label: "Minutes", type: "number" },
];
