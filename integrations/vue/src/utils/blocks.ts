import type { BlockListDraw } from "../types/components/block-list";
import type { BlockBody, BlockRenderers } from "../types/components/blocks";
import type { Root } from "hast";

import { record } from "objectively";
import { BLOCK_EMBED_PROTOCOLS } from "../constants/blocks";

/**
 * What was fetched for a block, as the props of the component that draws
 * it: the object it is, or none where it is anything else.
 */
export const blockProps = (props: unknown): Record<string, unknown> =>
  record(props) ? props : {};

/**
 * Renderers laid over renderers, member by member under each key: an
 * entry that names a `component` alone keeps the `draw` schema of the
 * one under it.
 */
export const blockRenderers = (
  ...layers: (BlockRenderers | undefined)[]
): BlockRenderers => {
  const merged: Record<string, BlockRenderers[keyof BlockRenderers]> = {};
  for (const layer of layers) {
    for (const [key, renderer] of Object.entries(layer ?? {})) {
      merged[key] = { ...merged[key], ...renderer };
    }
  }
  return merged;
};

/** Whether a body is rich text, a tree, and not plain text. */
export const isBlockTree = (body: BlockBody | undefined): body is Root =>
  typeof body === "object" && body !== null;

/**
 * The key a card or an entry is told by: its own, or its place among the
 * others.
 */
export const blockKey = (item: { key?: string }, index: number): string =>
  item.key ?? String(index);

/**
 * The address a frame loads: the one given, where it is `http`, `https`,
 * or a path of the site's own, and nothing otherwise. A `javascript:` or
 * a `data:` address would run in the page, so neither is loaded.
 */
export const blockEmbedSrc = (src: string): string | undefined => {
  const trimmed = src.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    return BLOCK_EMBED_PROTOCOLS.includes(new URL(trimmed).protocol)
      ? trimmed
      : undefined;
  } catch {
    return undefined;
  }
};

/** One formatter per way of reading a time. */
const formats = new Map<string, Intl.DateTimeFormat>();

/**
 * An entry's time as it is drawn: the text the draw's settings read it
 * as, and the instant it is. Neither for no time, for one that does not
 * read as a time, and where the settings write none of it.
 */
export const blockTime = (
  value: string | undefined,
  { locale, zone, date, time }: BlockListDraw["time"],
): { time: string; datetime: string | undefined } => {
  const none = { time: "", datetime: undefined };
  if (!value || (date === "none" && time === "none")) return none;
  const at = new Date(value);
  if (Number.isNaN(at.getTime())) return none;
  const key = `${locale}|${zone}|${date}|${time}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, {
      timeZone: zone,
      ...(date !== "none" && { dateStyle: date }),
      ...(time !== "none" && { timeStyle: time }),
    });
    formats.set(key, format);
  }
  return { time: format.format(at), datetime: value };
};
