// Group fields: a nested payload, scopes over its objects, and the rules
// for absent groups, merges, and validation paths. The `@ts-expect-error`
// cases are checked by `tsc`, not at runtime.
import type { Draft } from "../../src/scope/types";
import type { Actions, Config, Field } from "../../src/types";

import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { FormService, createFormState } from "../../src";

const schema = z.object({
  foo: z.string().min(1, "Foo is required"),
  when: z.date().optional(),
  tags: z.array(z.string()).optional(),
  bar: z.object({
    baz: z.string().min(1, "Baz is required"),
    bux: z.number({ error: "Bux is required" }),
    deep: z.object({ role: z.enum(["a", "b"], { error: "Pick a role" }) }),
  }),
  opt: z
    .object({
      note: z.string().min(1, "Note is required"),
      count: z.number({ error: "Count is required" }),
    })
    .optional(),
  nul: z.object({ flag: z.boolean() }).nullable(),
});

type Payload = z.output<typeof schema>;

const fields: Field<Payload>[] = [
  { type: "text", key: "foo", label: "Foo" },
  {
    type: "group",
    key: "bar",
    label: "Bar",
    fields: [
      { type: "text", key: "baz", label: "Baz" },
      { type: "number", key: "bux", label: "Bux" },
      {
        type: "group",
        key: "deep",
        label: "Deep",
        fields: [
          {
            type: "select",
            key: "role",
            label: "Role",
            options: [
              { value: "a", label: "A" },
              { value: "b", label: "B" },
            ],
          },
        ],
      },
    ],
  },
  {
    type: "group",
    key: "opt",
    label: "Optional",
    disabled: true,
    fields: [
      { type: "text", key: "note", label: "Note" },
      { type: "number", key: "count", label: "Count" },
    ],
  },
  {
    type: "group",
    key: "nul",
    label: "Nullable",
    fields: [{ type: "checkbox", key: "flag", label: "Flag" }],
  },
];

const config: Config<Payload> = { fields, schema, defaults: { foo: "x" } };

const valid: Payload = {
  foo: "x",
  bar: { baz: "b", bux: 1, deep: { role: "a" } },
  nul: null,
};

const make = (
  overrides: Partial<Config<Payload>> = {},
  actions: Actions<Payload> = {},
) => {
  const merged = { ...config, ...overrides };
  const state = createFormState<Payload>(merged);
  const service = new FormService<Payload>("form", merged, state, actions);
  return { service, state };
};

export const refused: Field<Payload>[] = [
  // @ts-expect-error a Date is not a group
  { type: "group", key: "when", label: "When", fields: [] },
  // @ts-expect-error an array is not a group
  { type: "group", key: "tags", label: "Tags", fields: [] },
  // @ts-expect-error a string is not a group
  { type: "group", key: "foo", label: "Foo", fields: [] },
  {
    type: "group",
    key: "bar",
    label: "Bar",
    fields: [
      // @ts-expect-error a string property is not a number input
      { type: "number", key: "baz", label: "Baz" },
      // @ts-expect-error a key of the parent is out of reach
      { type: "text", key: "foo", label: "Foo" },
    ],
  },
];

describe("createFormState", () => {
  it("seeds an empty object for each required group, at every depth", () => {
    const { state } = make();
    expect(state.payload).toEqual({ foo: "x", bar: { deep: {} }, nul: null });
  });

  it("copies the object of a group in the defaults", () => {
    const defaults: Draft<Payload> = { bar: { baz: "b" }, opt: { note: "n" } };
    const { state } = make({ defaults });
    expect(state.payload).toEqual({
      bar: { baz: "b", deep: {} },
      opt: { note: "n" },
      nul: null,
    });
    expect(state.payload.bar).not.toBe(defaults.bar);
    expect(state.payload.opt).not.toBe(defaults.opt);
  });
});

