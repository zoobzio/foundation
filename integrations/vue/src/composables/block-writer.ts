import type {
  BlockWriter,
  BlockWriterSurface,
} from "../types/components/blocks";
import type { Root } from "hast";
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from "vue";

import {
  computed,
  nextTick,
  onBeforeUnmount,
  reactive,
  shallowRef,
  toValue,
  useId,
  watch,
} from "vue";
import { EditorService, createEditorState, hast } from "@zoobzio/editor";

/**
 * What a layer over the page is drawn in: a menu or a prompt of the
 * editor stands there, outside the block, and a press in one is no
 * press outside the text.
 */
const LAYER = "[data-reka-popper-content-wrapper]";

/**
 * The writing of a block's rich text where it is drawn: the editor that
 * opens over the text while the block is edited, and what the element
 * the text stands in carries to open and to close it. A block that is
 * edited where it is drawn draws the editor in place of the text while
 * `writer` holds one.
 *
 * The editor is made as the text is opened and is gone as it is closed,
 * so a block that is only drawn holds none. While it stands the text is
 * its own: the tree the block is handed back for each change is what it
 * already holds, and is not loaded again. It is turned on as it is
 * drawn, with the caret after the text, since the press that opened it
 * was a press to write. It closes on Escape, on a press anywhere but in
 * the text or in a layer over the page, as the block stops being edited,
 * and with the scope.
 *
 * @param options.editing - Whether the block is edited where it is drawn.
 * @param options.tree - The text as the block draws it, read as the
 * editor opens.
 * @param options.change - Called with the text, as the tree it is drawn
 * from, with each change of it.
 * @param options.text - The element the text stands in. Spread `opener`
 * on it.
 * @param options.surface - What draws the editor: the package's serves
 * `activate` on its `ctx`.
 * @returns `writer`, the editor while the text is being written;
 * `write`, which opens it, and does nothing unless the block is edited;
 * `done`, which closes it; and `opener`, what the text's element
 * carries: while it can be opened it is pressed, or reached by the
 * keyboard and entered, and a link in the text is not followed, the
 * press being taken before it reaches one.
 */
export const useBlockWriter = (options: {
  editing: MaybeRefOrGetter<boolean | undefined>;
  tree: MaybeRefOrGetter<Root>;
  change: (tree: Root) => void;
  text: MaybeRefOrGetter<HTMLElement | null>;
  surface: MaybeRefOrGetter<BlockWriterSurface | null>;
}): {
  writer: Readonly<ShallowRef<BlockWriter | null>>;
  write: () => void;
  done: () => void;
  opener: ComputedRef<Record<string, unknown>>;
} => {
  const uid = useId();
  const writer = shallowRef<BlockWriter | null>(null);

  const write = (): void => {
    if (!toValue(options.editing) || writer.value) return;
    const service = new EditorService<Root, Root>(
      `${uid}-body`,
      {},
      reactive(createEditorState()),
      hast,
    );
    service.load(toValue(options.tree));
    service.on("updated", () => {
      options.change(service.document);
    });
    writer.value = service;
  };

  const done = (): void => {
    const service = writer.value;
    if (!service) return;
    writer.value = null;
    service.destroy();
  };

  /** A press anywhere but in the text, or in a layer over the page, closes it. */
  const outside = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (toValue(options.text)?.contains(target) || target.closest(LAYER)) {
      return;
    }
    done();
  };

  watch(writer, async (service, _, onCleanup) => {
    if (!service) return;
    document.addEventListener("pointerdown", outside, true);
    onCleanup(() => document.removeEventListener("pointerdown", outside, true));
    await nextTick();
    if (writer.value !== service) return;
    toValue(options.surface)?.ctx?.activate?.();
    service.focus("end");
  });

  watch(
    () => toValue(options.editing),
    (on) => {
      if (!on) done();
    },
  );

  onBeforeUnmount(done);

  const opener = computed<Record<string, unknown>>(() => {
    if (!toValue(options.editing)) return {};
    if (writer.value) {
      return {
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          done();
        },
      };
    }
    return {
      tabindex: 0,
      onClickCapture: (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        write();
      },
      onKeydown: (event: KeyboardEvent) => {
        if (event.key !== "Enter" || event.target !== event.currentTarget) {
          return;
        }
        event.preventDefault();
        write();
      },
    };
  });

  return { writer, write, done, opener };
};
