import type { BlockRenderers, BlockView } from "../types/components/blocks";
import type { Service } from "@zoobzio/blocks";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

import { computed, toValue, watch } from "vue";

/**
 * The blocks' view model over a service: the blocks in order, each with
 * the component that draws it, the watch that keeps a watched block
 * with its payload, and the one that keeps every block with the context.
 * `blocks.vue` is one rendering of it; a consumer's own component is
 * another.
 *
 * A block whose `watch` setting is on is fetched again when its payload
 * changes, by any hand: the service's `update`, or a ref the payload was
 * built over. The service is asked to refresh that block alone, so a
 * change it already fetched for is not fetched twice.
 *
 * A block whose adapter reads the context is fetched again when what it
 * reads of it changes, watched or not: what is held for it answers
 * another address. The service's `context` must read a reactive source
 * for the change to be seen.
 *
 * @param service - The blocks service. Its state container must be
 * reactive for the view model to follow it.
 * @param renderers - The renderers, by key: each the component that
 * draws a block, and the schema of its settings.
 */
export const useBlocks = (
  service: Service,
  renderers: MaybeRefOrGetter<BlockRenderers>,
): {
  items: ComputedRef<BlockView[]>;
} => {
  const items = computed(() => {
    const held: Partial<Record<string, BlockRenderers[keyof BlockRenderers]>> =
      toValue(renderers);
    return service.resolved.map((block) => {
      const component =
        (block.renderer && held[block.renderer]?.component) || null;
      const renderer = block.renderer ? held[block.renderer] : undefined;
      const offer = service.roster.find(({ type }) => type === block.type);
      return {
        ...block,
        component,
        drawn: component !== null && block.props !== null,
        editable:
          component !== null &&
          renderer?.editable === true &&
          offer?.write !== undefined,
      };
    });
  });

  // Each watched block's payload, as a value that moves when it does.
  const watched = computed(() => {
    const payloads: Record<string, string> = {};
    for (const block of service.blocks) {
      if (block.settings?.watch ?? service.settings.watch) {
        payloads[block.id] = JSON.stringify(block.payload) ?? "";
      }
    }
    return payloads;
  });

  watch(watched, (now, before) => {
    for (const [id, payload] of Object.entries(now)) {
      // A block's failure is in its entry and its event.
      if (before[id] !== payload) service.refresh(id).catch(() => {});
    }
  });

  // The context, as a value that moves when it does. The service is
  // asked to refresh, so a block that reads nothing of what moved is left.
  watch(
    () => JSON.stringify(service.context) ?? "",
    () => {
      service.refresh().catch(() => {});
    },
  );

  return { items };
};
