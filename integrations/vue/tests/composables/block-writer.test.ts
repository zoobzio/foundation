import type { Root } from "hast";

import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, ref } from "vue";
import {
  useBlockWriter,
  useBlockWriters,
} from "../../src/composables/block-writer";

const tree: Root = {
  type: "root",
  children: [
    {
      type: "element",
      tagName: "p",
      properties: {},
      children: [{ type: "text", value: "Sundays at ten." }],
    },
  ],
};

/** A block of the least there is: an element its text stands in. */
const setup = (on = true) => {
  const editing = ref(on);
  const change = vi.fn<(tree: Root) => void>();
  const activate = vi.fn();
  let writing!: ReturnType<typeof useBlockWriter>;
  const Host = defineComponent({
    setup() {
      const text = ref<HTMLElement | null>(null);
      writing = useBlockWriter({
        editing,
        tree,
        change,
        text,
        surface: { ctx: { activate } },
      });
      return () =>
        h("div", { ref: text, class: "text", ...writing.opener.value }, [
          h("a", { href: "/visit" }, "Visit"),
        ]);
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  return { wrapper, editing, change, activate, writing: () => writing };
};

describe("useBlockWriter", () => {
  it("holds no editor, and opens none, unless the block is edited", () => {
    const { wrapper, writing } = setup(false);
    expect(wrapper.attributes("tabindex")).toBeUndefined();
    writing().write();
    expect(writing().writer.value).toBeNull();
  });

  it("opens the editor over the tree on a press, and follows no link", async () => {
    const { wrapper, writing, activate } = setup();
    expect(wrapper.attributes("tabindex")).toBe("0");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    wrapper.get("a").element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    await flushPromises();
    const writer = writing().writer.value;
    expect(JSON.stringify(writer?.document)).toContain("Sundays at ten.");
    expect(activate).toHaveBeenCalledOnce();
    expect(wrapper.attributes("tabindex")).toBeUndefined();
  });

  it("opens on Enter, on the text's own element alone", async () => {
    const { wrapper, writing } = setup();
    await wrapper.get("a").trigger("keydown", { key: "Enter" });
    expect(writing().writer.value).toBeNull();
    await wrapper.trigger("keydown", { key: "Enter" });
    expect(writing().writer.value).not.toBeNull();
  });

  it("hands each change on, as the tree", async () => {
    const { writing, change } = setup();
    writing().write();
    await flushPromises();
    writing().writer.value?.run((chain) => chain.insertContent("Welcome. "));
    expect(change).toHaveBeenCalledOnce();
    const written = change.mock.calls[0]?.[0];
    expect(written?.type).toBe("root");
    expect(JSON.stringify(written)).toContain("Welcome. ");
  });

  it("closes on Escape, on a press outside, and as the block stops being edited", async () => {
    const { wrapper, writing, editing } = setup();
    const open = async () => {
      writing().write();
      await flushPromises();
      expect(writing().writer.value).not.toBeNull();
    };

    await open();
    await wrapper.trigger("keydown", { key: "Escape" });
    expect(writing().writer.value).toBeNull();

    await open();
    wrapper.element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(writing().writer.value).not.toBeNull();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(writing().writer.value).toBeNull();

    await open();
    editing.value = false;
    await flushPromises();
    expect(writing().writer.value).toBeNull();
    expect(wrapper.attributes("tabindex")).toBeUndefined();
  });

  it("closes with the scope", async () => {
    const { wrapper, writing } = setup();
    writing().write();
    await flushPromises();
    wrapper.unmount();
    expect(writing().writer.value).toBeNull();
  });
});

describe("useBlockWriters", () => {
  /** A block of two texts and a third that is no rich text. */
  const setup = () => {
    const change = vi.fn<(key: string, tree: Root) => void>();
    let writing!: ReturnType<typeof useBlockWriters>;
    const Host = defineComponent({
      setup() {
        const texts = new Map<string, HTMLElement>();
        writing = useBlockWriters({
          editing: true,
          tree: (key) => (key === "plain" ? undefined : tree),
          change,
          text: (key) => texts.get(key),
          surface: null,
        });
        return () =>
          ["a", "b", "plain"].map((key) =>
            h("div", {
              ref: (el) => {
                if (el instanceof HTMLElement) texts.set(key, el);
              },
              "data-key": key,
              ...writing.opener(key),
            }),
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    return { wrapper, change, writing: () => writing };
  };

  it("opens one editor, over the text that was pressed", async () => {
    const { wrapper, writing, change } = setup();
    await wrapper.get("[data-key='b']").trigger("click");
    await flushPromises();
    expect(writing().at.value).toBe("b");
    // No other text is opened while one is written.
    expect(
      wrapper.get("[data-key='a']").attributes("tabindex"),
    ).toBeUndefined();
    writing().write("a");
    expect(writing().at.value).toBe("b");
    writing().writer.value?.run((chain) => chain.insertContent("Welcome. "));
    expect(change).toHaveBeenCalledOnce();
    expect(change.mock.calls[0]?.[0]).toBe("b");
  });

  it("closes on a press in another text, which then opens", async () => {
    const { wrapper, writing } = setup();
    writing().write("a");
    await flushPromises();
    const other = wrapper.get("[data-key='b']");
    other.element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(writing().at.value).toBeNull();
    await flushPromises();
    await other.trigger("click");
    expect(writing().at.value).toBe("b");
  });

  it("opens none over what is no rich text", () => {
    const { writing } = setup();
    writing().write("plain");
    expect(writing().writer.value).toBeNull();
  });
});