describe("constructor", () => {
  it("throws where a group key has no object schema", () => {
    const bad = z.object({
      bar: z.union([z.object({ baz: z.string() }), z.string()]),
    });
    const broken = {
      schema: bad,
      fields: [{ type: "group", key: "bar", label: "Bar", fields: [] }],
    } as unknown as Config<Payload>;
    expect(
      () => new FormService("form", broken, createFormState(broken)),
    ).toThrow('the group field "bar" needs an object schema');
  });
});

describe("scope", () => {
  it("names itself by the parent id and the group key", () => {
    const { service } = make();
    expect(service.scope("bar").id).toBe("form-bar");
    expect(service.scope("bar").scope("deep").id).toBe("form-bar-deep");
  });

  it("yields the same scope for the same key", () => {
    const { service } = make();
    expect(service.scope("bar")).toBe(service.scope("bar"));
  });

  it("throws for a key without a group field", () => {
    const { service } = make();
    // @ts-expect-error a string property has no scope
    expect(() => service.scope("foo")).toThrow('no group field "foo"');
  });

  it("carries the group's fields, schema, and defaults", () => {
    const { service } = make({ defaults: { bar: { baz: "b" } } });
    const bar = service.scope("bar");
    expect(bar.config.fields.map((f) => f.key)).toEqual(["baz", "bux", "deep"]);
    expect(Object.keys(bar.config.schema.shape)).toEqual([
      "baz",
      "bux",
      "deep",
    ]);
    expect(bar.config.defaults).toEqual({ baz: "b" });
    expect(Object.isFrozen(bar.config)).toBe(true);
  });

  it("disables every field of a disabled group", () => {
    const { service } = make();
    expect(service.scope("opt").config.fields.map((f) => f.disabled)).toEqual([
      true,
      true,
    ]);
    expect(service.scope("bar").config.fields[0]?.disabled).toBeUndefined();
  });

  it("writes a nested value and replaces each object above it", () => {
    const { service, state } = make();
    const before = state.payload;
    const bar = before.bar;
    service.scope("bar").set("baz", "hello");
    expect(state.payload).toEqual({
      foo: "x",
      bar: { baz: "hello", deep: {} },
      nul: null,
    });
    expect(state.payload).not.toBe(before);
    expect(state.payload.bar).not.toBe(bar);
    expect(bar).toEqual({ deep: {} });
  });

  it("writes through two groups", () => {
    const { service, state } = make();
    service.scope("bar").scope("deep").set("role", "b");
    expect(state.payload.bar).toEqual({ deep: { role: "b" } });
    // @ts-expect-error a value outside the nested union
    service.scope("bar").scope("deep").set("role", "c");
  });

  it("reads a field's slice by its own key", () => {
    const { service } = make();
    const bar = service.scope("bar");
    bar.set("baz", "");
    expect(bar.field("baz")).toEqual({
      value: "",
      error: undefined,
      touched: false,
    });
    bar.touch("baz");
    bar.check("baz");
    expect(bar.field("baz")).toEqual({
      value: "",
      error: "Baz is required",
      touched: true,
    });
  });

  it("holds errors and touched keys by full path, and reads them relative", () => {
    const { service, state } = make();
    const bar = service.scope("bar");
    bar.touch("baz");
    expect(bar.check("baz")).toBe(false);
    expect(state.errors).toEqual({
      "bar.baz": "Invalid input: expected string, received undefined",
    });
    expect(state.touched).toEqual(new Set(["bar.baz"]));
    expect(bar.errors).toEqual({
      baz: "Invalid input: expected string, received undefined",
    });
    expect(bar.touched).toEqual(new Set(["baz"]));
  });

  it("emits one payload change per nested write", () => {
    const { service } = make();
    const change = vi.fn();
    service.on("change", change);
    service.scope("bar").scope("deep").set("role", "a");
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0]?.[0]).toMatchObject({ field: "payload" });
  });

  it("hands the whole group to the parent's middleware on a nested write", () => {
    const bar = vi.fn((value: Payload["bar"]) => value);
    const { service } = make({}, { middleware: { bar } });
    service.scope("bar").set("baz", "b");
    expect(bar).toHaveBeenCalledWith({ baz: "b", deep: {} });
  });
});

