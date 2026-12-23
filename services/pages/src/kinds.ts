import type { Kind } from "./types";
import type { ZodType, output } from "zod";

import { z } from "zod";
import { PAGES_FRAME_FOOTER, PAGES_FRAME_HEADER } from "./constants";

/**
 * The regions of a framed kind: the frame's two, around the kind's own.
 */
export type Framed<R extends string> =
  | typeof PAGES_FRAME_HEADER
  | R
  | typeof PAGES_FRAME_FOOTER;

/**
 * Frames a kind: the kind as given, with a `header` region before its
 * own and a `footer` after them. Each is a region as any other, a list
 * of blocks, and says nothing of what blocks it holds. The names are the
 * same under every framed kind, so a page recast from one to another
 * keeps what its header and its footer hold.
 *
 * A kind that names either region itself has it once, where the frame
 * puts it.
 */
export const frameKind = <S extends ZodType, const R extends string>(
  body: Kind<S, R>,
): Kind<S, Framed<R>> => {
  const own: Framed<R>[] = body.regions.filter(
    (name) => name !== PAGES_FRAME_HEADER && name !== PAGES_FRAME_FOOTER,
  );
  return {
    ...body,
    regions: [PAGES_FRAME_HEADER, ...own, PAGES_FRAME_FOOTER],
  };
};

/**
 * A framed kind of one region: blocks one under another, between the
 * header and the footer.
 */
export const stackKind = frameKind({
  label: "Stack",
  description: "Blocks one under another",
  schema: z.object({}),
  regions: ["main"],
});

/**
 * A framed kind of two regions: blocks beside a narrower column, on the
 * side its config names, between the header and the footer.
 */
export const splitKind = frameKind({
  label: "Split",
  description: "Blocks beside a narrower column",
  schema: z.object({ side: z.enum(["start", "end"]).default("end") }),
  regions: ["main", "aside"],
});

/** The config of a stack page, as it is read. */
export type StackSettings = output<typeof stackKind.schema>;

/** The name of a region a stack page draws. */
export type StackRegion = (typeof stackKind.regions)[number];

/** The config of a split page, as it is read. */
export type SplitSettings = output<typeof splitKind.schema>;

/** The name of a region a split page draws. */
export type SplitRegion = (typeof splitKind.regions)[number];
