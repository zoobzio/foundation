---
"@zoobzio/form": patch
---

`@zoobzio/form` creates a config from a schema. `createFormConfig(schema)` returns `{ schema, fields, defaults }`: a field per key in the order of the schema's shape, its control picked by the kind of value (a string a `text`, an enum a `select`, an array of strings a `tags-input`, an object a `group` to any depth), its settings read from the schema's limits and choices, `required` where the schema refuses a missing value, and the schema's `default`s as the defaults. `FORM_FIELD_REGISTRY` is a Zod registry of `FieldMeta` in which a schema says what it has no word for: a `label` and `hint` (falling back to the `title` and `description` of `.meta()`, then to the key in words), another `control`, `options`, the settings of the controls, and `hidden` for a key with no field. The function throws where a key cannot be derived, naming every one by its path. New types: `FieldMeta`, `FieldControl`, `FieldKind`, `FieldSetting`, and `FieldReading`.
