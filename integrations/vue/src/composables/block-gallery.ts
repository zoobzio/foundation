import type {
  BlockGalleryContent,
  BlockGalleryDraw,
  BlockGalleryLoad,
  BlockGalleryRecord,
  BlockGalleryStatus,
} from "../types/components/block-gallery";
import type { Service } from "@zoobzio/gallery";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { onMounted, reactive, shallowRef, toValue, watch } from "vue";
import { GalleryService, createGalleryState } from "@zoobzio/gallery";

/**
 * Counts the galleries made, to name each. One is made in a browser
 * alone, so the count is a visitor's own.
 */
let made = 0;

/**
 * The gallery of a block: a service of the block's own over the dataset
 * its content names. The dataset is opened once the block is mounted, so
 * a page built ahead draws none of it. The container is the block's
 * alone: blocks over one dataset share its records and nothing of where
 * each stands.
 *
 * The gallery is made again where the dataset, the clauses, or the
 * settings it reads change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened.
 */
export const useBlockGallery = (
  content: MaybeRefOrGetter<Pick<BlockGalleryContent, "dataset" | "clauses">>,
  draw: MaybeRefOrGetter<BlockGalleryDraw>,
  load: MaybeRefOrGetter<BlockGalleryLoad | undefined>,
): {
  gallery: ShallowRef<Service<BlockGalleryRecord> | null>;
  status: ShallowRef<BlockGalleryStatus>;
  error: ShallowRef<string | null>;
} => {
  const gallery = shallowRef<Service<BlockGalleryRecord> | null>(null);
  const status = shallowRef<BlockGalleryStatus>("pending");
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
      const config = {
        ...opened.config,
        ...(pageSize !== "default" && { pageSize }),
        ...(clauses?.length && { initialClauses: clauses }),
        ...(!search.show && { searchable: false }),
        ...(!refresh && { refreshable: false }),
      };
      const service = new GalleryService<BlockGalleryRecord>(
        `block-gallery-${++made}`,
        config,
        reactive(createGalleryState(config)),
        opened.actions,
      );
      await service.init();
      if (mine !== turn) return;
      gallery.value = service;
      status.value = "ready";
    } catch (cause) {
      if (mine !== turn) return;
      gallery.value = null;
      error.value = cause instanceof Error ? cause.message : String(cause);
      status.value = "failed";
    }
  };

  onMounted(() => {
    watch(
      () => {
        const { dataset, clauses } = toValue(content);
        const { pageSize, search, refresh } = toValue(draw);
        return JSON.stringify([dataset, clauses, pageSize, search, refresh]);
      },
      () => void open(),
      { immediate: true },
    );
  });

  return { gallery, status, error };
};
