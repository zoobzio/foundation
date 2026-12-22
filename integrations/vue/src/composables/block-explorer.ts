import type {
  BlockExplorerContent,
  BlockExplorerDraw,
  BlockExplorerFile,
  BlockExplorerLoad,
  BlockExplorerStatus,
} from "../types/components/block-explorer";
import type { Config, Service } from "@zoobzio/explorer";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { onMounted, reactive, shallowRef, toValue, watch } from "vue";
import { ExplorerService, createExplorerState } from "@zoobzio/explorer";

/**
 * Counts the explorers made, to name each. One is made in a browser
 * alone, so the count is a visitor's own.
 */
let made = 0;

/**
 * The explorer of a block: a service of the block's own over the dataset
 * its content names. The dataset is opened once the block is mounted, so
 * a page built ahead draws none of it. The container is the block's
 * alone: blocks over one dataset share its files and nothing of where
 * each stands.
 *
 * The explorer is made again where the dataset, the clauses, or the
 * settings change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened.
 */
export const useBlockExplorer = (
  content: MaybeRefOrGetter<BlockExplorerContent>,
  draw: MaybeRefOrGetter<BlockExplorerDraw>,
  load: MaybeRefOrGetter<BlockExplorerLoad | undefined>,
): {
  explorer: ShallowRef<Service<BlockExplorerFile> | null>;
  status: ShallowRef<BlockExplorerStatus>;
  error: ShallowRef<string | null>;
} => {
  const explorer = shallowRef<Service<BlockExplorerFile> | null>(null);
  const status = shallowRef<BlockExplorerStatus>("pending");
  const error = shallowRef<string | null>(null);

  /** Counts the opens, so one a later one overtook lands nothing. */
  let turn = 0;

  const open = async () => {
    const mine = ++turn;
    const { dataset, clauses } = toValue(content);
    const { search, refresh } = toValue(draw);
    const opener = toValue(load);
    status.value = "pending";
    error.value = null;
    try {
      if (!opener) throw new Error(`Nothing opens the dataset "${dataset}"`);
      const opened = await opener(dataset);
      if (mine !== turn) return;
      const config: Config<BlockExplorerFile> = {
        ...opened.config,
        ...(clauses?.length && { initialClauses: clauses }),
        ...(!search.show && { searchable: false }),
        ...(!refresh && { refreshable: false }),
      };
      const service = new ExplorerService<BlockExplorerFile>(
        `block-explorer-${++made}`,
        config,
        reactive(createExplorerState(config)),
        opened.actions,
      );
      await service.init();
      if (mine !== turn) return;
      explorer.value = service;
      status.value = "ready";
    } catch (cause) {
      if (mine !== turn) return;
      explorer.value = null;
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

  return { explorer, status, error };
};
