import type {
  BlockWriter,
  BlockWriterSurface,
} from "../types/components/blocks";
import type { Root } from "hast";
import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef } from "vue";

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
 * What the element a text stands in carries. While the text can be
 * opened it is pressed, or reached by the keyboard and entered, and a
 * link in it is not followed: the press is taken before it reaches one.
 * While it is open, Escape closes it.
 */
const opening = (
  open: boolean,
  write: () => void,
  done: () => void,
): Record<string, unknown> =>
  open
    ? {
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          done();
        },
      }
    : {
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

  const opener = computed<Record<string, unknown>>(() =>
    toValue(options.editing) ? opening(writer.value !== null, write, done) : {},
  );

  return { writer, write, done, opener };
};

/**
 * The writing of the rich texts of a block that draws several, a body
 * to a card, say: one editor, over the one text that is being written,
 * each text told by a key. It is `useBlockWriter` over whichever text
 * was opened, so it opens and closes as that does, and a press in
 * another text closes the one that is open before it opens its own.
 *
 * @param options.editing - Whether the block is edited where it is drawn.
 * @param options.tree - The text under a key as the block draws it, or
 * nothing where what is under the key is no rich text: such a key opens
 * no editor.
 * @param options.change - Called with the key of the text that is being
 * written and the text, as the tree, with each change of it.
 * @param options.text - The element the text under a key stands in.
 * Spread `opener(key)` on it.
 * @param options.surface - What draws the editor.
 * @returns `writer`, the editor while a text is being written, and
 * `at`, the key of that text; `write(key)` and `done`, which open and
 * close it; and `opener(key)`, what the element of the text under the
 * key carries.
 */
export const useBlockWriters = (options: {
  editing: MaybeRefOrGetter<boolean | undefined>;
  tree: (key: string) => Root | undefined;
  change: (key: string, tree: Root) => void;
  text: (key: string) => HTMLElement | null | undefined;
  surface: MaybeRefOrGetter<BlockWriterSurface | null>;
}): {
  writer: Readonly<ShallowRef<BlockWriter | null>>;
  at: ComputedRef<string | null>;
  write: (key: string) => void;
  done: () => void;
  opener: (key: string) => Record<string, unknown>;
} => {
  /** The key that was last opened: of the text being written, while one is. */
  const opened: Ref<string | null> = shallowRef(null);

  const { writer, write, done } = useBlockWriter({
    editing: options.editing,
    tree: () =>
      (opened.value !== null ? options.tree(opened.value) : undefined) ?? {
        type: "root",
        children: [],
      },
    change: (tree) => {
      if (opened.value !== null) options.change(opened.value, tree);
    },
    text: () =>
      (opened.value !== null ? options.text(opened.value) : null) ?? null,
    surface: options.surface,
  });

  const at = computed(() => (writer.value ? opened.value : null));

  const open = (key: string): void => {
    if (writer.value || !options.tree(key)) return;
    opened.value = key;
    write();
  };

  const opener = (key: string): Record<string, unknown> => {
    if (!toValue(options.editing)) return {};
    if (!writer.value) return opening(false, () => open(key), done);
    return at.value === key ? opening(true, () => open(key), done) : {};
  };

  return { writer, at, write: open, done, opener };
};
