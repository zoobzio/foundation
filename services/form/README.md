# @zoobzio/form

Headless data form service. Pure TypeScript, no framework dependency.

Owns: the payload, flat or nested, per-key and whole-schema validation
against a Zod schema, the touched set, and the submit lifecycle. Delegates: the init and
submit side effects (`actions`), per-key value middleware, and state storage
(the container).

## Usage

```ts
import { FormService, createFormState } from "@zoobzio/form";
import { z } from "zod";

const config = {
  fields: [
    { type: "text", key: "name", label: "Name" },
    { type: "email", key: "email", label: "Email", hint: "Never shared" },
  ],
  schema: z.object({ name: z.string().min(1), email: z.string().email() }),
  defaults: { name: "" },
};

const form = new FormService("contact", config, createFormState(config), {
  init: async (form) => form.update(await api.contact()),
  submit: async (form) => api.save(form.payload),
  middleware: { name: (name) => name.trim() },
});

await form.initialize();
form.set("email", "alice@example.com");
form.check("email"); // one key → errors
form.validate(); // whole schema → errors + touched
await form.submit(); // validate → action → submitted
form.reset(); // back to defaults
form.field("email"); // { value, error, touched } — error only once touched
```

## Fields

`config.fields` is pure data: each entry names a payload key, the control
its `type` renders, and the control's own settings. `key` may only point
at a payload property that accepts the control's value.

| Type                                      | Value            | Settings                                   |
| ----------------------------------------- | ---------------- | ------------------------------------------ |
| `text`, `email`, `password`, `tel`, `url` | `string`         | `placeholder`, `maxLength`                 |
| `number`                                  | `number`         | `placeholder`, `min`, `max`, `step`        |
| `textarea`                                | `string`         | `placeholder`, `rows`, `maxLength`         |
| `select`, `radio`                         | `string`¹        | `options` (+ `placeholder`, `orientation`) |
| `multi-select`                            | `string[]`¹      | `options`, `placeholder`                   |
| `checkbox`                                | `boolean`        |                                            |
| `date`                                    | `Date`           | `placeholder`, `minDate`, `maxDate`        |
| `time`, `datetime-local`, `date-input`    | `string`         | `min`, `max`, `step`                       |
| `tags-input`                              | `string[]`       | `placeholder`, `max`, `delimiter`          |
| `file`                                    | `File`           | `accept`, `capture`                        |
| `multi-file`                              | `File[]`         | `accept`, `capture`                        |
| `image`                                   | `File \| string` | `accept`, `capture`                        |
| `richtext`                                | `string`         | `features`                                 |

¹ Or the property's own string literal union. A choice field (`select`,
`radio`, `multi-select`) over `role: "admin" | "member"` keys that property
and its `options` are `Option<"admin" | "member">[]`, so a value outside the
union is a type error and the config can take the schema's output type as
`T` directly. Over a plain `string` property the options stay
`Option<string>[]`. `Option<V>` is the option shape with `V` as the value.

```ts
const schema = z.object({ role: z.enum(["admin", "member"]) });
type Payload = z.output<typeof schema>;
const roles: Option<Payload["role"]>[] = [
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
];
const config: Config<Payload> = {
  schema,
  fields: [{ type: "select", key: "role", label: "Role", options: roles }],
};
```

A `file` field holds the picked `File` and a `multi-file` field the picked
files; limits on size, type, and count belong to the schema (`z.file()`,
`z.array(z.file())`). An `image` field holds the stored image's URL, a
newly picked `File`, or nothing once removed, so the image saves with the
rest of the form and the submit action reads from the value what it owes
the server (see below). A `richtext` field holds the document as an HTML
string, so the schema validates a string and the payload stays
serializable; an empty document writes `""`, so `z.string().min(1)` marks
it required. `features` is the editor's feature set (`headings`, `lists`,
`links`, `code`, `blockquote`, `rule`, `history`), each on unless turned
off.

```ts
const fields: Field<Post>[] = [
  { type: "file", key: "cover", label: "Cover", accept: "image/*" },
  { type: "image", key: "photo", label: "Photo" },
  {
    type: "richtext",
    key: "body",
    label: "Body",
    features: { headings: [2, 3] },
  },
];
const schema = z.object({
  cover: z.file().max(5_000_000).mime(["image/png", "image/jpeg"]),
  photo: z
    .union([z.string(), z.file().max(5_000_000).mime(["image/png"])])
    .optional(),
  body: z.string().min(1, "Body is required"),
});
```

