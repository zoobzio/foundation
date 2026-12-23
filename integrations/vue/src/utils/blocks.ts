import type { BlockListDraw } from "../types/components/block-list";
import type { BlockEditorForm } from "../types/components/block-editor";
import type {
  BlockBody,
  BlockRenderers,
  BlockSearchDraw,
} from "../types/components/blocks";
import type {
  BlockBrowserContent,
  BlockBrowserDraw,
} from "../types/components/block-browser";
import type {
  BlockCalendarContent,
  BlockCalendarDraw,
} from "../types/components/block-calendar";
import type {
  BlockExplorerContent,
  BlockExplorerDraw,
} from "../types/components/block-explorer";
import type {
  BlockGalleryContent,
  BlockGalleryDraw,
} from "../types/components/block-gallery";
import type {
  BlockTableContent,
  BlockTableDraw,
} from "../types/components/block-table";
import type {
  BlockTimelineContent,
  BlockTimelineDraw,
} from "../types/components/block-timeline";
import type { Config as BrowserConfig } from "@zoobzio/browser";
import type { Config as CalendarConfig } from "@zoobzio/calendar";
import type { Config as ExplorerConfig } from "@zoobzio/explorer";
import type {
  Config as GalleryConfig,
  RecordData as GalleryRecord,
} from "@zoobzio/gallery";
import type {
  Config as TimelineConfig,
  RecordData as TimelineRecord,
} from "@zoobzio/timeline";
import type { DeepPartial, Draft, Offer, Patch } from "@zoobzio/blocks";
import type { Config as TableConfig, RowData } from "@zoobzio/table";
import type { Config, Draft as FormDraft } from "@zoobzio/form";
import type { Text } from "@zoobzio/kit";
import type { ZodObject } from "zod";

import { merge } from "@zoobzio/blocks";
import { createFormConfig } from "@zoobzio/form";
import { z } from "zod";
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
 * The draw of a block over a dataset: what it is handed, laid over the
 * renderer's defaults. A `search` that is a boolean, as a block stored it
 * before the search had a mode, is read as whether the search is drawn.
 */
export function blockDraw<T extends { search: BlockSearchDraw }>(
  defaults: T,
  draw: NoInfer<DeepPartial<T>> | undefined,
): T;
export function blockDraw(defaults: object, draw: unknown): object {
  if (!record(draw)) return merge(defaults);
  return typeof draw.search === "boolean"
    ? merge(defaults, { ...draw, search: { show: draw.search } })
    : merge(defaults, draw);
}

/**
 * The config of a table block's table: its dataset's own, as it was
 * opened, under what the block says of it. A page size of the block's is
 * the one the table starts on, its clauses are what the search starts
 * from, and a search or a refresh the block does not draw is not
 * granted.
 */
export const blockTableConfig = <T extends RowData>(
  config: TableConfig<T>,
  { clauses }: Pick<BlockTableContent, "clauses">,
  { pageSize, search, refresh }: BlockTableDraw,
): TableConfig<T> => ({
  ...config,
  ...(pageSize !== "default" && {
    initialState: {
      ...config.initialState,
      pagination: { pageIndex: 0, pageSize },
    },
  }),
  ...(clauses?.length && { initialClauses: clauses }),
  ...((!search.show || !refresh) && {
    permissions: {
      ...config.permissions,
      ...(!search.show && { search: false }),
      ...(!refresh && { refresh: false }),
    },
  }),
});

/**
 * The config of a gallery block's gallery: its dataset's own, as it was
 * opened, under what the block says of it. A page size of the block's is
 * the gallery's, its clauses are what the search starts from, and a
 * search or a refresh the block does not draw is not offered.
 */
export const blockGalleryConfig = <T extends GalleryRecord>(
  config: GalleryConfig<T>,
  { clauses }: Pick<BlockGalleryContent, "clauses">,
  { pageSize, search, refresh }: BlockGalleryDraw,
): GalleryConfig<T> => ({
  ...config,
  ...(pageSize !== "default" && { pageSize }),
  ...(clauses?.length && { initialClauses: clauses }),
  ...(!search.show && { searchable: false }),
  ...(!refresh && { refreshable: false }),
});

/**
 * The config of a calendar block's calendar: its dataset's own, as it
 * was opened, under what the block says of it. A view of the block's is
 * the one the calendar opens in, its clauses are what the search starts
 * from, and a search or a refresh the block does not draw is not
 * offered.
 */
export const blockCalendarConfig = (
  config: CalendarConfig,
  { clauses }: Pick<BlockCalendarContent, "clauses">,
  { view, search, refresh }: BlockCalendarDraw,
): CalendarConfig => ({
  ...config,
  ...(view !== "default" && { view }),
  ...(clauses?.length && { initialClauses: clauses }),
  ...(!search.show && { searchable: false }),
  ...(!refresh && { refreshable: false }),
});

/**
 * The config of a timeline block's timeline: its dataset's own, as it
 * was opened, under what the block says of it. What the block groups by
 * and the size of its batches are the timeline's, its clauses are what
 * the search starts from, and a search or a refresh the block does not
 * draw is not offered.
 */
export const blockTimelineConfig = <T extends TimelineRecord>(
  config: TimelineConfig<T>,
  { clauses }: Pick<BlockTimelineContent, "clauses">,
  { group, limit, search, refresh }: BlockTimelineDraw,
): TimelineConfig<T> => ({
  ...config,
  ...(group !== "default" && { group }),
  ...(limit !== "default" && { limit }),
  ...(clauses?.length && { initialClauses: clauses }),
  ...(!search.show && { searchable: false }),
  ...(!refresh && { refreshable: false }),
});

