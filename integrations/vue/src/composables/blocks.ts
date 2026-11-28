import type { BlockRenderers, BlockView } from "../types/components/blocks";
import type { Service } from "@zoobzio/blocks";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

import { computed, toValue, watch } from "vue";

/**
 * The blocks' view model over a service: the blocks in order, each with
 * the component that draws it, and the watch that keeps a watched block
 * with its payload. `blocks.vue` is one rendering of it; a consumer's own
 * component is another.
 *
 * A block whose `watch` setting is on is fetched again when its payload
 * changes, by any hand: the service's `update`, or a ref the payload was
 * built over. The service is asked to refresh that block alone, so a
 * change it already fetched for is not fetched twice.
 *
 * @param service - The blocks service. Its state container must be
 * reactive for the view model to follow it.
 * @param renderers - The components that draw blocks, by renderer key.
 */
export const useBlocks = (
  service: Service,
  renderers: MaybeRefOrGetter<BlockRenderers>,
): {
  items: ComputedRef<BlockView[]>;
} => {
  const items = computed(() => {
    const components: Partial<Record<string, BlockView["component"]>> =
      toValue(renderers);
    return service.resolved.map((block) => {
      const component = (block.renderer && components[block.renderer]) || null;
      return {
        ...block,
        component,
        drawn: component !== null && block.props !== null,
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

  return { items };
};
