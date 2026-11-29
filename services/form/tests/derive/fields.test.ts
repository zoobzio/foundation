// The config a schema derives: a field per key, its control from the kind
// of value, its settings from the schema's limits, and what the registry
// says over both.
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  FORM_FIELD_REGISTRY,
  FormService,
  createFormConfig,
  createFormState,
} from "../../src";

const fieldsOf = (shape: Record<string, z.ZodType>) =>
  createFormConfig(z.object(shape)).fields;

describe("createFormConfig", () => {
  it("hands back the schema, a field per key in order, and no defaults", () => {
    const schema = z.object({ title: z.string(), count: z.number() });
    const config = createFormConfig(schema);
    expect(config.schema).toBe(schema);
    expect(config.fields.map((field) => field.key)).toEqual(["title", "count"]);
    expect(config.defaults).toBeUndefined();
  });

  it("reads a control from each kind of value", () => {
    const fields = fieldsOf({
      text: z.string(),
      email: z.email(),
      chained: z.string().email(),
      url: z.url(),
      number: z.number(),
      flag: z.boolean(),
      role: z.enum(["admin", "member"]),
      one: z.literal("only"),
      either: z.union([z.literal("a"), z.literal("b")]),
      tags: z.array(z.string()),
      roles: z.array(z.enum(["admin", "member"])),
      when: z.date(),
      upload: z.file(),
      uploads: z.array(z.file()),
    });
    expect(Object.fromEntries(fields.map((f) => [f.key, f.type]))).toEqual({
      text: "text",
      email: "email",
      chained: "email",
      url: "url",
      number: "number",
      flag: "checkbox",
      role: "select",
      one: "select",
      either: "select",
      tags: "tags-input",
      roles: "multi-select",
      when: "date",
      upload: "file",
      uploads: "multi-file",
    });
  });

  it("labels a field by its key, in words", () => {
    const fields = fieldsOf({
      taglineHighlight: z.string(),
      snake_case: z.string(),
      "kebab-case": z.string(),
    });
    expect(fields.map((field) => field.label)).toEqual([
      "Tagline highlight",
      "Snake case",
      "Kebab case",
    ]);
  });

  it("reads the limits of a schema as the settings of its control", () => {
    const fields = fieldsOf({
      name: z.string().max(80),
      limit: z.number().int().min(1).max(6),
      ratio: z.number(),
    });
    expect(fields).toEqual([
      {
        type: "text",
        key: "name",
        label: "Name",
        required: true,
        maxLength: 80,
      },
      {
        type: "number",
        key: "limit",
        label: "Limit",
        required: true,
        min: 1,
        max: 6,
        step: 1,
      },
      { type: "number", key: "ratio", label: "Ratio", required: true },
    ]);
  });

  it("reads the choices of an enum as options, labelled in words", () => {
    const [field] = fieldsOf({ align: z.enum(["start", "flex_end"]) });
    expect(field).toMatchObject({
      type: "select",
      options: [
        { value: "start", label: "Start" },
        { value: "flex_end", label: "Flex end" },
      ],
    });
  });

  it("marks a field required unless its schema takes a missing value", () => {
    const fields = fieldsOf({
      must: z.string(),
      may: z.string().optional(),
      starts: z.string().default("x"),
      nullish: z.string().nullish(),
    });
    expect(
      fields.map((field) => "required" in field && field.required),
    ).toEqual([true, false, false, false]);
  });

  it("reads the defaults of the schema", () => {
    const config = createFormConfig(
      z.object({
        limit: z.number().default(3),
        tone: z.enum(["a", "b"]).prefault("a"),
        name: z.string(),
      }),
    );
    expect(config.defaults).toEqual({ limit: 3, tone: "a" });
  });

  it("starts a boolean that must be there unchecked, and never requires it", () => {
    const config = createFormConfig(
      z.object({
        on: z.boolean(),
        maybe: z.boolean().optional(),
        yes: z.boolean().default(true),
      }),
    );
    expect(config.defaults).toEqual({ on: false, yes: true });
    expect(config.fields.every((field) => !("required" in field))).toBe(true);
  });
});

