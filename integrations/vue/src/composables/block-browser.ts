import type {
  BlockBrowserContent,
  BlockBrowserDraw,
  BlockBrowserFile,
  BlockBrowserLoad,
  BlockBrowserStatus,
} from "../types/components/block-browser";
import type { Service } from "@zoobzio/browser";
import type { MaybeRefOrGetter, ShallowRef } from "vue";

import { reactive, toValue } from "vue";
import { BrowserService, createBrowserState } from "@zoobzio/browser";
import { blockBrowserConfig } from "../utils/blocks";
import { useBlockService } from "./block-service";

/**
 * Counts the browsers a block made of its own, to name each. One is
 * made in a browser alone, so the count is a visitor's own.
 */
let made = 0;

/**
 * The browser of a block: the service it is handed, or, with none, a
 * service of the block's own over the dataset its content names.
 *
 * A block that is handed its service draws it as it stands, on a server
 * as in a browser: whoever made it loaded it as the page the block is in
 * was built, and nothing is loaded here. A service handed over with
 * nothing loaded, as for a block a builder just added, is loaded once
 * the block is mounted.
 *
 * A block with no service opens its dataset once it is mounted, through
 * `load`, and makes a browser over it in a container of its own:
 * blocks over one dataset share its files and nothing of where each
 * stands. The browser is made again where the dataset, the clauses, or
 * the settings it reads change, as they do under a builder.
 *
 * @param content - What the block draws: the dataset's name, and the
 * clauses its search starts from.
 * @param draw - The block's settings, over the defaults.
 * @param load - How a dataset is opened, for a block with no service.
 * @param given - The service the block was handed.
 */
export const useBlockBrowser = (
  content: MaybeRefOrGetter<BlockBrowserContent>,
  draw: MaybeRefOrGetter<BlockBrowserDraw>,
  load: MaybeRefOrGetter<BlockBrowserLoad | undefined>,
  given: MaybeRefOrGetter<Service<BlockBrowserFile> | undefined> = undefined,
): {
  browser: ShallowRef<Service<BlockBrowserFile> | null>;
  status: ShallowRef<BlockBrowserStatus>;
  error: ShallowRef<string | null>;
} => {
  const { service, status, error } = useBlockService<Service<BlockBrowserFile>>(
    given,
    () => JSON.stringify([toValue(content), toValue(draw)]),
    async () => {
      const held = toValue(content);
      const opener = toValue(load);
      if (!opener)
        throw new Error(`Nothing opens the dataset "${held.dataset}"`);
      const opened = await opener(held.dataset);
      const config = blockBrowserConfig(opened.config, held, toValue(draw));
      return new BrowserService<BlockBrowserFile>(
        `block-browser-${++made}`,
        config,
        reactive(createBrowserState(config)),
        opened.actions,
      );
    },
  );
  return { browser: service, status, error };
};
