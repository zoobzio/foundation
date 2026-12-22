import type {
  BlockCalendarContent,
  BlockCalendarDraw,
  BlockCalendarLoad,
  BlockCalendarStatus,
} from "../types/components/block-calendar";
import type { Doc, Service } from "@zoobzio/calendar";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { onMounted, reactive, shallowRef, toValue, watch } from "vue";
import { CalendarService, createCalendarState } from "@zoobzio/calendar";

/**
 * Counts the calendars made, to name each. One is made in a browser
 * alone, so the count is a visitor's own.
 */
let made = 0;

/**
 * The calendar of a block: a service of the block's own over the dataset
 * its content names. The dataset is opened once the block is mounted, so
 * a page built ahead draws none of it and the calendar opens on the
 * visitor's today. The container is the block's alone: blocks over one
 * dataset share its entries and nothing of where each stands.
 *
 * The calendar is made again where the dataset, the clauses, or the
 * settings change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened.
 */
export const useBlockCalendar = (
  content: MaybeRefOrGetter<BlockCalendarContent>,
  draw: MaybeRefOrGetter<BlockCalendarDraw>,
  load: MaybeRefOrGetter<BlockCalendarLoad | undefined>,
): {
  calendar: ShallowRef<Service<Doc, Doc> | null>;
  status: ShallowRef<BlockCalendarStatus>;
  error: ShallowRef<string | null>;
} => {
  const calendar = shallowRef<Service<Doc, Doc> | null>(null);
  const status = shallowRef<BlockCalendarStatus>("pending");
  const error = shallowRef<string | null>(null);

  /** Counts the opens, so one a later one overtook lands nothing. */
  let turn = 0;

  const open = async () => {
    const mine = ++turn;
    const { dataset, clauses } = toValue(content);
    const { view, search, refresh } = toValue(draw);
    const opener = toValue(load);
    status.value = "pending";
    error.value = null;
    try {
      if (!opener) throw new Error(`Nothing opens the dataset "${dataset}"`);
      const opened = await opener(dataset);
      if (mine !== turn) return;
      const config = {
        ...opened.config,
        ...(view !== "default" && { view }),
        ...(clauses?.length && { initialClauses: clauses }),
        ...(!search.show && { searchable: false }),
        ...(!refresh && { refreshable: false }),
      };
      const service = new CalendarService<Doc, Doc>(
        `block-calendar-${++made}`,
        config,
        reactive(createCalendarState(config)),
        opened.actions,
      );
      await service.init();
      if (mine !== turn) return;
      calendar.value = service;
      status.value = "ready";
    } catch (cause) {
      if (mine !== turn) return;
      calendar.value = null;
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

  return { calendar, status, error };
};
