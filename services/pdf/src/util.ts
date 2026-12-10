import type { Config, Entry, Failure, Match, Search } from "./types";
import type { AnyPlugin } from "@embedpdf/core";
import type { OutlineState } from "@embedpdf/plugin-outline";
import type { SearchQuery, SearchState } from "@embedpdf/plugin-search";
import type { StageConfig } from "@embedpdf/plugin-stage";

import { isPluginError, toPluginErrorInfo } from "@embedpdf/core";
import { interactionPlugin } from "@embedpdf/plugin-interaction";
import { linkPlugin } from "@embedpdf/plugin-link";
import { outlinePlugin } from "@embedpdf/plugin-outline";
import { renderPlugin } from "@embedpdf/plugin-render";
import { searchPlugin } from "@embedpdf/plugin-search";
import { selectionPlugin } from "@embedpdf/plugin-selection";
import { stagePlugin } from "@embedpdf/plugin-stage";
import { PDF_UNKNOWN_FAILURE } from "./constants";

/**
 * The feature set as EmbedPDF plugins. The stage, the renderer, and the
 * pointer's tools are always there: they are the viewer. A feature that
 * is on, or unset, adds its plugin; one that is off adds nothing. `print`
 * and `save` are no plugins: the service refuses them itself.
 */
export const features = (config: Config, stage?: StageConfig): AnyPlugin[] => {
  const plugins: AnyPlugin[] = [
    stagePlugin(stage),
    renderPlugin(),
    interactionPlugin(),
  ];
  if (config.selection !== false) plugins.push(selectionPlugin());
  if (config.search !== false) plugins.push(searchPlugin());
  if (config.links !== false) plugins.push(linkPlugin());
  if (config.outline !== false) plugins.push(outlinePlugin());
  return plugins;
};

/**
 * Why something failed, as the container holds it: EmbedPDF's code and
 * message for an error of its own, the error's message under an unknown
 * code for any other.
 */
export const failure = (error: unknown): Failure => {
  if (isPluginError(error)) {
    const { code, message } = toPluginErrorInfo(error);
    return { code, message };
  }
  return {
    code: PDF_UNKNOWN_FAILURE,
    message: error instanceof Error ? error.message : String(error),
  };
};

/**
 * A text and how it is read, as the query EmbedPDF searches with.
 */
export const query = (text: string, match: Match = {}): SearchQuery => ({
  text,
  matchCase: match.case === true,
  wholeWord: match.word === true,
  regex: match.regex === true,
});

/**
 * EmbedPDF's search state as the container holds it. The active hit is
 * counted from one, and is zero while there is none.
 */
export const search = (state: SearchState): Search => ({
  query: state.query?.text ?? "",
  status: state.status,
  hits: state.hitCount,
  hit: state.hitCount > 0 ? state.activeHitIndex + 1 : 0,
});

/** Whether two searches agree on every field. */
export const sameSearch = (a: Search, b: Search): boolean =>
  a.query === b.query &&
  a.status === b.status &&
  a.hits === b.hits &&
  a.hit === b.hit;

/**
 * EmbedPDF's outline rows as the container holds them: each entry keyed
 * by its object number, which is what the document knows it by.
 */
export const entries = (state: OutlineState): Entry[] =>
  state.rows.map((row) => ({
    key: String(row.item.ref.objectNumber),
    title: row.item.title,
    depth: row.depth,
    parent: row.hasChildren,
    open: row.expanded,
    current: row.item.ref.objectNumber === state.current?.objectNumber,
  }));

/** Whether two outlines agree, row for row. */
export const sameEntries = (a: Entry[], b: Entry[]): boolean =>
  a.length === b.length &&
  a.every((entry, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      entry.key === other.key &&
      entry.title === other.title &&
      entry.depth === other.depth &&
      entry.parent === other.parent &&
      entry.open === other.open &&
      entry.current === other.current
    );
  });
