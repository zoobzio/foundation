import type { BlocksData } from "../types/blocks";
import type { RequestOptions } from "../types/request";
import type { Service } from "@zoobzio/blocks";

import { useNuxtApp } from "#app";
import { watch } from "vue";
import { readBlockService, seedBlockService } from "../stores/block-service";
import { blockServiceKey } from "../utils/block-services";
import { useRequest } from "./request";

/**
 * Loads all a page's blocks need, as the page's own data: a request,
 * `useRequest`'s, that fetches every block, and every block's own
 * service with it, and answers with what was fetched. Await it at the
 * root of the page's setup, as any request of a page:
 *
 * ```ts
 * const home = useHome();
 * await useBlocksData(home);
 * ```
 *
 * What was fetched is the request's data, so it is in the page's
 * payload, and a page that was built ahead carries it whichever way a
 * visitor comes to it. Opened at its address, the page draws what the
 * stores were left holding. Come to by a link, the request is answered
 * from the payload with nothing fetched, and what it holds is handed to
 * the blocks service and to the store of each block's service, so the
 * page draws whole there too.
 *
 * Where nothing was built ahead the request runs where the page is set
 * up, a server or a browser, and a navigation waits on it.
 *
 * @param service - The blocks service of the page, as `createBlocks`
 * makes one.
 * @param opts - The request's options. The request is keyed
 * `blocks-<id>`, by the service's id.
 */
export const useBlocksData = (
  service: Service,
  opts: RequestOptions<BlocksData, BlocksData> = {},
) => {
  const nuxt = useNuxtApp();

  const result = useRequest<BlocksData>(
    `blocks-${service.id}`,
    async () => {
      await service.init();
      // What the stores hold, themselves: a payload that carries both
      // holds each once.
      const services: Record<string, object> = {};
      void nuxt.runWithContext(() => {
        for (const block of service.resolved) {
          const key = blockServiceKey(service, block);
          const state = key === undefined ? undefined : readBlockService(key);
          if (key !== undefined && state) services[key] = state;
        }
      });
      return { blocks: service.snapshot(), services };
    },
    opts,
  );

  // The data of a request the payload answered, with nothing run here:
  // the stores are handed what it holds. Where the request ran here, or
  // the stores came with the page, they hold it already.
  watch(
    result.data,
    (data) => {
      if (!data) return;
      void nuxt.runWithContext(() => {
        for (const [key, state] of Object.entries(data.services)) {
          seedBlockService(key, state);
        }
      });
      service.restore(data.blocks);
    },
    { immediate: true },
  );

  return result;
};
