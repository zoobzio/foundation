// The form group wrapper: the layer's FormField behind the `field` part,
// the wrapper itself behind the `group` part, and the group's text read
// from the contract.
import type { Config, Field, State } from "@zoobzio/form";

import { afterEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { reactive } from "vue";
import { z } from "zod";
import { FormService, createFormState } from "@zoobzio/form";
import Form from "../../../app/components/form";

const schema = z.object({
  name: z.string(),
  bar: z.object({
    active: z.boolean(),
    deep: z.object({ role: z.enum(["admin", "member"]) }),
  }),
});

type Payload = z.output<typeof schema>;

const fields: Field<Payload>[] = [
  { type: "text", key: "name", label: "Name" },
  {
    type: "group",
    key: "bar",
    label: "form.submit",
    hint: "form.reset",
    fields: [
      { type: "checkbox", key: "active", label: "Active" },
      {
        type: "group",
        key: "deep",
        label: "Deep",
        fields: [
          {
            type: "select",
            key: "role",
            label: "form.submit",
            options: [
              { value: "admin", label: "Admin" },
              { value: "member", label: "Member" },
            ],
          },
        ],
      },
    ],
  },
];

const mounted: { unmount: () => void }[] = [];

const mountForm = () => {
  const config: Config<Payload> = { fields, schema };
  const state: State<Payload> = reactive(createFormState(config));
  const service = new FormService<Payload>("nested", config, state);
  const wrapper = mount(Form<Payload>, {
    props: { service },
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return { wrapper, service };
};

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("form group wrapper", () => {
  it("renders the fields of a group through the layer's controls, at every depth", () => {
    const { wrapper } = mountForm();
    expect(
      wrapper
        .get("#nested-bar .f-checkbox-root svg[data-icon]")
        .attributes("data-icon"),
    ).toBe("check");
    expect(
      wrapper
        .get("#nested-bar-deep button.f-select-trigger svg[data-icon]")
        .attributes("data-icon"),
    ).toBe("expand");
  });

  it("reads the group's legend and hint from the contract", () => {
    const { wrapper } = mountForm();
    expect(wrapper.get("#nested-bar > legend").text()).toBe("Submit");
    expect(wrapper.get("#nested-bar-hint").text()).toBe("Reset");
    expect(wrapper.get("#nested-bar-deep > legend").text()).toBe("Deep");
  });

  it("reads a nested field's label from the contract", () => {
    const { wrapper } = mountForm();
    expect(wrapper.get("#nested-bar-deep label").text()).toBe("Submit");
  });

  it("writes a nested control to the nested payload", async () => {
    const { wrapper, service } = mountForm();
    await wrapper.get("#nested-bar .f-checkbox-root").trigger("click");
    expect(service.payload.bar).toEqual({ active: true, deep: {} });
  });
});
