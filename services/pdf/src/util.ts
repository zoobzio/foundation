import type {
  Annotation,
  Config,
  Entry,
  Failure,
  Match,
  Search,
} from "./types";
import type { AnyPlugin } from "@embedpdf/core";
import type {
  Annotation as AnnotationRecord,
  AnnotationRef,
} from "@embedpdf/plugin-annotation";
import type { OutlineState } from "@embedpdf/plugin-outline";
import type { SearchQuery, SearchState } from "@embedpdf/plugin-search";
import type { StageConfig } from "@embedpdf/plugin-stage";

import { isPluginError, toPluginErrorInfo } from "@embedpdf/core";
import { annotationPlugin } from "@embedpdf/plugin-annotation";
import { interactionPlugin } from "@embedpdf/plugin-interaction";
import { linkPlugin } from "@embedpdf/plugin-link";
import { outlinePlugin } from "@embedpdf/plugin-outline";
import { renderPlugin } from "@embedpdf/plugin-render";
import { searchPlugin } from "@embedpdf/plugin-search";
import { selectionPlugin } from "@embedpdf/plugin-selection";
import { stagePlugin } from "@embedpdf/plugin-stage";
import { PDF_UNKNOWN_FAILURE, PDF_UNLISTED_KINDS } from "./constants";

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
  if (config.annotations !== false) plugins.push(annotationPlugin());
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

/**
 * The key of an annotation: its object number, which the document never
 * uses twice, or, for one the file holds inside its page, the page's
 * number and its place there.
 */
export const mark = (ref: AnnotationRef): string =>
  ref.kind === "objectNumber"
    ? String(ref.objectNumber)
    : `${ref.page.objectNumber}.${ref.baseIndex}`;

/**
 * Whether the viewer lists an annotation: one of its own standing, not a
 * reply to another, a link, a form's field, or a popup.
 */
export const listed = (record: AnnotationRecord): boolean =>
  record.reply === null && !PDF_UNLISTED_KINDS.includes(record.subtype);

/**
 * EmbedPDF's annotations as the container holds them. `page` answers the
 * page a record is on, counted from one; `selected` holds the keys of the
 * ones selected.
 */
export const annotations = (
  records: readonly AnnotationRecord[],
  page: (record: AnnotationRecord) => number,
  selected: ReadonlySet<string>,
): Annotation[] =>
  records.map((record) => {
    const key = mark(record.ref);
    return {
      key,
      page: page(record),
      kind: record.subtype,
      text: record.contents ?? "",
      author: record.author ?? "",
      selected: selected.has(key),
    };
  });

/** Whether two lists of annotations agree, one for one. */
export const sameAnnotations = (a: Annotation[], b: Annotation[]): boolean =>
  a.length === b.length &&
  a.every((annotation, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      annotation.key === other.key &&
      annotation.page === other.page &&
      annotation.kind === other.kind &&
      annotation.text === other.text &&
      annotation.author === other.author &&
      annotation.selected === other.selected
    );
  });
