import type {
  BlockServiceMaker,
  BlockServiceMakers,
} from "../types/block-services";
import type { BlockBrowserFile } from "@zoobzio/vue/types/components/block-browser";
import type { BlockExplorerFile } from "@zoobzio/vue/types/components/block-explorer";
import type { BlockGalleryRecord } from "@zoobzio/vue/types/components/block-gallery";
import type { Resolved } from "@zoobzio/blocks";
import type { Doc } from "@zoobzio/calendar";
import type { Clause } from "@zoobzio/query";
import type { RowData } from "@zoobzio/table";
import type { RecordData } from "@zoobzio/timeline";

import { onNuxtReady } from "#app";
import { record } from "objectively";
import {
  BrowserService,
  createBrowserState,
  openBrowserHead,
} from "@zoobzio/browser";
import {
  CalendarService,
  createCalendarState,
  openCalendarHead,
} from "@zoobzio/calendar";
import {
  ExplorerService,
  createExplorerState,
  openExplorerHead,
} from "@zoobzio/explorer";
import {
  GalleryService,
  createGalleryState,
  openGalleryHead,
} from "@zoobzio/gallery";
import { TableService, createTableState, openTableHead } from "@zoobzio/table";
import {
  TimelineService,
  createTimelineState,
  openTimelineHead,
} from "@zoobzio/timeline";
import {
  BLOCK_BROWSER_DRAW,
  BLOCK_CALENDAR_DRAW,
  BLOCK_EXPLORER_DRAW,
  BLOCK_GALLERY_DRAW,
  BLOCK_TABLE_DRAW,
  BLOCK_TIMELINE_DRAW,
} from "@zoobzio/vue/constants/blocks";
import {
  blockBrowserConfig,
  blockCalendarConfig,
  blockDraw,
  blockExplorerConfig,
  blockGalleryConfig,
  blockTableConfig,
  blockTimelineConfig,
} from "@zoobzio/vue/utils/blocks";
import { accessBlockService } from "../stores/block-service";
import {
  headDirectoryDataset,
  headRecordsDataset,
  headSeriesDataset,
} from "../utils/datasets";

/** What was fetched for a block over a dataset: the dataset's name, and its clauses. */
type Named = { dataset: string; clauses?: Clause[] };

/** Whether what was fetched for a block names a dataset. */
const named = (props: unknown): props is Named =>
  record(props) && typeof props.dataset === "string";

/** What a block over a dataset draws, as it was fetched. Throws where it names none. */
const contentOf = (block: Resolved): Named => {
  if (!named(block.props))
    throw new Error(`The block "${block.id}" names no dataset`);
  return block.props;
};

// Each maker below makes the service of a block over a dataset as the
// block's own is made in a browser: over the dataset the block names,
// under the block's clauses and its settings. It stands over the head
// the app was built with, so it is made with nothing read, on a server
// and in a browser alike, and over a store of the layer's, so what a
// server loaded into it comes to the visitor with the page. Its fetch
// reads the dataset's file where it was not read yet: in a browser, once
// a visitor asks for more than the page came with. Each throws where the
// block names no dataset, or one the app has none of.

/** Makes the table of a table block. */
export const createBlockTable: BlockServiceMaker = (key, block) => {
  const content = contentOf(block);
  const { head, dataset } = headRecordsDataset<RowData>(content.dataset);
  const opened = openTableHead<RowData>(head, dataset);
  const config = blockTableConfig(
    opened.config,
    content,
    blockDraw(BLOCK_TABLE_DRAW, block.draw),
  );
  return new TableService<RowData>(
    `block-table-${key}`,
    config,
    accessBlockService(key, () => createTableState(config)),
    opened.actions,
  );
};

/** Makes the gallery of a gallery block. */
export const createBlockGallery: BlockServiceMaker = (key, block) => {
  const content = contentOf(block);
  const { head, dataset } = headRecordsDataset<BlockGalleryRecord>(
    content.dataset,
  );
  const opened = openGalleryHead<BlockGalleryRecord>(head, dataset);
  const config = blockGalleryConfig(
    opened.config,
    content,
    blockDraw(BLOCK_GALLERY_DRAW, block.draw),
  );
  return new GalleryService<BlockGalleryRecord>(
    `block-gallery-${key}`,
    config,
    accessBlockService(key, () => createGalleryState(config)),
    opened.actions,
  );
};

