import type { Sermon } from "#test/data/gallery";
import type {
  Actions,
  Config,
  FetchParams,
  FetchResult,
  State,
} from "@zoobzio/gallery";

import { reactive } from "vue";
import { vi } from "vitest";
import { GalleryService, createGalleryState } from "@zoobzio/gallery";
import { fakeSermonColumns, fakeSermons } from "#test/data/gallery";

/**
 * A real gallery service over a reactive container, with a `vi.fn()`
 * fetch that pages the fake sermons by offset, by title where the sort
 * names it. The shape every consumer builds. A fetch among the actions
 * takes the fake one's place, which is then never called.
 */
export const makeGallery = (
  config: Partial<Config<Sermon>> = {},
  actions: Partial<Actions<Sermon>> = {},
  rows: Sermon[] = fakeSermons,
) => {
  const settings: Config<Sermon> = {
    columns: fakeSermonColumns,
    key: "slug",
    pageSize: 3,
    ...config,
  };
  const state = reactive(createGalleryState(settings)) as State<Sermon>;
  const fetch = vi.fn(
    async ({
      pagination: { pageIndex, pageSize },
      sorting,
    }: FetchParams): Promise<FetchResult<Sermon>> => {
      const [sort] = sorting;
      const found =
        sort?.id === "title"
          ? [...rows].sort(
              (a, b) => a.title.localeCompare(b.title) * (sort.desc ? -1 : 1),
            )
          : rows;
      const from = pageIndex * pageSize;
      return {
        data: found.slice(from, from + pageSize),
        rowCount: found.length,
      };
    },
  );
  const service = new GalleryService<Sermon>("test-gallery", settings, state, {
    fetch,
    ...actions,
  });
  return { service, state, fetch };
};
