import type {
  BlockTableContent,
  BlockTableDraw,
  BlockTableLoad,
  BlockTableStatus,
} from "../types/components/block-table";
import type { Config, RowData, Service } from "@zoobzio/table";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { onMounted, reactive, shallowRef, toValue, watch } from "vue";
import { TableService, createTableState } from "@zoobzio/table";

/**
 * Counts the tables made, to name each. One is made in a browser alone,
 * so the count is a visitor's own.
 */
let made = 0;

/**
 * The table of a block: a service of the block's own over the dataset
 * its content names. The dataset is opened once the block is mounted, so
 * a page built ahead draws none of it. The container is the block's
 * alone: blocks over one dataset share its rows and nothing of where
 * each stands.
 *
 * The table is made again where the dataset, the clauses, or the
 * settings change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened.
 */
export const useBlockTable = (
  content: MaybeRefOrGetter<BlockTableContent>,
  draw: MaybeRefOrGetter<BlockTableDraw>,
  load: MaybeRefOrGetter<BlockTableLoad | undefined>,
): {
  table: ShallowRef<Service<RowData> | null>;
  status: ShallowRef<BlockTableStatus>;
  error: ShallowRef<string | null>;
} => {
  const table = shallowRef<Service<RowData> | null>(null);
  const status = shallowRef<BlockTableStatus>("pending");
  const error = shallowRef<string | null>(null);

  /** Counts the opens, so one a later one overtook lands nothing. */
  let turn = 0;

  const open = async () => {
    const mine = ++turn;
    const { dataset, clauses } = toValue(content);
    const { pageSize, search, refresh } = toValue(draw);
    const opener = toValue(load);
    status.value = "pending";
    error.value = null;
    try {
      if (!opener) throw new Error(`Nothing opens the dataset "${dataset}"`);
      const opened = await opener(dataset);
      if (mine !== turn) return;
      const config: Config<RowData> = {
        ...opened.config,
        ...(pageSize !== "default" && {
          initialState: {
            ...opened.config.initialState,
            pagination: { pageIndex: 0, pageSize },
          },
        }),
        ...(clauses?.length && { initialClauses: clauses }),
        ...((!search.show || !refresh) && {
          permissions: {
            ...opened.config.permissions,
            ...(!search.show && { search: false }),
            ...(!refresh && { refresh: false }),
          },
        }),
      };
      const service = new TableService<RowData>(
        `block-table-${++made}`,
        config,
        reactive(createTableState(config)),
        opened.actions,
      );
      await service.init();
      if (mine !== turn) return;
      table.value = service;
      status.value = "ready";
    } catch (cause) {
      if (mine !== turn) return;
      table.value = null;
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

  return { table, status, error };
};