/**
 * Makes the calendar of a calendar block.
 *
 * A calendar opens on today, and a page built ahead was built on another
 * day than it is read on. So the store holds when the calendar was last
 * brought to today, beside its state. In a browser the calendar reads
 * that as its clock until the app is ready, so it draws what the page
 * came with, and is then brought to the visitor's today where that is a
 * later day: it reads the dataset for the days it then shows.
 */
export const createBlockCalendar: BlockServiceMaker = (key, block) => {
  const content = contentOf(block);
  const { head, dataset } = headSeriesDataset(content.dataset);
  const opened = openCalendarHead(head, dataset);
  const config = blockCalendarConfig(
    opened.config,
    content,
    blockDraw(BLOCK_CALENDAR_DRAW, block.draw),
  );
  const state = accessBlockService(key, () => ({
    ...createCalendarState(config),
    anchored: Date.now(),
  }));
  let live = import.meta.server;
  const service = new CalendarService<Doc, Doc>(
    `block-calendar-${key}`,
    config,
    state,
    {
      ...opened.actions,
      now: () => (live ? new Date() : new Date(state.anchored)),
    },
  );
  if (!live) {
    onNuxtReady(() => {
      const drawn = service.today;
      live = true;
      state.anchored = Date.now();
      if (service.today !== drawn) service.go(service.today);
    });
  }
  return service;
};

/** Makes the timeline of a timeline block. */
export const createBlockTimeline: BlockServiceMaker = (key, block) => {
  const content = contentOf(block);
  const { head, dataset } = headSeriesDataset<RecordData>(content.dataset);
  const opened = openTimelineHead<RecordData>(head, dataset);
  const config = blockTimelineConfig(
    opened.config,
    content,
    blockDraw(BLOCK_TIMELINE_DRAW, block.draw),
  );
  return new TimelineService<RecordData>(
    `block-timeline-${key}`,
    config,
    accessBlockService(key, () => createTimelineState(config)),
    opened.actions,
  );
};

/** Makes the explorer of an explorer block. */
export const createBlockExplorer: BlockServiceMaker = (key, block) => {
  const content = contentOf(block);
  const { head, dataset } = headDirectoryDataset<BlockExplorerFile>(
    content.dataset,
  );
  const opened = openExplorerHead<BlockExplorerFile>(head, dataset);
  const config = blockExplorerConfig(
    opened.config,
    content,
    blockDraw(BLOCK_EXPLORER_DRAW, block.draw),
  );
  return new ExplorerService<BlockExplorerFile>(
    `block-explorer-${key}`,
    config,
    accessBlockService(key, () => createExplorerState(config)),
    opened.actions,
  );
};

/** Makes the browser of a browser block. */
export const createBlockBrowser: BlockServiceMaker = (key, block) => {
  const content = contentOf(block);
  const { head, dataset } = headDirectoryDataset<BlockBrowserFile>(
    content.dataset,
  );
  const opened = openBrowserHead<BlockBrowserFile>(head, dataset);
  const config = blockBrowserConfig(
    opened.config,
    content,
    blockDraw(BLOCK_BROWSER_DRAW, block.draw),
  );
  return new BrowserService<BlockBrowserFile>(
    `block-browser-${key}`,
    config,
    accessBlockService(key, () => createBrowserState(config)),
    opened.actions,
  );
};

/**
 * What makes the service of a block that draws from one, by its
 * renderer: every block over a dataset.
 */
export const BLOCK_SERVICES: BlockServiceMakers = {
  table: createBlockTable,
  gallery: createBlockGallery,
  calendar: createBlockCalendar,
  timeline: createBlockTimeline,
  explorer: createBlockExplorer,
  browser: createBlockBrowser,
};
