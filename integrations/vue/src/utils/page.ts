import type { PageRegionSeed } from "../types/components/page";
import type { Context, Service, Source } from "@zoobzio/blocks";
import type { Service as Pages } from "@zoobzio/pages";
import type { Component } from "vue";

/** What a failure says: an error's message, or the thing as a string. */
export const pageMessage = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);

/** The component that draws a kind, where the layouts hold one for it. */
export const pageLayout = (
  layouts: Record<string, Component | undefined>,
  kind: string,
): Component | null => (Object.hasOwn(layouts, kind) && layouts[kind]) || null;

/** The id the blocks service of a region goes by. */
export const pageRegionId = (scope: string | undefined, name: string): string =>
  `page-${scope === undefined ? "" : `${scope}-`}${name}`;

/**
 * A region's list where it is held: in the draft of the open page, under
 * the region's name. What a region's blocks service is handed as its
 * source, so the draft is the one place the list is held: the service
 * reads it there, and writes its edits there, through the pages
 * service's `fill`.
 *
 * It is the source of one page's region. Once another page is open it
 * reads as empty and writes nothing, so a service that outlived its page
 * neither draws nor edits another's blocks.
 */
export const pageRegionSource = (
  pages: Pages,
  scope: string | undefined,
  name: string,
): Source => {
  const open = (): boolean => pages.page?.id === scope;
  return {
    read: () => (open() ? pages.draft?.regions[name] : undefined) ?? [],
    write: (blocks) => {
      if (open()) pages.fill(name, blocks);
    },
  };
};

/** What a region's service is made from. */
export const pageRegionSeed = (
  pages: Pages,
  scope: string | undefined,
  name: string,
  context: () => Partial<Context> = () => ({}),
): PageRegionSeed => ({
  id: pageRegionId(scope, name),
  name,
  scope,
  source: pageRegionSource(pages, scope, name),
  context,
});

/**
 * Fetches what a region's service holds nothing for. Where nothing was
 * ever fetched, that is every block, through the service's `init`.
 * Otherwise it is the service's `refresh`: the blocks that never were
 * fetched, those new to the list among them, those whose payload
 * changed, and those fetched in another context. A block that is being
 * fetched is left to the fetch that is out.
 */
export const pageRegionFetch = async (service: Service): Promise<void> => {
  if (
    !service.initialized &&
    service.resolved.every((block) => block.status === "idle")
  ) {
    await service.init();
    return;
  }
  await service.refresh();
};