/**
 * The config of an explorer block's explorer: its dataset's own, as it
 * was opened, under what the block says of it. Its clauses are what the
 * search starts from, and a search or a refresh the block does not draw
 * is not offered.
 */
export const blockExplorerConfig = <T>(
  config: ExplorerConfig<T>,
  { clauses }: Pick<BlockExplorerContent, "clauses">,
  { search, refresh }: BlockExplorerDraw,
): ExplorerConfig<T> => ({
  ...config,
  ...(clauses?.length && { initialClauses: clauses }),
  ...(!search.show && { searchable: false }),
  ...(!refresh && { refreshable: false }),
});

/**
 * The config of a browser block's browser: its dataset's own, as it was
 * opened, under what the block says of it. Its clauses are what the
 * search starts from, and a search or a refresh the block does not draw
 * is not offered.
 */
export const blockBrowserConfig = <T>(
  config: BrowserConfig<T>,
  { clauses }: Pick<BlockBrowserContent, "clauses">,
  { search, refresh }: BlockBrowserDraw,
): BrowserConfig<T> => ({
  ...config,
  ...(clauses?.length && { initialClauses: clauses }),
  ...(!search.show && { searchable: false }),
  ...(!refresh && { refreshable: false }),
});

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

/**
 * The config of the form of one block: a group over its `payload`, from
 * its adapter's schema, and a group over its `draw`, from its renderer's,
 * where the renderer has one. A group with no field is left out. Throws
 * where a form cannot be derived from either, as `createFormConfig` does.
 *
 * @param offer - The adapter the block's type names.
 * @param draw - The schema of the renderer's `draw`, as a block stores it.
 * @param labels - What the two groups are called.
 */
export function blockFormConfig(
  offer: Offer,
  draw: ZodObject | undefined,
  labels: { payload: Text; draw: Text },
): Config<BlockEditorForm>;
export function blockFormConfig(
  offer: Offer,
  draw: ZodObject | undefined,
  labels: Record<string, Text>,
): unknown {
  const schema = z.object({
    payload: offer.schema,
    ...(draw && { draw: draw.optional() }),
  });
  const config = createFormConfig(schema);
  return {
    ...config,
    fields: config.fields
      .filter((field) => !("fields" in field) || field.fields.length > 0)
      .map((field) => ({
        ...field,
        label: labels[String(field.key)] ?? field.label,
      })),
  };
}

/**
 * A block as its form starts from it: its payload and its draw, as they
 * are stored. The checker cannot tell a stored payload is the record its
 * adapter's schema reads; the form's own validation does.
 */
export function blockFormData(block: {
  payload: unknown;
  draw?: object;
}): FormDraft<BlockEditorForm>;
export function blockFormData(block: {
  payload: unknown;
  draw?: object;
}): unknown {
  return { payload: block.payload, ...(block.draw && { draw: block.draw }) };
}

/**
 * What a form yields as the patch of a block: its payload, and its draw,
 * an empty one where the form holds none, so a draw that was cleared is
 * cleared in the block. The form validated both against the schemas of
 * the block's own adapter and renderer.
 */
export function blockPatch(data: FormDraft<BlockEditorForm>): Patch;
export function blockPatch(data: FormDraft<BlockEditorForm>): unknown {
  return { payload: data.payload ?? {}, draw: data.draw ?? {} };
}

/** What a form yields as a new block of a type. */
export function blockDraft(
  type: string,
  data: FormDraft<BlockEditorForm>,
): Draft;
export function blockDraft(
  type: string,
  data: FormDraft<BlockEditorForm>,
): unknown {
  return {
    type,
    payload: data.payload ?? {},
    ...(data.draw && { draw: data.draw }),
  };
}

/** Whether a body is rich text, a tree, and not plain text. */
export const isBlockTree = (body: BlockBody | undefined): body is Root =>
  typeof body === "object" && body !== null;

/**
 * What an element holding one plain text of a block carries while the
 * block is edited where it is drawn: the text is written in the element
 * itself, as plain text. It is handed on once, as the element is left,
 * trimmed, and only where it changed; Enter leaves the element, and
 * Escape leaves it with the text as it was. A link the element is, or
 * stands in, is not followed.
 *
 * The element is put back as it was drawn as it is left, so it never
 * holds what the block does not: the text that was written is drawn once
 * the block is handed it back. The text must be all the element holds.
 *
 * @param value - The text as the block draws it.
 * @param change - Called with the text as it was written.
 */
export const blockLine = (
  value: string | undefined,
  change: (value: string) => void,
): Record<string, unknown> => {
  const held = value ?? "";
  return {
    contenteditable: "plaintext-only",
    "data-editable": "true",
    onClickCapture: (event: Event) => {
      event.preventDefault();
    },
    onKeydown: (event: KeyboardEvent) => {
      const el = event.currentTarget;
      if (!(el instanceof HTMLElement)) return;
      if (event.key === "Enter") {
        event.preventDefault();
        el.blur();
      } else if (event.key === "Escape") {
        el.textContent = held;
        el.blur();
      }
    },
    onBlur: (event: FocusEvent) => {
      const el = event.currentTarget;
      if (!(el instanceof HTMLElement)) return;
      const text = el.textContent.trim();
      el.textContent = held;
      if (text !== held) change(text);
    },
  };
};

/**
 * The items of a block with one of them changed: what a block that
 * draws a list of items emits as an edit of one. The items are as the
 * block was handed them, the one at `index` with `over` laid on it.
 */
export const blockItems = <T extends object>(
  items: T[],
  index: number,
  over: Partial<T>,
): T[] => items.map((item, at) => (at === index ? { ...item, ...over } : item));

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
