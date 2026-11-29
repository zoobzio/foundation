import type { FormProps } from "../../src/types/components/form";
import type { Actions, Config, Field, State } from "@zoobzio/form";

import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { reactive } from "vue";
import { z } from "zod";
import { FormService, createFormState } from "@zoobzio/form";
import Form from "../../src/components/form.vue";

const schema = z.object({
  foo: z.string().min(1, "Foo is required"),
  bar: z.object({
    baz: z.string().min(1, "Baz is required"),
    bux: z.number({ error: "Bux is required" }),
    deep: z.object({ notes: z.string().min(1, "Notes are required") }),
  }),
  opt: z.object({ notes: z.string().min(1, "Notes are required") }).optional(),
});

type Payload = z.output<typeof schema>;

const fields: Field<Payload>[] = [
  { type: "text", key: "foo", label: "Foo" },
  {
    type: "group",
    key: "bar",
    label: "Bar",
    hint: "The bar section",
    colspan: 6,
    fields: [
      { type: "text", key: "baz", label: "Baz" },
      { type: "number", key: "bux", label: "Bux" },
      {
        type: "group",
        key: "deep",
        label: "Deep",
        fields: [{ type: "text", key: "notes", label: "Deep notes" }],
      },
    ],
  },
  {
    type: "group",
    key: "opt",
    label: "Optional",
    disabled: true,
    fields: [{ type: "text", key: "notes", label: "Optional notes" }],
  },
];

const makeForm = (
  config: Partial<Config<Payload>> = {},
  wiring: Actions<Payload> = {},
) => {
  const full: Config<Payload> = { fields, schema, ...config };
  const state: State<Payload> = reactive(createFormState(full));
  const service = new FormService<Payload>("nested", full, state, wiring);
  return { service, state };
};

const mounted: { unmount: () => void }[] = [];

