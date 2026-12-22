// The block editor wrapper: the layer's parts behind the vue editor, and
// its text from the contract.
import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { reactive } from "vue";
import { BlocksService, createBlocksState } from "@zoobzio/blocks";
import BlockEditor from "../../../app/components/block-editor";
import { adapters, api, fakeBlocks } from "#test/data/blocks";

const sermons = vi.spyOn(api, "sermons");

const mounted: { unmount: () => void }[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  sermons.mockReset();
  sermons.mockResolvedValue([]);
});

const mountEditor = async (blocks = fakeBlocks()) => {
  sermons.mockResolvedValue([{ slug: "faith", title: "Faith & Works" }]);
  const service = new BlocksService(
    "home",
    {},
    reactive(createBlocksState(blocks)),
    { adapters },
  );
  await service.init();
  const wrapper = mount(BlockEditor, {
    props: { service },
    attachTo: document.body,
  });
  mounted.push(wrapper);
  await flushPromises();
  return { wrapper, service };
};

const dialog = () =>
  document.body.querySelector<HTMLElement>('[role="dialog"]');

describe("block editor wrapper", () => {
  it("draws its buttons as icons, keeping their labels as names", async () => {
    const { wrapper } = await mountEditor();
    for (const [part, name, alias] of [
      ["add", "Add block", "add"],
      ["insert", "Add block", "add"],
      ["edit", "Edit", "edit"],
      ["remove", "Remove", "delete"],
    ]) {
      const button = wrapper.get(`.f-block-editor-${part}`);
      expect(button.text()).toBe("");
      expect(button.attributes("aria-label")).toBe(name);
      expect(button.attributes("title")).toBe(name);
      expect(button.get("svg[data-icon]").attributes("data-icon")).toBe(alias);
    }
  });

  it("leaves a button's content and name to the consumer", async () => {
    const service = new BlocksService(
      "home",
      {},
      reactive(createBlocksState(fakeBlocks())),
      { adapters },
    );
    await service.init();
    const wrapper = mount(BlockEditor, {
      props: { service, pt: { remove: () => ({ "aria-label": "Drop it" }) } },
      slots: { editLabel: "Change" },
      attachTo: document.body,
    });
    mounted.push(wrapper);
    await flushPromises();
    expect(wrapper.get(".f-block-editor-edit").text()).toBe("Change");
    expect(wrapper.get(".f-block-editor-remove").attributes("aria-label")).toBe(
      "Drop it",
    );
  });

  it("says there is no block from the contract", async () => {
    const { wrapper } = await mountEditor([]);
    expect(wrapper.get(".f-block-editor-empty").text()).toBe("No blocks yet.");
  });

  it("draws the blocks through the layer's blocks", async () => {
    const { wrapper } = await mountEditor();
    expect(
      wrapper.get('[data-block="hero"] a[data-nuxt]').attributes("href"),
    ).toBe("/visit");
  });

  it("titles the picker from the contract", async () => {
    const { wrapper } = await mountEditor();
    await wrapper.get(".f-block-editor-add").trigger("click");
    await flushPromises();
    expect(dialog()?.textContent).toContain("Add a block");
    expect(dialog()?.textContent).toContain("Choose the kind of block to add.");
  });

  it("names a block's form, its groups and its buttons from the contract", async () => {
    const { wrapper, service } = await mountEditor();
    await wrapper
      .get('[data-block="recent"] .f-block-editor-edit')
      .trigger("click");
    await flushPromises();
    const text = dialog()?.textContent ?? "";
    expect(text).toContain("Change what this block holds and how it is drawn.");
    expect(text).toContain("Content");
    expect(text).toContain("Appearance");
    expect(dialog()?.querySelector(".f-block-editor-cancel")?.textContent).toBe(
      "Cancel",
    );
    expect(dialog()?.querySelector(".f-block-editor-save")?.textContent).toBe(
      "Save",
    );
    dialog()
      ?.querySelector<HTMLFormElement>("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await flushPromises();
    expect(dialog()).toBeNull();
    expect(service.find("recent")?.payload).toEqual({ limit: 2 });
  });
});