describe("groups", () => {
  const schema = z.object({
    tagline: z.string(),
    action: z.object({ label: z.string(), to: z.string() }).optional(),
    time: z.object({
      zone: z.string().default("UTC"),
      deep: z.object({ date: z.enum(["medium", "short"]).default("medium") }),
    }),
    opt: z.object({ zone: z.string().default("UTC") }).optional(),
    whole: z.object({ a: z.string() }).default({ a: "x" }),
  });

  it("derives a group for an object, to any depth", () => {
    const { fields } = createFormConfig(schema);
    expect(fields[1]).toEqual({
      type: "group",
      key: "action",
      label: "Action",
      fields: [
        { type: "text", key: "label", label: "Label", required: true },
        { type: "text", key: "to", label: "To", required: true },
      ],
    });
    expect(fields[2]).toMatchObject({
      type: "group",
      fields: [{ key: "zone" }, { type: "group", key: "deep" }],
    });
  });

  it("carries the defaults under a required group, and not under an optional one", () => {
    expect(createFormConfig(schema).defaults).toEqual({
      time: { zone: "UTC", deep: { date: "medium" } },
      whole: { a: "x" },
    });
  });

  it("makes a config a form service runs", () => {
    const config = createFormConfig(schema);
    const form = new FormService("derived", config, createFormState(config));
    expect(form.payload).toEqual({
      time: { zone: "UTC", deep: { date: "medium" } },
      whole: { a: "x" },
    });
    form.set("tagline", "Hi");
    form.scope("action").set("label", "Go");
    expect(form.validate()).toBe(false);
    expect(form.errors).toHaveProperty("action.to");
    form.scope("action").set("to", "/x");
    expect(form.valid).toBe(true);
  });
});

describe("the registry", () => {
  it("lays what a schema registers over what was read", () => {
    const [field] = fieldsOf({
      body: z.string().max(280).register(FORM_FIELD_REGISTRY, {
        label: "Description",
        hint: "Shown under the title",
        control: "textarea",
        rows: 4,
        colspan: 6,
        placeholder: "Say more",
      }),
    });
    expect(field).toEqual({
      type: "textarea",
      key: "body",
      label: "Description",
      hint: "Shown under the title",
      colspan: 6,
      required: true,
      placeholder: "Say more",
      rows: 4,
      maxLength: 280,
    });
  });

  it("reads an entry registered under a wrapper, or over one", () => {
    const fields = fieldsOf({
      under: z
        .string()
        .register(FORM_FIELD_REGISTRY, { label: "Under" })
        .optional(),
      over: z
        .string()
        .optional()
        .register(FORM_FIELD_REGISTRY, { label: "Over" }),
      both: z
        .string()
        .register(FORM_FIELD_REGISTRY, { label: "Inner", hint: "Kept" })
        .optional()
        .register(FORM_FIELD_REGISTRY, { label: "Outer" }),
    });
    expect(fields.map((field) => [field.label, field.hint])).toEqual([
      ["Under", undefined],
      ["Over", undefined],
      ["Outer", "Kept"],
    ]);
  });

  it("falls back to the title and description of the schema's meta", () => {
    const fields = fieldsOf({
      a: z
        .string()
        .meta({ title: "Titled", description: "Described" })
        .optional(),
      b: z
        .string()
        .meta({ title: "Titled" })
        .register(FORM_FIELD_REGISTRY, { label: "Registered" }),
    });
    expect(fields.map((field) => [field.label, field.hint])).toEqual([
      ["Titled", "Described"],
      ["Registered", undefined],
    ]);
  });

  it("takes the options a schema registers over an enum's own", () => {
    const options = [{ value: "a", label: "The first" }];
    const fields = fieldsOf({
      tone: z
        .enum(["a", "b"])
        .register(FORM_FIELD_REGISTRY, { control: "radio", options }),
      free: z
        .string()
        .register(FORM_FIELD_REGISTRY, { control: "select", options }),
    });
    expect(fields).toMatchObject([
      { type: "radio", options },
      { type: "select", options },
    ]);
  });

  it("leaves a hidden key with no field, and keeps its default", () => {
    const config = createFormConfig(
      z.object({
        shown: z.string(),
        version: z
          .number()
          .default(1)
          .register(FORM_FIELD_REGISTRY, { hidden: true }),
        items: z
          .array(z.object({ title: z.string() }))
          .optional()
          .register(FORM_FIELD_REGISTRY, { hidden: true }),
      }),
    );
    expect(config.fields.map((field) => field.key)).toEqual(["shown"]);
    expect(config.defaults).toEqual({ version: 1 });
  });

  it("labels and lays out a group", () => {
    const [group] = fieldsOf({
      action: z
        .object({ to: z.string() })
        .optional()
        .register(FORM_FIELD_REGISTRY, {
          label: "Call to action",
          hint: "A link",
          colspan: 6,
        }),
    });
    expect(group).toMatchObject({
      type: "group",
      label: "Call to action",
      hint: "A link",
      colspan: 6,
    });
  });

  it("takes a named control for a schema no control is read from", () => {
    const [field] = fieldsOf({
      photo: z
        .union([z.string(), z.file()])
        .optional()
        .register(FORM_FIELD_REGISTRY, {
          control: "image",
          accept: "image/png",
        }),
    });
    expect(field).toEqual({
      type: "image",
      key: "photo",
      label: "Photo",
      accept: "image/png",
    });
  });
});

