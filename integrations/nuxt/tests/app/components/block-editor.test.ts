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
  it("names its buttons from the contract", async () => {
    const { wrapper } = await mountEditor();
    expect(wrapper.get(".f-block-editor-add").text()).toBe("Add block");
    expect(wrapper.get(".f-block-editor-edit").text()).toBe("Edit");
    expect(wrapper.get(".f-block-editor-remove").text()).toBe("Remove");
  });

  it("says there is no block from the contract", async () => {
    const { wrapper } = await mountEditor([]);
    expect(wrapper.get(".f-block-editor-empty").text()).toBe("No blocks yet.");
  });

  it("draws the preview through the layer's blocks", async () => {
    const { wrapper } = await mountEditor();
    const preview = wrapper.get(".f-block-editor-preview");
    expect(
      preview.get('[data-block="hero"] a[data-nuxt]').attributes("href"),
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
