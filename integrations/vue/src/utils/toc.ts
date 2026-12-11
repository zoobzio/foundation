import type { TocLink } from "../types/common";
import type { Root, RootContent } from "hast";

import { TOC_DEPTH } from "../constants/toc";

/** The level of a heading by its tag: none for any other element. */
const level = (tag: string): number | undefined => {
  const match = /^h([1-6])$/.exec(tag);
  return match ? Number(match[1]) : undefined;
};

/** The text of a node: its own, or that of everything under it. */
const text = (node: RootContent): string => {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(text).join("");
  return "";
};

/**
 * The table of contents of a tree: one entry per heading at its top
 * level, in order, down to `depth`. A heading with no `id` has nothing
 * to link to and is left out, so the ids are whoever built the tree's to
 * give.
 *
 * @param tree - The tree the headings are read from.
 * @param depth - The deepest heading listed, `TOC_DEPTH` by default.
 */
export const tocEntries = (tree: Root, depth = TOC_DEPTH): TocLink[] =>
  tree.children.flatMap((node) => {
    if (node.type !== "element") return [];
    const at = level(node.tagName);
    const id = node.properties.id;
    if (at === undefined || at > depth) return [];
    if (typeof id !== "string" || !id) return [];
    return [{ id, depth: at, text: text(node) }];
  });

/**
 * Which sections are on screen, by index. A section runs from the top of
 * its heading to the top of the next, the last one to the end of the
 * page; it is on screen where any of that lies between `top` and
 * `bottom`.
 *
 * @param tops - Where each heading's top is, in order down the page.
 * @param top - The top of what can be seen, under whatever covers it.
 * @param bottom - The bottom of what can be seen.
 */
export const tocVisible = (
  tops: number[],
  top: number,
  bottom: number,
): number[] =>
  tops.flatMap((start, index) => {
    const end = tops[index + 1] ?? Infinity;
    return start < bottom && end > top ? [index] : [];
  });
