import type {
  BlockTimelineContent,
  BlockTimelineDraw,
  BlockTimelineLoad,
  BlockTimelineStatus,
} from "../types/components/block-timeline";
import type { RecordData, Service } from "@zoobzio/timeline";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { reactive, toValue } from "vue";
import { TimelineService, createTimelineState } from "@zoobzio/timeline";
import { blockTimelineConfig } from "../utils/blocks";
import { useBlockService } from "./block-service";

/**
 * Counts the timelines a block made of its own, to name each. One is
 * made in a browser alone, so the count is a visitor's own.
 */
let made = 0;

/**
 * The timeline of a block: the service it is handed, or, with none, a
 * service of the block's own over the dataset its content names.
 *
 * A block that is handed its service draws it as it stands, on a server
 * as in a browser: whoever made it loaded it as the page the block is in
 * was built, and nothing is loaded here. A service handed over with
 * nothing loaded, as for a block a builder just added, is loaded once
 * the block is mounted.
 *
 * A block with no service opens its dataset once it is mounted, through
 * `load`, and makes a timeline over it in a container of its own:
 * blocks over one dataset share its records and nothing of where each
 * stands. The timeline is made again where the dataset, the clauses, or
 * the settings it reads change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened, for a block with no service.
 * @param given - The service the block was handed.
 */
export const useBlockTimeline = (
  content: MaybeRefOrGetter<BlockTimelineContent>,
  draw: MaybeRefOrGetter<BlockTimelineDraw>,
  load: MaybeRefOrGetter<BlockTimelineLoad | undefined>,
  given: MaybeRefOrGetter<Service<RecordData> | undefined> = undefined,
): {
  timeline: ShallowRef<Service<RecordData> | null>;
  status: ShallowRef<BlockTimelineStatus>;
  error: ShallowRef<string | null>;
} => {
  const { service, status, error } = useBlockService<Service<RecordData>>(
    given,
    () => JSON.stringify([toValue(content), toValue(draw)]),
    async () => {
      const held = toValue(content);
      const opener = toValue(load);
      if (!opener)
        throw new Error(`Nothing opens the dataset "${held.dataset}"`);
      const opened = await opener(held.dataset);
      const config = blockTimelineConfig(opened.config, held, toValue(draw));
      return new TimelineService<RecordData>(
        `block-timeline-${++made}`,
        config,
        reactive(createTimelineState(config)),
        opened.actions,
      );
    },
  );
  return { timeline: service, status, error };
};