The service uploads nothing. An `image` value tells the submit action
which request the image needs: a `File` is a new pick to upload, a string
is the stored image and stays, and an empty value where the record held
an image is a removal. Use `z.string()` for the stored side unless every
stored URL is absolute, as `z.url()` rejects a path like `/uploads/a.png`,
and add `.nullable()` when a record without an image carries `null`.

```ts
const actions: Actions<Post> = {
  submit: async ({ payload }) => {
    const { photo, ...rest } = payload;
    await api.posts.update(post.id, rest);
    if (photo instanceof File) await api.posts.uploadPhoto(post.id, photo);
    else if (!photo && post.photo) await api.posts.removePhoto(post.id);
  },
};
```

## Groups

A `group` field maps one object of the payload. Its `key` names a property
that holds a plain object, and its `fields` are typed against that object,
so the form yields the nested shape directly and groups nest to any depth.
A view renders a group as a section of its own.

```ts
const schema = z.object({
  foo: z.string(),
  bar: z.object({ baz: z.string().min(1), bux: z.number() }),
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
    ],
  },
];
// payload: { foo, bar: { baz, bux } }
```

A group takes `label`, `hint`, `colspan`, and `disabled`, which applies to
every field in it. A group key must hold a plain object: a `Date`, a
`File`, or an array is a value a control writes whole, and a group over
one is a type error. The schema behind a group key must be an object
schema, bare or wrapped in `optional`, `nullable`, `default`, `readonly`,
or `catch`; the constructor throws for a union, a record, or a lazy
schema, whose fields it cannot validate one by one.

`scope(key)` yields the per-key methods over a group's object: `field`,
`set`, `check`, `touch`, `update`, and `scope` for a group inside it, with
`payload`, `errors`, and `touched` relative to the object. The service is
the scope over the whole payload. A scope holds no state: a write under a
group replaces each object above it, so the container's payload is still
replaced as a whole. The same key yields the same scope, and its `id` is
the parent's id and the key (`contact-bar`).

```ts
const bar = form.scope("bar");
bar.set("baz", "hello"); // payload.bar.baz
bar.check("baz"); // errors["bar.baz"]
bar.field("baz"); // { value, error, touched }
```

Errors and touched keys are held by dotted path (`bar.baz`), as `validate`
reports them. On a group key the service's own methods act on the whole
group:

- `set("bar", value)` replaces the group's object, `set("bar", undefined)`
  clears it, and both drop the errors of its fields.
- `update({ bar: { bux: 2 } })` merges: the fields the data leaves out keep
  their values.
- `check("bar")` validates every field in the group, and `touch("bar")`
  marks every one touched.
- `field("bar")` reads the object as it stands, with the error the schema
  reports on the object itself.

Whether a group may be absent is read from its schema:

- A required group starts as an empty object, so a missing value is
  reported on the field that lacks it.
- An optional group starts absent, and its fields pass while it is. The
  first write under it creates the object. Once every value in it is
  empty again (undefined, null, `""`, or `[]`; `false` and `0` are
  values) the group returns to absent.
- Absent is `undefined` where the schema takes it, else `null`.

`payload`, `defaults`, and the `data` of the events are `Draft<T>`: `T`
with every property optional at every depth of groups, since a group may
be half filled. `actions.middleware.<key>` on a group key receives the
whole object on each write under it.

## A config from a schema

`createFormConfig(schema)` creates the whole config from the schema alone:
a field per key, in the order of the schema's shape, and the defaults the
schema names. An object is a group, to any depth.

```ts
import { FORM_FIELD_REGISTRY, createFormConfig } from "@zoobzio/form";

const schema = z.object({
  tagline: z.string().min(1),
  description: z.string().max(280).optional().register(FORM_FIELD_REGISTRY, {
    control: "textarea",
    rows: 4,
  }),
  limit: z.number().int().min(1).max(6).default(3),
  action: z.object({ label: z.string(), to: z.string() }).optional(),
});

const config = createFormConfig(schema);
const form = new FormService("hero", config, createFormState(config));
```