describe("absent groups", () => {
  it("leaves an optional group absent until its first write", () => {
    const { service, state } = make();
    expect(state.payload.opt).toBeUndefined();
    expect(service.scope("opt").payload).toEqual({});
    service.scope("opt").set("note", "n");
    expect(state.payload.opt).toEqual({ note: "n" });
  });

  it("returns an optional group to absent once nothing is left in it", () => {
    const { service, state } = make();
    const opt = service.scope("opt");
    opt.set("note", "n");
    opt.set("count", 0);
    opt.set("note", "");
    expect(state.payload.opt).toEqual({ note: "", count: 0 });
    opt.set("count", undefined);
    expect(state.payload.opt).toBeUndefined();
  });

  it("returns a nullable group to null", () => {
    const { service, state } = make();
    const nul = service.scope("nul");
    nul.set("flag", true);
    expect(state.payload.nul).toEqual({ flag: true });
    nul.set("flag", undefined);
    expect(state.payload.nul).toBeNull();
  });

  it("keeps a required group when nothing is left in it", () => {
    const { service, state } = make();
    service.scope("bar").set("baz", "b");
    service.scope("bar").set("baz", undefined);
    expect(state.payload.bar).toEqual({ baz: undefined, deep: {} });
  });

  it("passes the fields of an absent optional group", () => {
    const { service, state } = make();
    const opt = service.scope("opt");
    opt.touch("note");
    expect(opt.check("note")).toBe(true);
    expect(state.errors).toEqual({});
  });

  it("checks the fields of an optional group once it holds a value", () => {
    const { service, state } = make();
    const opt = service.scope("opt");
    opt.set("note", "n");
    expect(opt.check("count")).toBe(false);
    expect(state.errors).toEqual({ "opt.count": "Count is required" });
    opt.set("note", "");
    expect(opt.check("count")).toBe(true);
    expect(state.errors).toEqual({});
  });

  it("drops the errors of a group's fields as it returns to absent", () => {
    const { service, state } = make();
    const opt = service.scope("opt");
    opt.set("count", 1);
    expect(opt.check("note")).toBe(false);
    service.set("foo", "");
    expect(service.check("foo")).toBe(false);
    opt.set("count", undefined);
    expect(state.payload.opt).toBeUndefined();
    expect(state.errors).toEqual({ foo: "Foo is required" });
    expect(service.valid).toBe(false);
  });

  it("drops the errors under a nested group as each returns to absent", () => {
    const nested = z.object({
      outer: z
        .object({
          name: z.string().optional(),
          inner: z.object({ a: z.string().min(1), b: z.string() }).optional(),
        })
        .optional(),
    });
    type Nested = z.output<typeof nested>;
    const tree: Config<Nested> = {
      schema: nested,
      fields: [
        {
          type: "group",
          key: "outer",
          label: "Outer",
          fields: [
            { type: "text", key: "name", label: "Name" },
            {
              type: "group",
              key: "inner",
              label: "Inner",
              fields: [
                { type: "text", key: "a", label: "A" },
                { type: "text", key: "b", label: "B" },
              ],
            },
          ],
        },
      ],
    };
    const state = createFormState<Nested>(tree);
    const service = new FormService<Nested>("form", tree, state);
    const inner = service.scope("outer").scope("inner");
    inner.set("b", "x");
    expect(inner.check("a")).toBe(false);
    expect(Object.keys(state.errors)).toEqual(["outer.inner.a"]);
    inner.set("b", "");
    expect(state.payload.outer).toBeUndefined();
    expect(state.errors).toEqual({});
  });
});

