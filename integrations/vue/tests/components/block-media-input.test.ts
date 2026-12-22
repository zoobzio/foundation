import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import BlockMediaInput from "../../src/components/block-media-input.vue";

const picture = { src: "/hero.jpg", alt: "The church" };

describe("block media input", () => {
  it("opens on the picture it is handed, and follows it", async () => {
    const wrapper = mount(BlockMediaInput, { props: { modelValue: picture } });
    const src = wrapper.get<HTMLInputElement>(".f-block-media-input-src");
    const alt = wrapper.get<HTMLInputElement>(".f-block-media-input-alt");
    expect(src.element.value).toBe("/hero.jpg");
    expect(alt.element.value).toBe("The church");
    await wrapper.setProps({ modelValue: { src: "/nave.jpg", alt: "" } });
    expect(src.element.value).toBe("/nave.jpg");
    expect(alt.element.value).toBe("");
  });

  it("emits the picture once, as the form is submitted", async () => {
    const wrapper = mount(BlockMediaInput);
    await wrapper.get(".f-block-media-input-src").setValue(" /nave.jpg ");
    await wrapper.get(".f-block-media-input-alt").setValue("The nave");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    await wrapper.trigger("submit");
    expect(wrapper.emitted("update:modelValue")).toEqual([
      [{ src: "/nave.jpg", alt: "The nave" }],
    ]);
  });

  it("emits no picture where no address is, and where it is removed", async () => {
    const wrapper = mount(BlockMediaInput, { props: { modelValue: picture } });
    await wrapper.get(".f-block-media-input-src").setValue("  ");
    await wrapper.trigger("submit");
    await wrapper.get(".f-block-media-input-remove").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([
      [undefined],
      [undefined],
    ]);
    expect(
      mount(BlockMediaInput).find(".f-block-media-input-remove").exists(),
    ).toBe(false);
  });

  it("pt reaches each part, and a slot each label", () => {
    const wrapper = mount(BlockMediaInput, {
      props: {
        modelValue: picture,
        pt: {
          root: { id: "picture" },
          src: { placeholder: "/uploads/…" },
          alt: { maxlength: 80 },
          submit: { title: "Apply" },
          remove: { title: "Remove" },
        },
      },
      slots: { srcLabel: "<i>Where</i>", submitLabel: "<i>Go</i>" },
    });
    expect(wrapper.attributes("id")).toBe("picture");
    expect(
      wrapper.get(".f-block-media-input-src").attributes("placeholder"),
    ).toBe("/uploads/…");
    expect(
      wrapper.get(".f-block-media-input-alt").attributes("maxlength"),
    ).toBe("80");
    expect(wrapper.get(".f-block-media-input-submit").attributes("title")).toBe(
      "Apply",
    );
    expect(wrapper.get(".f-block-media-input-remove").attributes("title")).toBe(
      "Remove",
    );
    expect(wrapper.get("[data-field='src'] i").text()).toBe("Where");
    expect(wrapper.get(".f-block-media-input-submit i").text()).toBe("Go");
  });
});
