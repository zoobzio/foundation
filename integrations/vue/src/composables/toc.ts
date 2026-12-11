import type { TocLink } from "../types/common";
import type { MaybeRefOrGetter, Ref } from "vue";

import { onBeforeUnmount, onMounted, readonly, ref, toValue, watch } from "vue";
import { tocVisible } from "../utils/toc";

/**
 * How far down the page is covered, where no `offset` says: the
 * document's `scroll-padding-top`, which is what a page with a fixed
 * header sets so that an anchor lands beneath it.
 */
const covered = (): number =>
  Number.parseFloat(
    getComputedStyle(document.documentElement).scrollPaddingTop,
  ) || 0;

/**
 * Follows which entries of a table of contents are on screen: the ids of
 * the sections any part of which can be seen, in order, read again as
 * the page scrolls and resizes and as the entries change. At most once a
 * frame, and only in a browser: on a server it stays empty.
 *
 * @param entries - The entries, each the `id` of a heading in the page.
 * @param offset - Pixels of the top of the page that are covered, by a
 * fixed header say. The document's `scroll-padding-top` where left out.
 * @returns The ids of the entries on screen.
 */
export const useTocSpy = (
  entries: MaybeRefOrGetter<TocLink[]>,
  offset?: MaybeRefOrGetter<number | undefined>,
): Readonly<Ref<readonly string[]>> => {
  const active = ref<string[]>([]);
  let frame = 0;

  const refresh = () => {
    frame = 0;
    const headings = toValue(entries).flatMap(({ id }) => {
      const heading = document.getElementById(id);
      return heading ? [{ id, top: heading.getBoundingClientRect().top }] : [];
    });
    const next = tocVisible(
      headings.map(({ top }) => top),
      toValue(offset) ?? covered(),
      window.innerHeight,
    ).flatMap((index) => headings[index]?.id ?? []);
    if (
      next.length !== active.value.length ||
      next.some((id, index) => id !== active.value[index])
    ) {
      active.value = next;
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(refresh);
  };

  let mounted = false;

  watch([() => toValue(entries), () => toValue(offset)], () => {
    if (mounted) schedule();
  });

  onMounted(() => {
    mounted = true;
    refresh();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  });

  onBeforeUnmount(() => {
    mounted = false;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  });

  return readonly(active);
};