describe("set on a group key", () => {
  it("replaces the group's object and drops the errors of its fields", () => {
    const { service, state } = make();
    service.validate();
    expect(Object.keys(state.errors)).toContain("bar.baz");
    service.set("bar", { baz: "b" });
    expect(state.payload.bar).toEqual({ baz: "b" });
    expect(
      Object.keys(state.errors).filter((k) => k.startsWith("bar")),
    ).toEqual([]);
    expect(Object.keys(state.errors)).toEqual([]);
  });

  it("clears the group with undefined", () => {
    const { service, state } = make();
    service.scope("opt").set("note", "n");
    service.validate();
    expect(state.errors["opt.count"]).toBe("Count is required");
    service.set("opt", undefined);
    expect(state.payload.opt).toBeUndefined();
    expect(state.errors["opt.count"]).toBeUndefined();
  });

  it("leaves the errors as they are when the group had none", () => {
    const { service } = make();
    const change = vi.fn();
    service.on("change", change);
    service.set("bar", { baz: "b" });
    expect(change.mock.calls.map(([c]) => c.field)).toEqual(["payload"]);
  });
});

describe("update", () => {
  it("merges into a group and keeps the fields the data leaves out", () => {
    const { service, state } = make();
    service.update({ bar: { baz: "b", bux: 2 } });
    service.update({ bar: { bux: 3, deep: { role: "a" } } });
    expect(state.payload.bar).toEqual({
      baz: "b",
      bux: 3,
      deep: { role: "a" },
    });
  });

  it("writes null over a nullable group", () => {
    const { service, state } = make();
    service.scope("nul").set("flag", true);
    service.update({ nul: null });
    expect(state.payload.nul).toBeNull();
  });

  it("restores a nested record", () => {
    const { service, state } = make();
    service.scope("opt").set("note", "stale");
    service.restore(valid);
    expect(state.payload).toEqual(valid);
    expect(service.valid).toBe(true);
  });
});

describe("validation", () => {
  it("reports a missing value on the field of a required group", () => {
    const { service, state } = make();
    expect(service.validate()).toBe(false);
    expect(state.errors).toEqual({
      "bar.baz": "Invalid input: expected string, received undefined",
      "bar.bux": "Bux is required",
      "bar.deep.role": "Pick a role",
    });
  });

  it("touches every field and group on validate", () => {
    const { service, state } = make();
    service.validate();
    expect(state.touched).toEqual(
      new Set([
        "foo",
        "bar",
        "bar.baz",
        "bar.bux",
        "bar.deep",
        "bar.deep.role",
        "opt",
        "opt.note",
        "opt.count",
        "nul",
        "nul.flag",
      ]),
    );
  });

  it("checks every field of a group by its key", () => {
    const { service, state } = make();
    service.scope("bar").set("baz", "b");
    expect(service.check("bar")).toBe(false);
    expect(state.errors).toEqual({
      "bar.bux": "Bux is required",
      "bar.deep.role": "Pick a role",
    });
    service.update({ bar: { bux: 1, deep: { role: "a" } } });
    expect(service.check("bar")).toBe(true);
    expect(state.errors).toEqual({});
  });

  it("reports the group's own error on its key", () => {
    const { service } = make();
    service.set("bar", undefined);
    service.touch("bar");
    expect(service.check("bar")).toBe(false);
    expect(service.field("bar").error).toBe(
      "Invalid input: expected object, received undefined",
    );
  });

  it("touches every field of a group by its key", () => {
    const { service, state } = make();
    service.touch("bar");
    expect(state.touched).toEqual(
      new Set(["bar", "bar.baz", "bar.bux", "bar.deep", "bar.deep.role"]),
    );
  });
});

describe("submit and reset", () => {
  it("submits a nested payload", async () => {
    const submit = vi.fn(async () => {});
    const { service } = make({}, { submit });
    service.update(valid);
    await service.submit();
    expect(submit).toHaveBeenCalledOnce();
    expect(service.payload).toEqual(valid);
    expect(service.submitted).toBe(true);
  });

  it("resets to the seeded defaults", () => {
    const { service, state } = make();
    service.update(valid);
    service.scope("opt").set("note", "n");
    service.reset();
    expect(state.payload).toEqual({ foo: "x", bar: { deep: {} }, nul: null });
  });
});