const mountForm = (
  props: FormProps<Payload>,
  slots: Record<string, string> = {},
) => {
  const wrapper = mount(Form<Payload>, {
    props,
    slots,
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
};

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("form groups", () => {
  it("renders a fieldset per group, nested as the fields are", () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    const groups = wrapper.findAll("fieldset.f-data-form-group");
    expect(groups.map((group) => group.attributes("id"))).toEqual([
      "nested-bar",
      "nested-bar-deep",
      "nested-opt",
    ]);
    expect(
      wrapper.findAll(".f-data-form-group-legend").map((l) => l.text()),
    ).toEqual(["Bar", "Deep", "Optional"]);
    expect(wrapper.get("#nested-bar").find("#nested-bar-deep").exists()).toBe(
      true,
    );
    expect(wrapper.get("#nested-opt").find("#nested-bar-deep").exists()).toBe(
      false,
    );
  });

  it("renders every field in config order, at every depth", () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    expect(
      wrapper.findAll(".f-data-form-field-label").map((l) => l.text()),
    ).toEqual(["Foo", "Baz", "Bux", "Deep notes", "Optional notes"]);
  });

  it("spans the group over its colspan and describes it by its hint", () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    const bar = wrapper.get<HTMLFieldSetElement>("#nested-bar");
    expect(bar.element.style.gridColumn).toBe("span 6");
    expect(bar.attributes("aria-describedby")).toBe("nested-bar-hint");
    expect(wrapper.get("#nested-bar-hint").text()).toBe("The bar section");
    expect(
      wrapper.get<HTMLFieldSetElement>("#nested-opt").element.style.gridColumn,
    ).toBe("span 12");
  });

  it("gives the fields of two groups distinct ids under one key", () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    expect(wrapper.find("#nested-bar-deep-notes").exists()).toBe(true);
    expect(wrapper.find("#nested-opt-notes").exists()).toBe(true);
    expect(wrapper.get("label[for='nested-bar-baz']").text()).toBe("Baz");
  });

  it("writes a nested input to the nested payload", async () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    await wrapper.get("#nested-bar-baz").setValue("hello");
    await wrapper.get("#nested-bar-bux").setValue("3");
    await wrapper.get("#nested-bar-deep-notes").setValue("deep");
    expect(service.payload).toEqual({
      bar: { baz: "hello", bux: 3, deep: { notes: "deep" } },
    });
    expect(wrapper.get<HTMLInputElement>("#nested-bar-baz").element.value).toBe(
      "hello",
    );
  });

  it("surfaces a nested field's error once the field is touched", async () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    const baz = wrapper.get("#nested-bar-baz");
    await baz.setValue("");
    expect(wrapper.find(".f-data-form-field-error").exists()).toBe(false);
    await baz.trigger("blur");
    expect(wrapper.get("#nested-bar-baz-error").text()).toBe("Baz is required");
    expect(baz.attributes("aria-invalid")).toBe("true");
    expect(service.errors).toEqual({ "bar.baz": "Baz is required" });
  });

  it("shows each nested error on a rejected submit", async () => {
    const submit = vi.fn(async () => {});
    const { service } = makeForm({ defaults: { foo: "x" } }, { submit });
    const wrapper = mountForm({ service });
    await wrapper.get("#nested-bar-baz").setValue("b");
    await wrapper.get(".f-data-form-submit").trigger("click");
    await flushPromises();
    expect(submit).not.toHaveBeenCalled();
    expect(wrapper.get("#nested-bar-bux-error").text()).toBe("Bux is required");
    expect(wrapper.get("#nested-bar-deep-notes-error").text()).toBe(
      "Invalid input: expected string, received undefined",
    );
    expect(wrapper.find("#nested-opt-notes-error").exists()).toBe(false);
  });

  it("submits the nested payload", async () => {
    const submit = vi.fn(async () => {});
    const { service } = makeForm({ defaults: { foo: "x" } }, { submit });
    const wrapper = mountForm({ service });
    await wrapper.get("#nested-bar-baz").setValue("b");
    await wrapper.get("#nested-bar-bux").setValue("2");
    await wrapper.get("#nested-bar-deep-notes").setValue("n");
    await wrapper.get(".f-data-form-submit").trigger("click");
    await flushPromises();
    expect(submit).toHaveBeenCalledOnce();
    expect(service.payload).toEqual({
      foo: "x",
      bar: { baz: "b", bux: 2, deep: { notes: "n" } },
    });
  });

  it("disables the fieldset and every field of a disabled group", () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    expect(wrapper.get("#nested-opt").attributes("disabled")).toBeDefined();
    expect(
      wrapper.get("#nested-opt-notes").attributes("disabled"),
    ).toBeDefined();
    expect(wrapper.get("#nested-bar").attributes("disabled")).toBeUndefined();
    expect(
      wrapper.get("#nested-bar-baz").attributes("disabled"),
    ).toBeUndefined();
  });

  it("shows the group's own error once the group is touched", async () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    service.set("bar", undefined);
    service.touch("bar");
    service.check("bar");
    await flushPromises();
    const error = wrapper.get("#nested-bar-error");
    expect(error.text()).toBe(
      "Invalid input: expected object, received undefined",
    );
    expect(wrapper.get("#nested-bar").attributes("aria-describedby")).toBe(
      "nested-bar-hint nested-bar-error",
    );
  });

  it("follows a restore into the groups", async () => {
    const { service } = makeForm();
    const wrapper = mountForm({ service });
    service.restore({
      foo: "f",
      bar: { baz: "b", bux: 1, deep: { notes: "d" } },
      opt: { notes: "o" },
    });
    await flushPromises();
    expect(
      wrapper.get<HTMLInputElement>("#nested-bar-deep-notes").element.value,
    ).toBe("d");
    expect(
      wrapper.get<HTMLInputElement>("#nested-opt-notes").element.value,
    ).toBe("o");
  });

  it("pt reaches a group, its fields, and the groups inside it by key", () => {
    const { service } = makeForm();
    const wrapper = mountForm({
      service,
      pt: {
        groups: {
          bar: {
            root: { name: "bar-section" },
            fields: { baz: { input: { placeholder: "Baz?" } } },
            groups: {
              deep: { fields: { notes: { input: { placeholder: "Deep?" } } } },
            },
          },
        },
      },
    });
    expect(wrapper.get("#nested-bar").attributes("name")).toBe("bar-section");
    expect(wrapper.get("#nested-bar-baz").attributes("placeholder")).toBe(
      "Baz?",
    );
    expect(
      wrapper.get("#nested-bar-deep-notes").attributes("placeholder"),
    ).toBe("Deep?");
    expect(
      wrapper.get("#nested-opt-notes").attributes("placeholder"),
    ).toBeUndefined();
  });

  it("relays the group and field slots to every depth", () => {
    const { service } = makeForm();
    const wrapper = mountForm(
      { service },
      {
        legendText: `<template #legendText="{ field }">[{{ field.label }}]</template>`,
        labelText: `<template #labelText="{ field }">{{ field.label }}*</template>`,
      },
    );
    expect(
      wrapper.findAll(".f-data-form-group-legend").map((l) => l.text()),
    ).toEqual(["[Bar]", "[Deep]", "[Optional]"]);
    expect(
      wrapper.findAll(".f-data-form-field-label").map((l) => l.text()),
    ).toEqual(["Foo*", "Baz*", "Bux*", "Deep notes*", "Optional notes*"]);
  });
});
