import type {
  BlockTimelineContent,
  BlockTimelineDraw,
  BlockTimelineLoad,
  BlockTimelineStatus,
} from "../types/components/block-timeline";
import type { RecordData, Service } from "@zoobzio/timeline";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { onMounted, reactive, shallowRef, toValue, watch } from "vue";
import { TimelineService, createTimelineState } from "@zoobzio/timeline";

/**
 * Counts the timelines made, to name each. One is made in a browser
 * alone, so the count is a visitor's own.
 */
let made = 0;

/**
 * The timeline of a block: a service of the block's own over the dataset
 * its content names. The dataset is opened once the block is mounted, so
 * a page built ahead draws none of it. The container is the block's
 * alone: blocks over one dataset share its records and nothing of where
 * each stands.
 *
 * The timeline is made again where the dataset, the clauses, or the
 * settings change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened.
 */
export const useBlockTimeline = (
  content: MaybeRefOrGetter<BlockTimelineContent>,
  draw: MaybeRefOrGetter<BlockTimelineDraw>,
  load: MaybeRefOrGetter<BlockTimelineLoad | undefined>,
): {
  timeline: ShallowRef<Service<RecordData> | null>;
  status: ShallowRef<BlockTimelineStatus>;
  error: ShallowRef<string | null>;
} => {
  const timeline = shallowRef<Service<RecordData> | null>(null);
  const status = shallowRef<BlockTimelineStatus>("pending");
  const error = shallowRef<string | null>(null);

  /** Counts the opens, so one a later one overtook lands nothing. */
  let turn = 0;

  const open = async () => {
    const mine = ++turn;
    const { dataset, clauses } = toValue(content);
    const { group, limit, search, refresh } = toValue(draw);
    const opener = toValue(load);
    status.value = "pending";
    error.value = null;
    try {
      if (!opener) throw new Error(`Nothing opens the dataset "${dataset}"`);
      const opened = await opener(dataset);
      if (mine !== turn) return;
      const config = {
        ...opened.config,
        ...(group !== "default" && { group }),
        ...(limit !== "default" && { limit }),
        ...(clauses?.length && { initialClauses: clauses }),
        ...(!search.show && { searchable: false }),
        ...(!refresh && { refreshable: false }),
      };
      const service = new TimelineService<RecordData>(
        `block-timeline-${++made}`,
        config,
        reactive(createTimelineState(config)),
        opened.actions,
      );
      await service.init();
      if (mine !== turn) return;
      timeline.value = service;
      status.value = "ready";
    } catch (cause) {
      if (mine !== turn) return;
      timeline.value = null;
      error.value = cause instanceof Error ? cause.message : String(cause);
      status.value = "failed";
    }
  };

  onMounted(() => {
    watch(
      () => JSON.stringify([toValue(content), toValue(draw)]),
      () => void open(),
      { immediate: true },
    );
  });

  return { timeline, status, error };
};
