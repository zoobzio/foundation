import type { GalleryColumn } from "../src/types";

/** A sermon, as the tests' galleries hold one. */
export type Sermon = {
  slug: string;
  title: string;
  speaker: string;
  given: string;
};

export const sermon = (
  slug: string,
  title: string,
  rest: Partial<Sermon> = {},
): Sermon => ({
  slug,
  title,
  speaker: "ada",
  given: "2026-03-01T10:00:00Z",
  ...rest,
});

/** Five sermons, in the order a backend hands them over with no sort. */
export const sermons: Sermon[] = [
  sermon("e5", "Echo"),
  sermon("d4", "Delta", { speaker: "grace" }),
  sermon("c3", "Charlie"),
  sermon("b2", "Bravo", { speaker: "grace" }),
  sermon("a1", "Alpha"),
];

export const columns: GalleryColumn<Sermon>[] = [
  { key: "title", label: "Title", sortable: true },
  {
    key: "speaker",
    label: "Speaker",
    type: "enum",
    values: ["ada", "grace"],
  },
  {
    key: "given",
    label: "Given",
    type: "datetime",
    sortable: true,
    sortKey: "given_at",
    operators: ["on", "before", "after"],
    defaultOperator: "on",
  },
];