The kind of value picks the control, and the schema's limits set it:

| Schema                                   | Field                | Read from the schema         |
| ---------------------------------------- | -------------------- | ---------------------------- |
| `z.string()`                             | `text`               | `maxLength`                  |
| `z.email()`, `z.url()`                   | `email`, `url`       | `maxLength`                  |
| `z.number()`                             | `number`             | `min`, `max`, `step` (`int`) |
| `z.boolean()`                            | `checkbox`           |                              |
| `z.enum()`, string literals, their union | `select`             | `options`                    |
| `z.array(z.string())`                    | `tags-input`         |                              |
| `z.array(z.enum())`                      | `multi-select`       | `options`                    |
| `z.date()`                               | `date`               |                              |
| `z.file()`, `z.array(z.file())`          | `file`, `multi-file` |                              |
| `z.object()`                             | `group`              | its own fields               |

A schema is read through its `optional`, `nullable`, `default`,
`readonly`, and `catch` wrappers. A field is `required` where its schema
refuses a missing value, and a `default` is the key's default. A boolean
that must be there starts `false` and is never `required`, which on a
checkbox means it must be checked. The defaults under an optional group
are left out, since they would create the group. A label is the key in
words (`taglineHighlight` reads "Tagline highlight"), and an option's the
value in words. Options stand in the order Zod holds them: an enum holds
its values as the keys of an object, so values that read as whole numbers
come first. `z.literal(["auto", "1", "2"])` keeps the order written.

What the schema has no word for it says in `FORM_FIELD_REGISTRY`, a Zod
registry of `FieldMeta`:

- `label`, `hint`: the field's text, each a `Text`. Without them a field
  takes the `title` and the `description` of the schema's `.meta()`.
- `control`: another control that writes the kind of value: a `textarea`
  or a `richtext` over a string, a `radio` over an enum.
- `options`: the choices, over the ones read from an enum, or of a
  `select` over a plain string.
- `hidden`: the key has no field, and its value is held as it is.
- `disabled`, `colspan`, and the settings of the controls (`placeholder`,
  `rows`, `features`, `accept`, and the rest).

An entry stands over what was read, and is found whether the schema
registers before or after it is wrapped.

A schema no control is read from (a union, a record, an array of objects,
a transform) needs a `control` named, or `hidden`. The function throws
where a key cannot be derived, naming every one by its path: no control,
a control that cannot write the value, a choice with no options, or a
hidden key that is required with no default.

The fields are built as the schema is read, so the config is typed by the
schema's output and not checked field by field.

## The state container

The service reads and writes the `state` container: the payload, the
errors, the touched keys, and the lifecycle flags. The container can be a
plain object or a reactive proxy. The service replaces each member as a
whole, so a proxy tracks every change.

```ts
createFormState(config); // plain: tests, Node
reactive(createFormState(config)); // Vue
useState(`form-${id}`, () => createFormState(config)).value; // Nuxt, shared by id
```

## Middleware

`options.get.state.<field>` and `options.set.state.<field>` receive the value
of the field and return the value the service uses. A missing slot passes the
value on. (`actions.middleware.<key>` is different: it shapes one payload
value on `set`.)

```ts
new FormService(id, config, state, wiring, {
  set: { state: { touched: (touched) => new Set(touched) } },
});
```

## Events

`on(event, listener)` subscribes. Listeners run in subscription order, after
the write lands. The return value removes the listener.

- `change`: a field of the container was written. `{ field, before, after }`, narrowed by `field`.
- `initialized`: the init lifecycle ran. `{ id, data }` — the payload.
- `submitted`: the submit action settled on a valid payload. `{ id, data }`.
- `rejected`: submit stopped on validation. `{ id, data, errors }`.
- `restored`: a record passed the schema and replaced the payload. `{ id, data }`.
- `reset`: the payload returned to the defaults. `{ id, data }`.
- `failed`: the init action, a restore, or the submit action threw; the error is rethrown after the event, so an `await` on the method sees it. `{ id, stage, cause }` — `stage` is `"init" | "restore" | "submit"`. A caller with no use for the rejection, a submit handler for one, catches it; the event is the channel.

```ts
const off = form.on("rejected", ({ errors }) => focusFirst(errors));
```