// Checked by `tsc`, not at runtime: the registry types what a schema says.
export const refused = [
  // @ts-expect-error not a control
  z.string().register(FORM_FIELD_REGISTRY, { control: "slider" }),
  // @ts-expect-error a group is not a control a schema names
  z.string().register(FORM_FIELD_REGISTRY, { control: "group" }),
  // @ts-expect-error not a member of the meta
  z.string().register(FORM_FIELD_REGISTRY, { title: "Title" }),
];

describe("what cannot be derived", () => {
  const failure = (shape: Record<string, z.ZodType>): string => {
    try {
      createFormConfig(z.object(shape));
    } catch (cause) {
      return cause instanceof Error ? cause.message : String(cause);
    }
    return "";
  };

  it("names a schema no control is read from", () => {
    expect(failure({ mixed: z.union([z.string(), z.number()]) })).toContain(
      '"mixed" is union, which no control is read from',
    );
    expect(failure({ items: z.array(z.object({ a: z.string() })) })).toContain(
      '"items" is an array of object',
    );
    expect(failure({ map: z.record(z.string(), z.string()) })).toContain(
      '"map" is record',
    );
    expect(failure({ len: z.string().transform((s) => s.length) })).toContain(
      '"len" is pipe',
    );
    expect(failure({ level: z.enum({ low: 1, high: 2 }) })).toContain(
      '"level" is enum',
    );
  });

  it("names a control that cannot write the value", () => {
    expect(
      failure({
        count: z
          .number()
          .register(FORM_FIELD_REGISTRY, { control: "textarea" }),
      }),
    ).toContain('"count" is number, which a textarea cannot write');
  });

  it("names a choice with no options", () => {
    expect(
      failure({
        tone: z.string().register(FORM_FIELD_REGISTRY, { control: "select" }),
      }),
    ).toContain('"tone" is a select with no options');
  });

  it("names a hidden key that is required with no default", () => {
    expect(
      failure({
        id: z.string().register(FORM_FIELD_REGISTRY, { hidden: true }),
      }),
    ).toContain('"id" is hidden, and required with no default');
  });

  it("names a control on an object", () => {
    expect(
      failure({
        action: z
          .object({ to: z.string() })
          .register(FORM_FIELD_REGISTRY, { control: "text" }),
      }),
    ).toContain('"action" is an object');
  });

  it("names every key at once, by its path", () => {
    const message = failure({
      a: z.union([z.string(), z.number()]),
      group: z.object({ b: z.record(z.string(), z.string()) }),
    });
    expect(message).toContain("keys of the schema cannot be derived");
    expect(message).toContain('- "a" is union');
    expect(message).toContain('- "group.b" is record');
  });
});
